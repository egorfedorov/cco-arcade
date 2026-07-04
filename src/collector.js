#!/usr/bin/env node

/**
 * Collector hook — PostToolUse on every tool.
 *
 * Appends one line to the session's event log (the live feed) and folds the
 * event into the aggregate game state. Silent: the game must never spend the
 * context it decorates.
 */

import { appendFileSync } from 'fs';
import { join, basename } from 'path';
import {
  EVENTS_DIR, STATE_FILE, ensureDirs, loadJSON, saveJSON,
  estimateEventTokens, isMainModule,
} from './utils.js';
import { emptyState, applyEvent } from './state.js';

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
  if (event.hook_event_name !== 'PostToolUse') process.exit(0);

  ensureDirs();
  const ts = Date.now();
  const sessionId = event.session_id || 'unknown';
  const tool = event.tool_name || 'Tool';
  const toolInput = event.tool_input || {};
  const tokens = estimateEventTokens(tool, toolInput);
  const project = event.cwd ? basename(event.cwd) : null;
  const file = toolInput.file_path ? basename(toolInput.file_path)
    : (toolInput.pattern || toolInput.query || null);

  // Live feed line (JSONL, one file per session — server tails it).
  try {
    appendFileSync(join(EVENTS_DIR, `${sessionId}.jsonl`),
      JSON.stringify({ ts, tool, file, tokens }) + '\n');
  } catch { /* best-effort */ }

  // Aggregate game state.
  const state = loadJSON(STATE_FILE) || emptyState();
  applyEvent(state, { sessionId, tool, tokens, project, ts });
  saveJSON(STATE_FILE, state);

  process.exit(0);
}

if (isMainModule(import.meta.url)) main().catch(() => process.exit(0));
