#!/usr/bin/env node
import { spawn } from "node:child_process";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const LOCK_ROOT = join(homedir(), ".codex-warmup");
const LOCK_DIR = join(LOCK_ROOT, "run.lock");
const LOCK_STALE_MS = 10 * 60 * 1000;
const RUN_TIMEOUT_MS = 2 * 60 * 1000;
const PROMPT = "Reply with exactly OK.";

export function buildCodexArgs() {
  return ["exec", "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only",
    "-c", 'model_reasoning_effort="low"', PROMPT];
}

function processAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; }
  catch (error) { return error?.code === "EPERM"; }
}

async function readOwner() {
  try { return JSON.parse(await readFile(join(LOCK_DIR, "owner.json"), "utf8")); }
  catch { return null; }
}

async function acquireLock() {
  await mkdir(LOCK_ROOT, { recursive: true });
  try { await mkdir(LOCK_DIR); }
  catch (error) {
    if (error?.code !== "EEXIST") throw error;
    const [owner, info] = await Promise.all([
      readOwner(), stat(LOCK_DIR).catch(() => null)
    ]);
    if (owner?.pid && processAlive(owner.pid)) {
      console.log("Another warmup is running; skipping.");
      return null;
    }
    if (info && Date.now() - info.mtimeMs < LOCK_STALE_MS) {
      console.log("A recent lock exists; skipping safely.");
      return null;
    }
    console.error("A stale lock needs manual cleanup at:", LOCK_DIR);
    return null;
  }
  await writeFile(join(LOCK_DIR, "owner.json"),
    JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }),
    { flag: "wx", mode: 0o600 });
  return async () => {
    if ((await readOwner())?.pid === process.pid)
      await rm(LOCK_DIR, { recursive: true, force: true });
  };
}

function runCodex() {
  return new Promise((resolve, reject) => {
    const env = { ...process.env };
    delete env.OPENAI_API_KEY;
    delete env.CODEX_ACCESS_TOKEN;
    const command = process.platform === "win32" ? "codex.cmd" : "codex";
    const child = spawn(command, buildCodexArgs(), {
      env, stdio: "inherit", shell: process.platform === "win32"
    });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, RUN_TIMEOUT_MS);
    child.once("error", error => {
      clearTimeout(timer);
      reject(error?.code === "ENOENT"
        ? new Error("Codex CLI not found. Install with npm install -g @openai/codex")
        : error);
    });
    child.once("close", (code, signal) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error("Timed out; no automatic retry was made."));
      else if (code === 0) resolve();
      else reject(new Error(`Codex exited with code ${code ?? "unknown"} (signal: ${signal ?? "none"}).`));
    });
  });
}

async function main() {
  const release = await acquireLock();
  if (!release) return;
  try {
    console.log("Starting one local Codex warmup request...");
    await runCodex();
    console.log("Warmup completed.");
  } catch (error) {
    console.error(error.message);
    console.error("For authentication errors, run codex login locally.");
    process.exitCode = 1;
  } finally {
    await release();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main();
