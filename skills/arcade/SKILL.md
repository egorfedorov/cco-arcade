---
name: arcade
description: Launch the CCO Arcade — a live dashboard + idle game fed by your real Claude Code session (token city, achievements, streaks)
license: MIT
allowed-tools: [Bash]
---

# CCO Arcade

Start the local arcade server (idempotent — if it's already running it just
prints the URL) **in the background** so it keeps serving while the session
continues:

```bash
node ${CLAUDE_PLUGIN_ROOT}/src/server.js --open
```

Run it with run_in_background=true. It binds to localhost only. `--open` pops
the browser automatically; otherwise tell the user to open the printed URL
(default http://localhost:4747).

Then briefly explain the screen to the user:

- **Token City** — each session is a building; height grows with tokens, the
  windows light up with tool calls, the glowing building is the live session.
- **Live feed** — real-time view of what Claude is doing right now.
- **Level, streak, achievements** — fed by real usage; you don't play the
  game, your Claude does.

If the user asks about notifications ("Claude is done", "Claude needs you"),
point them to `/arcade-notify`.
