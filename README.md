# 🕹 CCO Arcade

**The waiting game for Claude Code.** You gave Claude a task — now what, stare
at a spinner? CCO Arcade turns the wait into three things vibe-coders actually
need:

1. **📺 Live feed** — watch what Claude is doing right now: every tool call,
   every file, tokens ticking. Like a build log, but you'd actually watch it.
2. **🏙 Token City** — an idle game *you don't play*. Your Claude plays it for
   you: every session grows a building, tool calls light the windows, tokens
   raise the skyline. Levels, achievements, day-streaks.
3. **🔔 Pings** — desktop notification (+ optional **phone push** via ntfy.sh)
   when Claude finishes a long turn or **waits for your permission**. Go make
   coffee; you'll be called back.

No telemetry. No dependencies. Localhost only.

## Install

```bash
claude plugin marketplace add egorfedorov/cco-arcade
claude plugin install cco-arcade@cco-arcade
```

Restart Claude Code. Done — hooks start collecting immediately.

## Use

| Command | What it does |
|---------|--------------|
| `/arcade` | Start the arcade server and open http://localhost:4747 |
| `/arcade-notify` | Configure pings (sound, min turn length, phone pushes) |

Or manually: `node src/server.js --open`.

### Phone pushes in 30 seconds

1. Install the [ntfy](https://ntfy.sh) app (iOS/Android)
2. Subscribe to a unique topic, e.g. `cco-arcade-3fk29x`
3. Ask Claude: `/arcade-notify phone pushes please, topic cco-arcade-3fk29x`

Now "Claude is done ✅" and "Claude needs you 🔔" reach you anywhere.

## How it works

```
Claude Code hooks (PostToolUse / Stop / Notification / UserPromptSubmit)
        │
        ▼
~/.cco-arcade/            collector.js appends events, folds aggregates
├── events/<session>.jsonl   ← live feed
├── state.json               ← the city: sessions, tokens, streaks, achievements
├── turns.json               ← turn timing for smart notifications
└── config.json              ← your settings
        │
        ▼
node src/server.js  →  http://localhost:4747  (zero-dep node:http)
```

- **Stop** pings only fire for turns ≥ 45s (configurable) — quick replies never spam.
- **Notification** pings (permission needed) are rate-limited to once/minute.
- Token counts here are *game currency* (rough per-tool estimates), not billing.
  For honest cost/cache analytics, see the sibling plugin
  [claude-context-optimizer](https://github.com/egorfedorov/claude-context-optimizer).

## Privacy

Tracks tool names, file basenames, and rough sizes — never file contents.
Everything stays in `~/.cco-arcade/`. The server binds to 127.0.0.1 only.

## License

MIT
