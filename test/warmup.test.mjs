import test from "node:test";
import assert from "node:assert/strict";
import { buildCodexArgs } from "../scripts/warmup.mjs";

test("one minimal ephemeral read-only request", () => {
  const args = buildCodexArgs();
  assert.equal(args[0], "exec");
  assert.ok(args.includes("--ephemeral"));
  assert.ok(args.includes("--sandbox"));
  assert.ok(args.includes("read-only"));
  assert.equal(args.at(-1), "Reply with exactly OK.");
});
test("does not enable full-auto or bypass sandbox", () => {
  const args = buildCodexArgs();
  assert.ok(!args.includes("--full-auto"));
  assert.ok(!args.includes("--dangerously-bypass-approvals-and-sandbox"));
});
