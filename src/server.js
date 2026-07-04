#!/usr/bin/env node

/**
 * CCO Arcade server — zero-dependency node:http.
 *
 *   GET /        → the arcade page (self-contained HTML)
 *   GET /state   → aggregate game state + level + achievements catalogue
 *   GET /live    → tail of the most recently active session's event feed
 *
 * Run: node src/server.js [--port 4747] [--open]
 */

import { createServer } from 'http';
import { readFileSync, readdirSync, statSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';
import { platform } from 'os';
import { EVENTS_DIR, STATE_FILE, ensureDirs, loadJSON, loadConfig, isMainModule } from './utils.js';
import { emptyState, levelOf, computeCityDamage, ACHIEVEMENTS, LEVELS } from './state.js';

const WEB_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'web');

function newestSessionFeed(limit = 40) {
  try {
    if (!existsSync(EVENTS_DIR)) return { sessionId: null, events: [] };
    const files = readdirSync(EVENTS_DIR)
      .filter(f => f.endsWith('.jsonl'))
      .map(f => ({ f, mtime: statSync(join(EVENTS_DIR, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    if (!files.length) return { sessionId: null, events: [] };

    const file = files[0].f;
    const lines = readFileSync(join(EVENTS_DIR, file), 'utf-8')
      .split('\n').filter(Boolean).slice(-limit);
    const events = lines.map(l => { try { return JSON.parse(l); } catch { return null; } })
      .filter(Boolean);
    return { sessionId: file.replace(/\.jsonl$/, ''), events, active: Date.now() - files[0].mtime < 30_000 };
  } catch {
    return { sessionId: null, events: [] };
  }
}

function json(res, data) {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

export function buildStatePayload() {
  const state = loadJSON(STATE_FILE) || emptyState();
  return {
    ...state,
    level: levelOf(state.totalEvents),
    levels: LEVELS,
    damage: computeCityDamage(state, Date.now()),
    achievementCatalogue: ACHIEVEMENTS.map(a => ({ id: a.id, title: a.title })),
    now: Date.now(),
  };
}

function main() {
  ensureDirs();
  const args = process.argv.slice(2);
  const portIdx = args.indexOf('--port');
  const port = portIdx >= 0 ? parseInt(args[portIdx + 1], 10) : loadConfig().port;

  const html = readFileSync(join(WEB_DIR, 'arcade.html'), 'utf-8');

  const server = createServer((req, res) => {
    const url = (req.url || '/').split('?')[0];
    if (url === '/state') return json(res, buildStatePayload());
    if (url === '/live') return json(res, newestSessionFeed());
    if (url === '/' || url === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(html);
    }
    res.writeHead(404); res.end('not found');
  });

  server.listen(port, '127.0.0.1', () => {
    const url = `http://localhost:${port}`;
    console.log(`\n  🕹  CCO Arcade: ${url}\n  Your Claude plays it for you — just watch.\n`);
    if (args.includes('--open')) {
      const opener = platform() === 'darwin' ? 'open' : 'xdg-open';
      try { execFile(opener, [url], () => {}); } catch { /* manual open */ }
    }
  });

  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.log(`\n  🕹  CCO Arcade is already running: http://localhost:${port}\n`);
      process.exit(0);
    }
    throw e;
  });
}

if (isMainModule(import.meta.url)) main();
