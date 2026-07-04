---
name: arcade-notify
description: Configure CCO Arcade notifications — desktop/sound pings when Claude finishes a long turn or needs your permission, optional phone push via ntfy.sh
license: MIT
allowed-tools: [Bash, Read]
---

# Arcade Notifications

Config lives in `~/.cco-arcade/config.json`:

```json
{
  "notify": true,          // master switch
  "sound": true,           // macOS sound with the notification
  "minTurnSeconds": 45,    // only turns longer than this ping "Claude is done"
  "ntfyTopic": null,       // set to any unique string for PHONE pushes
  "port": 4747
}
```

Parse the user's request and edit the config accordingly (read → merge → write
valid JSON). Common asks:

- "turn off the sound" → `"sound": false`
- "only ping me for long tasks" → raise `minTurnSeconds`
- "I want phone pushes" → pick a unique topic (e.g. `cco-<random>`), set
  `ntfyTopic`, and tell the user: install the **ntfy** app (iOS/Android),
  subscribe to that exact topic — done, pushes arrive anywhere.

Behaviour recap for the user:
- **Stop** ("Claude is done") — only for turns ≥ `minTurnSeconds`, so quick
  replies never spam.
- **Notification** ("Claude needs you" — permission/question) — rate-limited
  to once per minute.
