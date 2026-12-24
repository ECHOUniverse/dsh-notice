# Development & contributing

English | [简体中文](development.md)

> The specs (`docs/m1-spec.md`, `docs/m2-spec.md`, `docs/all-agents-completion-spec.md`) and ADRs are written in Chinese.

## Local development

Toolchain: Node.js `^24.22.3 || >=26.13.1` (aligned with DSH 0.4's bundled Node 24.22.3); this plugin targets DSH 0.4.x (`^0.4.0-alpha.1`), with `0.4.0-alpha.1` as the current adaptation baseline.

```bash
pnpm install
pnpm run build      # tsc (host half) + copies the client half verbatim
pnpm test           # builds first, then runs node --test
pnpm run typecheck
```

| Path | Description |
|---|---|
| `src/index.ts` | Host half: declares the eight volatile settings only |
| `src/client.js` | Client half: session aggregation, notification delivery, settings UI (hand-written classic script) |
| `lib/` | Build output (git-ignored; do not commit) |
| `tests/` | `node:test` unit tests |
| `docs/` | Specs, ADRs, research notes |

The client half is a hand-written classic script (the `window.__ModuleLoader__.load` wrapper). The build copies it verbatim to `lib/client.js`, without a bundler or transpiler; the rationale is in [ADR 0002](adr/0002-handwritten-client-bundle.md). Keep that constraint: don't introduce a bundler, and don't commit `lib/` or local profile paths.

## Contributing

- Issues and pull requests are welcome at <https://github.com/ECHOUniverse/dsh-notice/issues>.
- Run `pnpm run typecheck` and `pnpm test` before changing anything.

## Manual acceptance checklist (real desktop install)

1. After restarting the app, `@hanxu131/dsh-notice` appears on the Plugins page and the bundle has not failed to activate.
2. On the bundle page, the title, toggles, description, and `notice` row list are still present, and the eight fields, the test button, and the permission status line are visible between the description and the row list.
3. The `notice` row no longer shows a configuration control and has no separate row settings page.
4. Changing any field writes `~/.dsh/profiles/desktop/cordis.patch.yml` and takes effect without a restart.
5. **Send test notification** produces a banner whose sender is DeepSeek Harness.
6. Run a task longer than 10 seconds with the window unfocused: a "Completed" notification arrives. Run the same task with the window focused: none arrives.
7. A question from `ask_user_question` produces a notification, and the question card can still be answered.
8. An approval request produces a notification, and the approval flow still works.
9. A forced run failure produces an error notification.
10. Two notifications in a row for the same session leave only the latest one in Notification Center.
11. With the window unfocused, clicking a banner switches the main view to that session, brings the window forward, and closes the notification; try all four event types.
12. Click a notification while the window is hidden (red button or Cmd+H) and record the actual behaviour.
13. Click a notification while the window is minimized and record the actual behaviour.
14. Let a session produce a notification, archive it, then click the notification: only the window is brought forward, the session is not unarchived, and no error dialog appears.
15. Clicking **Send test notification** on the settings page only brings the window forward and does not switch the main view.
16. With the main session finished and a local subagent still running, no completion notification is produced; once everything finishes, exactly one is.
17. When a local subagent is waiting on a question or approval, no completion notification is produced for the parent session, and the subagent's own question or approval is not notified separately.
18. With the window unfocused, let two sessions each produce a notification, then return to the foreground on one of them: that session's notification is cleared and the other stays; on the home/settings page both stay.
19. Click session A's notification with navigation failing (archived or unavailable): only A's notifications close, and the session currently on screen is unaffected.
