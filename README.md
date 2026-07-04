<p align="center">
  <h1 align="center">🕹 CCO Arcade</h1>
  <p align="center"><strong>The waiting game for Claude Code.</strong><br/>
  <sub>You don't play it — your Claude does. You just watch the city grow.</sub></p>
</p>

<p align="center">
  <a href="https://github.com/egorfedorov/cco-arcade/releases"><img src="https://img.shields.io/github/v/release/egorfedorov/cco-arcade?style=flat-square&color=7c5cff" alt="Release"/></a>
  <img src="https://img.shields.io/badge/dependencies-zero-29d9c2?style=flat-square" alt="Zero dependencies"/>
  <img src="https://img.shields.io/badge/telemetry-none-critical?style=flat-square" alt="No telemetry"/>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT"/></a>
</p>

---

You gave Claude a task. Now what — stare at a spinner for eight minutes?

**CCO Arcade** turns that dead time into three things:

| | |
|---|---|
| 📺 **Live feed** | Watch what Claude is doing *right now* — every tool call, every file, tokens ticking |
| 🏙 **Token City** | An idle game fed by real work: sessions become buildings, tool calls light the windows, tokens raise the skyline |
| 🔔 **Smart pings** | Desktop + phone notification when Claude **finishes a long turn** or **waits for your permission**. Go make coffee — you'll be called back |

## Your city

Every Claude Code session grows a building. Height comes from tokens, lit
windows from tool calls, colors from projects. 50K-token towers get antennas;
200K megatowers get a blinking beacon. Hover any building for its stats.

<p align="center"><img src="assets/hero.png" alt="Token City — a thriving skyline built by real Claude Code sessions" width="900"/></p>

Levels (Terminal Rookie → Terminal Legend), 14 achievements, day-streaks —
all fed by real usage. A night-owl badge for coding at 3am. Confetti if you
click a building. An occasional UFO. You know, the essentials.

## 🦖 Don't stop coding

Skip coding for two days and **Godzilla moves in** — one building ruined per
extra idle day, smoke and all. Come back and give Claude a task: the city
rebuilds instantly, and you earn the *Survived a Godzilla attack* badge.
(You can also click Godzilla to scare it away. Temporarily.)

<p align="center"><img src="assets/godzilla.png" alt="4 days without coding — Godzilla is wrecking the city" width="900"/></p>

## Install

```bash
claude plugin marketplace add egorfedorov/cco-arcade
claude plugin install cco-arcade@cco-arcade
```

Restart Claude Code — hooks start collecting immediately. Then:

| Command | What it does |
|---------|--------------|
| `/arcade` | Start the arcade and open http://localhost:4747 |
| `/arcade-notify` | Configure pings: sound, min turn length, phone pushes |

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
~/.cco-arcade/               collector.js appends events, folds aggregates
├── events/<session>.jsonl     ← live feed
├── state.json                 ← the city: sessions, tokens, streaks, badges
├── turns.json                 ← turn timing for smart notifications
└── config.json                ← your settings
        │
        ▼
node src/server.js  →  http://localhost:4747   (zero-dep node:http)
```

- **Stop** pings only fire for turns ≥ 45s (configurable) — quick replies never spam
- **Notification** pings (permission needed) are rate-limited to once a minute
- Godzilla damage is *derived*, never stored — coding today always means a whole city
- Token counts are **game currency** (rough per-tool estimates), not billing.
  For honest cost & cache analytics, see the sibling plugin
  [claude-context-optimizer](https://github.com/egorfedorov/claude-context-optimizer)

## Privacy

Tracks tool names, file basenames, and rough sizes — **never file contents**.
Everything stays in `~/.cco-arcade/`. The server binds to 127.0.0.1 only.
Zero network calls (unless *you* opt into ntfy pushes).

## What's next

See [ROADMAP.md](ROADMAP.md): sound pack, day/night cycle, districts,
daily quests, weekly recap cards, and the CCO bridge (cache breaks as
lightning storms ⛈).

## License

MIT
