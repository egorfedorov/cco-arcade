# CCO Arcade — Roadmap

The north star: **the best screen to have open while Claude works.** Every
release must make waiting either more useful (you learn something) or more
fun (you feel something) — ideally both.

## v0.2 — Juice 🧃

Make every real event *feel* like something.

- [ ] **Sound pack (opt-in, off by default)**: soft coin tick per tool call,
      chime on achievement, distant roar when Godzilla spawns, whoosh for UFO
- [ ] **Day/night cycle** synced to real local time (sunset city at 8pm,
      neon night after 10pm, sunrise fog in the morning)
- [ ] **Weather**: gentle rain when the live session errors a lot; smog
      builds up when the session's read-waste is high
- [ ] **SSE instead of polling** (`/events` stream) — instant feed, zero lag
- [ ] **Achievement popups with confetti burst** + persistent trophy shelf
- [ ] **Godzilla stomp animation actually crushes a building** (with debris
      physics) instead of buildings just appearing broken

## v0.3 — A real game 🎮

- [ ] **Citizens**: population = total tool calls; tiny pixel people walk the
      streets; subagent runs spawn visible worker crews
- [ ] **Districts**: each project gets its own city block with a name plate;
      the city becomes a map, not a row
- [ ] **Daily quests**: "finish a session with 0 permission timeouts",
      "keep a 5-call edit streak", "hit 90%+ cache hit rate" (via CCO bridge)
      → rewards: decorations (park, fountain, monorail between districts)
- [ ] **More kaiju variety**: Mothra appears after 7 idle days; a bug-swarm
      event when a session has many failed tool calls — defeated by edits
- [ ] **City repair as gameplay**: after an attack, each new session visibly
      rebuilds one ruin with scaffolding animation

## v0.4 — Share it 📤

- [ ] **PNG postcard export**: one click → shareable snapshot of your city
      with stats overlay ("Level 4 Agent Whisperer · 12-day streak")
- [ ] **Weekly recap card**: "Your week with Claude" — sessions, tokens,
      tallest building, achievements earned
- [ ] **Contribution calendar** (GitHub-style) of coding streaks
- [ ] **Local leaderboard**: compare your own weeks; no cloud, no accounts

## v0.5 — The CCO bridge 🌉

Arcade shows the fun; [claude-context-optimizer](https://github.com/egorfedorov/claude-context-optimizer)
knows the truth. Connect them (both installed → richer city, zero coupling):

- [ ] **Cache breaks = lightning storms** over the live building (real
      cache-break events from CCO's transcript economics)
- [ ] **Waste = smog**: CCO waste % drives a haze layer; clean sessions get
      crystal-clear skies
- [ ] **Real $ ticker** on the header (CCO cache-aware costs, not estimates)
- [ ] **Statusline mini-widget**: level + streak + live tokens right in the
      Claude Code statusline

## v1.0 — Polish 💎

- [ ] Themes: neon (default), pixel-art, pastel day, synthwave
- [ ] Onboarding tour on first open
- [ ] Settings UI on the page itself (edits `~/.cco-arcade/config.json`)
- [ ] Windows toast notifications (currently macOS/Linux)
- [ ] Mobile layout (check the city from your phone on the same network)

---

## The bar for EVERY release ✅

Run through this list each time — no exceptions:

1. **Zero dependencies stays zero.** `node:` builtins only.
2. **Hooks stay silent and fast** (<10ms, never a line into Claude's context).
3. **Localhost only, no telemetry** — privacy is a feature.
4. **All UI text in English.**
5. `npm test` green; new game logic gets pure-function tests.
6. **Verify visually** in a real browser (simulated damaged/live states).
7. Version bump in `package.json` + both `.claude-plugin/*.json`, tag,
   GitHub release with notes, update the external
   `egorfedorov/claude-plugins` marketplace entry.
8. README screenshot refreshed if the city looks different.
