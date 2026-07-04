import { describe, it } from 'node:test';
import { strict as assert } from 'node:assert';

import {
  emptyState, applyEvent, updateStreak, dayKey, levelOf, ACHIEVEMENTS, MAX_SESSIONS,
  computeCityDamage, daysBetween,
} from '../src/state.js';
import { shouldNotifyStop, shouldNotifyAttention, formatDuration } from '../src/notifier.js';
import { estimateEventTokens } from '../src/utils.js';

const NOON = new Date('2026-07-04T12:00:00').getTime();
const DAY = 86_400_000;

describe('state: applyEvent', () => {
  it('counts events, tokens, sessions, projects', () => {
    const s = emptyState();
    applyEvent(s, { sessionId: 'a', tool: 'Read', tokens: 100, project: 'p1', ts: NOON });
    applyEvent(s, { sessionId: 'a', tool: 'Edit', tokens: 50, project: 'p1', ts: NOON + 1 });
    applyEvent(s, { sessionId: 'b', tool: 'Bash', tokens: 10, project: 'p2', ts: NOON + 2 });
    assert.equal(s.totalEvents, 3);
    assert.equal(s.totalTokens, 160);
    assert.equal(s.totalSessions, 2);
    assert.equal(s.sessions.a.events, 2);
    assert.equal(s.sessions.a.tools.Read, 1);
    assert.deepEqual(Object.keys(s.projects).sort(), ['p1', 'p2']);
  });

  it('caps the city at MAX_SESSIONS buildings, evicting the oldest', () => {
    const s = emptyState();
    for (let i = 0; i < MAX_SESSIONS + 5; i++) {
      applyEvent(s, { sessionId: `s${i}`, tool: 'Read', tokens: 1, ts: NOON + i * 1000 });
    }
    assert.equal(Object.keys(s.sessions).length, MAX_SESSIONS);
    assert.ok(!s.sessions.s0, 'oldest building evicted');
    assert.ok(s.sessions[`s${MAX_SESSIONS + 4}`], 'newest kept');
  });

  it('unlocks achievements append-only and only once', () => {
    const s = emptyState();
    applyEvent(s, { sessionId: 'a', tool: 'Read', tokens: 1, ts: NOON });
    assert.deepEqual(s.achievements, ['first-blood']);
    for (let i = 0; i < 120; i++) applyEvent(s, { sessionId: 'a', tool: 'Read', tokens: 1, ts: NOON + i });
    assert.equal(s.achievements.filter(a => a === 'first-blood').length, 1);
    assert.ok(s.achievements.includes('century'));
    assert.ok(s.unlockedAt['century']);
  });

  it('night owl unlocks only in the 2-5am window', () => {
    const s = emptyState();
    applyEvent(s, { sessionId: 'a', tool: 'Read', tokens: 1, ts: NOON });
    assert.equal(s.nightOwl, false);
    const threeAm = new Date('2026-07-04T03:30:00').getTime();
    applyEvent(s, { sessionId: 'a', tool: 'Read', tokens: 1, ts: threeAm });
    assert.equal(s.nightOwl, true);
  });
});

describe('state: streak', () => {
  it('same day keeps, next day increments, gap resets', () => {
    const s = emptyState();
    assert.equal(updateStreak(s, NOON), 1);
    assert.equal(updateStreak(s, NOON + 3600_000), 1);        // same day
    assert.equal(updateStreak(s, NOON + DAY), 2);             // next day
    assert.equal(updateStreak(s, NOON + 2 * DAY), 3);         // and again
    assert.equal(updateStreak(s, NOON + 5 * DAY), 1);         // gap → reset
  });

  it('dayKey is local-time stable', () => {
    assert.match(dayKey(NOON), /^2026-07-04$/);
  });
});

describe('state: levels', () => {
  it('maps totals to level with progress toward the next', () => {
    assert.equal(levelOf(0).index, 0);
    assert.equal(levelOf(99).index, 0);
    assert.equal(levelOf(100).index, 1);
    const l = levelOf(300); // halfway 100→500
    assert.equal(l.index, 1);
    assert.ok(Math.abs(l.progress - 0.5) < 1e-9);
    assert.equal(levelOf(1_000_000).next, null);
    assert.equal(levelOf(1_000_000).progress, 1);
  });
});

describe('godzilla mechanic', () => {
  function cityAfterDays(idle) {
    const s = emptyState();
    applyEvent(s, { sessionId: 'a', tool: 'Read', tokens: 1, ts: NOON });
    applyEvent(s, { sessionId: 'b', tool: 'Read', tokens: 1, ts: NOON });
    applyEvent(s, { sessionId: 'c', tool: 'Read', tokens: 1, ts: NOON });
    return { s, now: NOON + idle * DAY };
  }

  it('no damage while you code daily (0-1 idle days)', () => {
    let { s, now } = cityAfterDays(0);
    assert.equal(computeCityDamage(s, now), null);
    ({ s, now } = cityAfterDays(1));
    assert.equal(computeCityDamage(s, now), null);
  });

  it('one building breaks per extra idle day, capped at city size', () => {
    let { s, now } = cityAfterDays(2);
    assert.equal(computeCityDamage(s, now).brokenIds.length, 1);
    ({ s, now } = cityAfterDays(4));
    assert.equal(computeCityDamage(s, now).brokenIds.length, 3);
    ({ s, now } = cityAfterDays(30));
    assert.equal(computeCityDamage(s, now).brokenIds.length, 3); // only 3 buildings exist
    assert.equal(computeCityDamage(s, now).idleDays, 30);
  });

  it('damage is deterministic (same buildings break on every poll)', () => {
    const { s, now } = cityAfterDays(3);
    assert.deepEqual(computeCityDamage(s, now).brokenIds, computeCityDamage(s, now).brokenIds);
  });

  it('coming back after 2+ days counts a kaiju attack and unlocks survivor', () => {
    const { s, now } = cityAfterDays(3);
    applyEvent(s, { sessionId: 'd', tool: 'Read', tokens: 1, ts: now });
    assert.equal(s.kaijuAttacks, 1);
    assert.ok(s.achievements.includes('kaiju-survivor'));
    // city rebuilt: coding today means no derived damage
    assert.equal(computeCityDamage(s, now), null);
  });

  it('daysBetween is DST-safe day math', () => {
    assert.equal(daysBetween('2026-07-01', '2026-07-04'), 3);
    assert.equal(daysBetween('2026-07-04', '2026-07-04'), 0);
  });
});

describe('notifier decisions', () => {
  it('Stop notifies only after minTurnSeconds', () => {
    assert.equal(shouldNotifyStop(1000, 1000 + 44_000, 45), false);
    assert.equal(shouldNotifyStop(1000, 1000 + 45_000, 45), true);
    assert.equal(shouldNotifyStop(null, 99_000, 45), false);
  });

  it('attention pings are rate-limited', () => {
    assert.equal(shouldNotifyAttention(0, 100), true);
    assert.equal(shouldNotifyAttention(100, 100 + 59_000), false);
    assert.equal(shouldNotifyAttention(100, 100 + 60_000), true);
  });

  it('formats durations humanely', () => {
    assert.equal(formatDuration(30_000), '30s');
    assert.equal(formatDuration(150_000), '2m 30s');
  });
});

describe('token estimates', () => {
  it('estimates by tool with sane defaults', () => {
    assert.equal(estimateEventTokens('Grep', {}), 150);
    assert.equal(estimateEventTokens('UnknownTool', {}), 250);
    assert.equal(estimateEventTokens('Read', { file_path: '/nonexistent/x.js' }), 800);
    assert.ok(estimateEventTokens('Write', { content: 'x'.repeat(400) }) >= 130);
  });
});
