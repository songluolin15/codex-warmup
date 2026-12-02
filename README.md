# Codex Warmup

[中文](#中文) | [English](#english)

A small local helper that sends one minimal Codex CLI request at a chosen time.

It uses the Codex CLI signed in with your ChatGPT account. It does not use an OpenAI API key and does not store credentials in this repository.

> Important: run this project locally on your own computer. Never put auth.json, access tokens, or ChatGPT credentials in GitHub Actions, repository files, logs, or public commits. OpenAI documents ChatGPT-plan usage for open-source tools and personal projects that run locally; remotely hosted apps need separate access approval. See https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt.

## 中文

### 项目用途

在指定时间（例如北京时间 06:55）运行一次极短的 Codex 请求：

    Reply with exactly OK.

这是一条真实请求，会消耗 ChatGPT 套餐中的 Codex 使用额度。它不是免费心跳，也不保证把下一次额度恢复精确固定在 12:00。

Plus 的 Codex 使用同时受五小时和每周额度等限制；不同额度的重置时间可能不同。请以 ChatGPT Settings → Usage 显示的实际恢复时间为准。

参考：
- https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan
- https://help.openai.com/en/articles/20001498-how-resets-work-in-codex

### 安装

1. 安装 Node.js 20 或更高版本。
2. 安装 Codex CLI：npm install -g @openai/codex
3. 在这台电脑上使用 ChatGPT 账号登录：codex login
4. 克隆本仓库并运行：npm test，然后 npm run warmup。

不要把登录文件复制到仓库或上传到 GitHub。

### 定时运行

把以下命令配置到电脑操作系统的每日计划任务中：

    node /absolute/path/to/codex-warmup/scripts/warmup.mjs

将计划任务设为 06:55、Asia/Shanghai（北京时间）。请使用完成过 codex login 的同一个操作系统用户运行任务。

- Windows：在任务计划程序中设置每日 06:55；勾选“唤醒计算机运行此任务”和“错过计划时间后尽快运行”。电脑必须支持并启用唤醒计时器。
- macOS / Linux：使用 launchd / cron / systemd timer。电脑关机或睡眠时能否按时执行，取决于设备和电源设置；普通 cron 不会自动唤醒电脑。

脚本包含本机互斥锁、2 分钟超时和失败即停止机制，不会自动重试模型请求，以免重复消耗额度。

### 安全与费用

- 使用 ChatGPT 登录的 Codex CLI；脚本会为子进程移除 OPENAI_API_KEY 和 CODEX_ACCESS_TOKEN 环境变量，避免误走 API Key 路径。
- 不需要 API Key，不会主动配置 API 计费。
- 请求成功会消耗 ChatGPT 套餐的 Codex 使用额度；额度使用量取决于模型、任务和账户当前限制。
- GitHub 仓库只保存代码和文档，不保存任何登录凭证。
- 如果看到 401、refresh-token 或登录错误，请在本机重新执行 codex login，不要把旧的 auth.json 上传到 GitHub。

## English

This helper runs one minimal Codex CLI request at a scheduled time. The request uses the ChatGPT plan allowance associated with the local Codex sign-in. It does not use an API key.

Install Node.js 20+, install Codex CLI with npm install -g @openai/codex, sign in locally with codex login, then run npm test and npm run warmup.

Schedule node /absolute/path/to/codex-warmup/scripts/warmup.mjs for 06:55 in Asia/Shanghai. Run it as the same OS user that completed the Codex sign-in.

The script uses a local lock, a two-minute timeout, and no automatic retries. Keep credentials on your own device. Never commit or upload Codex authentication files.

## Development

    npm test
    node --check scripts/warmup.mjs

## License

MIT. See LICENSE.
