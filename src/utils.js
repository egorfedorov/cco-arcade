/**
 * Shared utilities for CCO Arcade.
 * Zero dependencies; same battle-tested patterns as claude-context-optimizer
 * (atomic JSON writes, main-module guard so tests can import hooks safely).
 */

import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, realpathSync, statSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { fileURLToPath } from 'url';

export const DATA_DIR = join(homedir(), '.cco-arcade');
export const EVENTS_DIR = join(DATA_DIR, 'events');
export const STATE_FILE = join(DATA_DIR, 'state.json');
export const CONFIG_FILE = join(DATA_DIR, 'config.json');

export function ensureDirs() {
  mkdirSync(EVENTS_DIR, { recursive: true });
}

/** True only when the module is the process entry point (not a test import). */
export function isMainModule(metaUrl) {
  try {
    if (!process.argv[1]) return false;
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}

export function loadJSON(file) {
  if (!existsSync(file)) return null;
  try { return JSON.parse(readFileSync(file, 'utf-8')); } catch { return null; }
}

/** Atomic write: temp + rename, so parallel hooks can't corrupt state. */
export function saveJSON(file, data) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    writeFileSync(tmp, JSON.stringify(data, null, 2));
    renameSync(tmp, file);
  } catch {
    try { writeFileSync(file, JSON.stringify(data, null, 2)); } catch { /* drop */ }
  }
}

const DEFAULT_CONFIG = {
  notify: true,          // desktop notification when Claude finishes / needs you
  sound: true,           // play a sound with it (macOS)
  minTurnSeconds: 45,    // only notify about turns longer than this
  ntfyTopic: null,       // set to a ntfy.sh topic to get PHONE pushes
  port: 4747,            // arcade server port
};

export function loadConfig() {
  return { ...DEFAULT_CONFIG, ...(loadJSON(CONFIG_FILE) || {}) };
}

export function saveConfig(config) {
  ensureDirs();
  saveJSON(CONFIG_FILE, { ...DEFAULT_CONFIG, ...config });
}

/** Rough token estimate for a tool event — game currency, not billing. */
export function estimateEventTokens(toolName, toolInput = {}) {
  switch (toolName) {
    case 'Read': {
      try {
        return Math.min(20_000, Math.round(statSync(toolInput.file_path).size / 4));
      } catch { return 800; }
    }
    case 'Edit':
      return Math.round(((toolInput.old_string || '').length + (toolInput.new_string || '').length) / 4) + 50;
    case 'Write':
      return Math.round((toolInput.content || '').length / 4) + 30;
    case 'Agent':
      return 1500;
    case 'Grep':
    case 'Glob':
      return 150;
    default:
      return 250;
  }
}
