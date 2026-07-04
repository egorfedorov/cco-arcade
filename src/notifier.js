#!/usr/bin/env node

/**
 * Notifier hook — frees you from staring at the spinner.
 *
 *   UserPromptSubmit  → remember when the turn started (silent)
 *   Stop              → "Claude is done" — but only for turns longer than
 *                       minTurnSeconds (quick replies shouldn't ping you)
 *   Notification      → "Claude needs you" (permission prompt / idle),
 *                       rate-limited to once per minute
 *
 * Channels: macOS notification + sound (osascript/afplay), Linux notify-send,
 * and optional PHONE push via ntfy.sh if config.ntfyTopic is set.
 */

import { execFile } from 'child_process';
import { join } from 'path';
import { platform } from 'os';
import {
  DATA_DIR, ensureDirs, loadJSON, saveJSON, loadConfig, isMainModule,
} from './utils.js';

const TURNS_FILE = join(DATA_DIR, 'turns.json');

// ── Pure decision logic (exported for tests) ────────────────────────────────

/** Should a Stop event notify? Only long turns deserve a ping. */
export function shouldNotifyStop(turnStartTs, nowTs, minTurnSeconds) {
  if (!turnStartTs) return false;
  return (nowTs - turnStartTs) / 1000 >= minTurnSeconds;
}

/** Rate limit Notification pings: at most one per windowMs. */
export function shouldNotifyAttention(lastTs, nowTs, windowMs = 60_000) {
  return !lastTs || nowTs - lastTs >= windowMs;
}

export function formatDuration(ms) {
  const s = Math.round(ms / 1000);
  if (s < 90) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${s % 60}s`;
}

// ── Delivery (best-effort, never blocks the hook for long) ──────────────────

function fireAndForget(cmd, args) {
  try {
    const child = execFile(cmd, args, () => {});
    child.unref();
  } catch { /* channel unavailable — fine */ }
}

function deliver(config, title, body) {
  if (!config.notify) return;
  if (platform() === 'darwin') {
    fireAndForget('osascript', ['-e',
      `display notification ${JSON.stringify(body)} with title ${JSON.stringify(title)}`]);
    if (config.sound) fireAndForget('afplay', ['/System/Library/Sounds/Glass.aiff']);
  } else {
    fireAndForget('notify-send', [title, body]);
  }
  if (config.ntfyTopic) {
    // Phone push. 3s cap so a dead network can't hang the hook.
    fetch(`https://ntfy.sh/${encodeURIComponent(config.ntfyTopic)}`, {
      method: 'POST',
      body: `${title}: ${body}`,
      headers: { Title: title, Tags: 'robot' },
      signal: AbortSignal.timeout(3000),
    }).catch(() => {});
  }
}

// ── Hook ─────────────────────────────────────────────────────────────────────

async function readStdin() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  return input;
}

async function main() {
  const raw = await readStdin();
  if (!raw.trim()) process.exit(0);

  let event;
  try { event = JSON.parse(raw); } catch { process.exit(0); }

  ensureDirs();
  const config = loadConfig();
  const sessionId = event.session_id || 'unknown';
  const now = Date.now();
  const turns = loadJSON(TURNS_FILE) || {};

  switch (event.hook_event_name) {
    case 'UserPromptSubmit': {
      turns[sessionId] = { startedAt: now, lastAttentionAt: turns[sessionId]?.lastAttentionAt || 0 };
      // Keep the map tiny.
      const ids = Object.keys(turns);
      if (ids.length > 20) delete turns[ids[0]];
      saveJSON(TURNS_FILE, turns);
      break;
    }

    case 'Stop': {
      const t = turns[sessionId];
      if (t && shouldNotifyStop(t.startedAt, now, config.minTurnSeconds)) {
        deliver(config, 'Claude is done ✅',
          `Worked for ${formatDuration(now - t.startedAt)} — come back when ready.`);
      }
      if (t) { delete turns[sessionId]; saveJSON(TURNS_FILE, turns); }
      break;
    }

    case 'Notification': {
      const t = turns[sessionId] || {};
      if (shouldNotifyAttention(t.lastAttentionAt, now)) {
        const msg = event.message || 'Your decision is needed (permission or a question).';
        deliver(config, 'Claude needs you 🔔', msg);
        turns[sessionId] = { ...t, lastAttentionAt: now };
        saveJSON(TURNS_FILE, turns);
      }
      break;
    }

    default:
      break;
  }

  // ntfy fetch (if any) is in flight — give it a moment, then exit regardless.
  // Stop/Notification are not hot-path hooks, so 1.5s of grace is safe.
  if (config.ntfyTopic) await new Promise(r => setTimeout(r, 1500));
  process.exit(0);
}

if (isMainModule(import.meta.url)) main().catch(() => process.exit(0));
