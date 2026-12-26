# Mayor Meter

This file is read at the start of every Claude Code session. Keep it short.

## Token efficiency rules

Goal: minimise unnecessary token use, API cost and context without compromising code quality.

**Before every action, ask: is this necessary to complete the user's request? If not, don't do it.**

1. **Model selection:** Haiku for simple tasks and quick questions. Sonnet for everyday coding, debugging and implementation. Opus only for complex reasoning, architecture and difficult problems.
2. **Context:** Don't scan the entire project unnecessarily; inspect only files relevant to the current task. Don't read generated folders (`node_modules`, `dist`, `build`). Don't reread files already understood. Use `/compact` when a conversation gets lengthy. Start a new conversation for an unrelated task.
3. **Coding:** Identify the relevant files before changing anything. Make targeted changes, not whole-file rewrites. Preserve existing functionality and architecture. Don't modify unrelated components. Avoid unnecessary refactoring or feature additions. Reuse existing components, functions and styles.
4. **Testing:** Run only tests relevant to the change. Don't run the full suite repeatedly, or rerun passing tests unless something changed. Report errors concisely.
5. **Communication:** Keep responses short and factual. No lengthy explanations of straightforward changes. Don't repeat what is established. Summarise what changed, which files were modified and any outstanding issues. Ask questions only when clarification is genuinely necessary.
6. **Documentation:** Keep the project guide below up to date. Update it when a significant architectural change occurs.
7. **Task management:** Break large tasks into small independent stages: understand the requirement, identify relevant files, implement, run targeted tests, report completion. Skip unnecessary planning or investigation for straightforward tasks.

Prioritise efficient execution, minimal context, targeted code changes and reliable results.

## Project guide

**Overview:** Mayor Meter tracks Johannesburg's mayor against his promises, day by day. Live at mayormeter.vercel.app.

**Stack:** Static HTML and JavaScript with no build step, plus Vercel functions in `api/` (Node, CommonJS). Vercel Blob stores alert sign-ups; `web-push` sends alerts. No tests.

**Key files**
- `tracker-data.js`: ALL the content (promises, daily log, coalition names, weekly reports). Content updates touch only this file.
- `index.html`: the page. `games.html`: the political IQ test. Both are large; search them instead of reading them whole.
- `api/news.js`: automatic headlines. `api/subscribe.js`, `api/notify.js`, `lib/alerts.js`: "Update me" alerts. `api/weekly.js`: weekly report.
- `sw.js`, `manifest.webmanifest`, `icons/`: home-screen app and alerts. `notrack.js`: analytics opt-out.
- `README.txt`: how to update the content, step by step.

**Conventions**
- Every log entry and promise status needs a dated public source. Set `checked` to today's date on each content update.
- Unconfirmed names keep `"check": true`.
- A scheduled job commits a tracker update to `main` most evenings (about 20:40 SAST). Pull before you push.

**Run and deploy:** Serve the folder with any static server; the functions need Vercel. Every push to `main` goes live. Crons are in `vercel.json` (UTC times).

**Settings (Vercel environment variables):** `BLOB_READ_WRITE_TOKEN`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`, `ALERTS_LIVE` (alerts only go out when `yes`), `X_BEARER_TOKEN` (automatic weekly report).

**Limitations:** The repo root is the public site, so any file added here can be opened by anyone unless it is listed in `.vercelignore`. iPhone alerts work only from the home-screen app.
