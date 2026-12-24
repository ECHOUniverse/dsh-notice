# dsh-notice

English | [简体中文](README.md)

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
![Platform: macOS](https://img.shields.io/badge/platform-macOS-lightgrey.svg)
![DeepSeek Harness](https://img.shields.io/badge/DSH-%5E0.4.0--alpha.1-4B6EF5)
![npm 0.3.1](https://img.shields.io/badge/npm-0.3.1-blue.svg)

**macOS system notifications for DeepSeek Harness desktop.** When an agent finishes, asks a question, requests permission, or fails, a Notification Center banner tells you — click it to jump straight back to that session instead of watching the window.

![Illustration of four notification types: completed, waiting for an answer, approval requested, and run failed (UI illustration, not a real screenshot; full text in the table below)](assets/readme/notification-preview.en.svg)

## Why you'll like it

- **Four key events, each with its own switch**: final completion, question, approval request, and error — turn off whichever you don't want.
- **No false "done"**: completion waits for the root session plus every observable local subagent, then a 2-second quiet window — no false "finished" while subtasks still run.
- **Click to land in the session**: jumping there clears that session's older notifications; if the session is archived or navigation is unavailable, it just brings the window forward, no error dialog.
- **Silent while you're watching**: nothing is sent while the DSH window has focus; returning to a session auto-clears its notifications and leaves everyone else's alone.
- **Redacted by default, instant settings**: bodies never contain prompt text, output fragments, or full commands; all eight settings apply on save with no restart, and the settings page can send a test notification and show permission state.

## What a notification looks like

The title defaults to the session title (falling back to the project directory name, then `DeepSeek Harness`); the body reads `<event> · <project directory>`.

| Event | Example body |
|---|---|
| Final completion | `Completed · 3m 12s · dsh-notice` |
| Question | `Waiting for you to answer 2 questions · dsh-notice` |
| Approval | `Approval requested: Bash · dsh-notice` |
| Error | `Run failed: E_TIMEOUT · dsh-notice` |

> With `redact` off, approval and error notifications add one detail line of at most 80 characters. Completion notifications never do.

## Install & first use

Requirements: macOS, DeepSeek Harness desktop 0.4.x (`^0.4.0-alpha.1`, adaptation baseline `0.4.0-alpha.1`), installed into the `desktop` profile, and `pnpm` on your PATH (`dsh plugin` forwards to `pnpm`). Always use the CLI that ships with the app — a global npm `dsh` may be older; don't mix them. Installing from source additionally needs Node.js `^24.22.3 || >=26.13.1`; prepare the local checkout with `pnpm install` and `pnpm run build` first. Older DSH 0.2 / 0.3 releases are out of scope for this change; the published npm `0.3.1` targets older DSH and does not fit DSH 0.4 — for DSH 0.4, build from this source branch.

**Recommended: install from source** to get the current repository code:

```bash
git clone https://github.com/ECHOUniverse/dsh-notice.git
cd dsh-notice
pnpm install
pnpm run build

"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" \
  plugin --profile desktop add link:"$PWD"
```

After changing source code, re-run `pnpm run build` and restart the app completely. The published npm `0.3.1` is only for older DSH — do not use it with DSH 0.4; install DSH 0.4 from source (this source branch) as above:

```bash
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" \
  plugin --profile desktop add @hanxu131/dsh-notice
```

1. **Quit DeepSeek Harness completely and reopen it** (closing the window is not enough — the plugin loads on restart).
2. Open **Plugins** and go to the `@hanxu131/dsh-notice` bundle page; the settings live between the description and the `notice` row list.
3. Click **Send test notification** and, if prompted, allow notifications under **System Settings → Notifications → DeepSeek Harness** — the first notification is the one most likely to be silently dropped, so don't skip this.
4. Verify: after restart the plugin appears on the Plugins page; you can also check `dsh.profile.bundles` in `~/.dsh/profiles/desktop/package.json` and the `node_modules/@hanxu131/dsh-notice` symlink. Note the desktop profile is managed exclusively by the app, so `dsh --profile desktop --dump-config` does not work.

## Configuration

All eight settings apply immediately on save — no plugin or app restart. The settings page also offers **Send test notification** (bypasses foreground suppression) and a **notification permission** status line.

| Field | Type | Default | Description |
|---|---|---|---|
| `notifyOnComplete` | boolean | `true` | Notify on final completion (root session and all observable local subagents idle, after 2 seconds of quiet) |
| `notifyOnQuestion` | boolean | `true` | Notify when the agent asks you a question |
| `notifyOnApproval` | boolean | `true` | Notify when the agent requests permission |
| `notifyOnError` | boolean | `true` | Notify when an agent run fails |
| `soundPolicy` | `smart` / `all` / `none` | `smart` | `smart`: silent on completion, sound otherwise; `all`: always sound; `none`: always silent |
| `redact` | boolean | `true` | Keep prompt text, model output fragments, and full commands out of the body |
| `showSessionTitle` | boolean | `true` | Use the session title as the notification title; when off it is always DeepSeek Harness |
| `replaceBySession` | boolean | `true` | Keep at most one notification per session; a new one replaces the old |

## Designed to bother you less

- **Silent while focused**: nothing is sent while the DSH window has focus; the settings-page test notification is the one exception.
- **Tidy on return**: switching back to a session (or clicking its notification) clears only that session's notifications; every other session's banners stay put, and home/settings pages clear nothing.
- **Subagents don't spam**: they never notify on their own, but they do hold back "final completion"; a session keeps only its latest notification by default.
- **One reminder at a time**: when several interactions are pending in one session, only the highest-priority one notifies. See the [all-agents completion spec](docs/all-agents-completion-spec.md) and [ADR 0003](docs/adr/0003-pending-interactions-over-waterfall.md).
- **Click behaviour**: clicking a banner opens its session and closes that session's notifications; if navigation fails, only the window comes forward. Details in the [M2 spec](docs/m2-spec.md); why notifications use the system channel is in the [M1 spec](docs/m1-spec.md) and [ADR 0001](docs/adr/0001-notification-channel.md).

## Known limitations

- No notifications while the app is fully quit or the Web UI is not open; there is no server-side fallback.
- The first notification can be silently dropped: macOS system authorization is separate from browser-side permission — send a test notification to confirm.
- Under `dsh web` in an ordinary browser, the sender shows as the browser, not DeepSeek Harness (the desktop app's secure context is required).
- Completion only waits for observable local descendants; external or remote subagents are not awaited.
- Clicking a notification may not restore a hidden or minimized window; navigation doesn't expand or scroll the sidebar to the session, and a brief loading state is normal.
- After the app quits, stale notifications in Notification Center won't call back into the plugin and aren't auto-cleared on restart — dismiss them manually.
- Depends on the DSH version range above.

## Troubleshooting

| Symptom | Try first |
|---|---|
| No notifications at all | Confirm the app is running, check the permission status on the settings page, send a test notification, then allow notifications under System Settings → Notifications → DeepSeek Harness. A focused window suppresses them by design. |
| First notification never appeared | System authorization was probably still undecided — send a test notification; page-level "granted" ≠ macOS-level authorization. |
| Sender is a browser | You're in `dsh web` in an ordinary browser; use the desktop app instead. |
| Missing from the Plugins page | Quit completely and reopen, then look again; if needed check the profile's `package.json` and `node_modules` symlink. |
| Clicking doesn't navigate | The session may be archived, gone, or navigation unavailable — the window is only brought forward, with no error dialog. |

File an issue at [Issues](https://github.com/ECHOUniverse/dsh-notice/issues) if none of that helps.

## More docs

| Document | Contents |
|---|---|
| [Development & contributing](docs/development.en.md) | Local build, tests, the hand-written client constraint, and the manual acceptance checklist |
| [CONTEXT.md](CONTEXT.md) | Terminology and domain model |
| [M1 spec](docs/m1-spec.md) | Notification channel, the four triggers, and the settings page |
| [M2 spec](docs/m2-spec.md) | Navigating to a session by clicking a notification |
| [All-agents completion spec](docs/all-agents-completion-spec.md) | Aggregated completion over the root session and local subagents |
| [ADR 0001](docs/adr/0001-notification-channel.md) / [ADR 0002](docs/adr/0002-handwritten-client-bundle.md) / [ADR 0003](docs/adr/0003-pending-interactions-over-waterfall.md) | Trade-offs: notification channel, hand-written client, pending-interaction observation |

> The specs and ADRs above are written in Chinese.

## License

[MITNC-1.0](LICENSE)
