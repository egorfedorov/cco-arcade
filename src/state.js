/**
 * CCO Arcade game state — pure logic, fully unit-testable.
 *
 * The idle game's rule: YOU don't play it — your Claude does. Every real tool
 * call feeds the city. Sessions become buildings, tokens become height,
 * day-streaks keep the lights on.
 */

export const MAX_SESSIONS = 60;

export const LEVELS = [
  { calls: 0, title: 'Terminal Rookie' },
  { calls: 100, title: 'Vibe Coder' },
  { calls: 500, title: 'Orchestrator' },
  { calls: 2_000, title: 'Agent Whisperer' },
  { calls: 8_000, title: 'Context Tycoon' },
  { calls: 25_000, title: 'Token Baron' },
  { calls: 100_000, title: 'Terminal Legend' },
];

export const ACHIEVEMENTS = [
  { id: 'first-blood', title: 'First tool call', test: s => s.totalEvents >= 1 },
  { id: 'century', title: '100 tool calls', test: s => s.totalEvents >= 100 },
  { id: 'k-club', title: '1,000 tool calls', test: s => s.totalEvents >= 1000 },
  { id: 'marathon', title: 'Marathon session: 500+ calls', test: s => Object.values(s.sessions).some(x => x.events >= 500) },
  { id: 'megatokens', title: '1M game tokens', test: s => s.totalTokens >= 1_000_000 },
  { id: 'streak-3', title: '3-day streak', test: s => s.streak >= 3 },
  { id: 'streak-7', title: '7-day streak', test: s => s.streak >= 7 },
  { id: 'night-owl', title: 'Night owl (a call at 2–5am)', test: s => s.nightOwl === true },
  { id: 'polyglot', title: '5 different projects', test: s => Object.keys(s.projects || {}).length >= 5 },
  { id: 'skyline', title: 'A skyline of 10 buildings', test: s => Object.keys(s.sessions).length >= 10 },
  { id: 'skyscraper', title: 'A 100K-token skyscraper', test: s => Object.values(s.sessions).some(x => x.tokens >= 100_000) },
  { id: 'metropolis', title: '10M game tokens', test: s => s.totalTokens >= 10_000_000 },
  { id: 'kaiju-survivor', title: 'Survived a Godzilla attack', test: s => (s.kaijuAttacks || 0) >= 1 },
  { id: 'kaiju-magnet', title: '3 Godzilla attacks (code more often!)', test: s => (s.kaijuAttacks || 0) >= 3 },
];

export function emptyState() {
  return {
    totalEvents: 0,
    totalTokens: 0,
    totalSessions: 0,
    streak: 0,
    lastDay: null,
    nightOwl: false,
    kaijuAttacks: 0,   // times Godzilla trashed the city while you were away
    projects: {},      // name -> events
    sessions: {},      // id -> { startedAt, lastTs, events, tokens, project, tools: {} }
    achievements: [],  // ids, in unlock order
    unlockedAt: {},    // id -> ts
  };
}

/** Day key in local time, e.g. "2026-07-04". */
export function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Streak update: same day → keep; consecutive day → +1; gap → reset to 1. */
export function updateStreak(state, ts) {
  const today = dayKey(ts);
  if (state.lastDay === today) return state.streak;
  if (state.lastDay) {
    const prev = new Date(state.lastDay + 'T12:00:00');
    const diffDays = Math.round((new Date(today + 'T12:00:00') - prev) / 86_400_000);
    state.streak = diffDays === 1 ? state.streak + 1 : 1;
  } else {
    state.streak = 1;
  }
  state.lastDay = today;
  return state.streak;
}

function idHash(s) {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Days between two dayKeys (local noon to dodge DST). */
export function daysBetween(dayA, dayB) {
  return Math.round((new Date(dayB + 'T12:00:00') - new Date(dayA + 'T12:00:00')) / 86_400_000);
}

/**
 * Godzilla mechanic — derived, never persisted. Skip coding for 2+ days and
 * the kaiju moves in: one building lies broken per extra idle day. Coding
 * again rebuilds the city instantly (lastDay becomes today → no damage).
 */
export function computeCityDamage(state, nowTs) {
  if (!state.lastDay) return null;
  const idleDays = daysBetween(state.lastDay, dayKey(nowTs));
  if (idleDays < 2) return null;
  const ids = Object.keys(state.sessions).sort((a, b) => idHash(a) - idHash(b));
  return {
    idleDays,
    brokenIds: ids.slice(0, Math.min(ids.length, idleDays - 1)),
  };
}

/** Apply one tool event. Mutates and returns state; pure of I/O. */
export function applyEvent(state, { sessionId, tool, tokens = 0, project = null, ts = 0 }) {
  state.totalEvents++;
  state.totalTokens += tokens;
  // Comeback after 2+ idle days = a Godzilla attack happened. Count it
  // BEFORE the streak update wipes lastDay (survivor achievements feed on it).
  if (state.lastDay && daysBetween(state.lastDay, dayKey(ts)) >= 2) {
    state.kaijuAttacks = (state.kaijuAttacks || 0) + 1;
  }
  updateStreak(state, ts);

  const hour = new Date(ts).getHours();
  if (hour >= 2 && hour < 5) state.nightOwl = true;

  if (project) state.projects[project] = (state.projects[project] || 0) + 1;

  if (!state.sessions[sessionId]) {
    state.totalSessions++;
    state.sessions[sessionId] = { startedAt: ts, lastTs: ts, events: 0, tokens: 0, project, tools: {} };
    // Cap the city: keep the newest MAX_SESSIONS buildings.
    const ids = Object.keys(state.sessions);
    if (ids.length > MAX_SESSIONS) {
      const oldest = ids.reduce((min, id) =>
        state.sessions[id].lastTs < state.sessions[min].lastTs ? id : min, ids[0]);
      delete state.sessions[oldest];
    }
  }
  const s = state.sessions[sessionId];
  s.events++;
  s.tokens += tokens;
  s.lastTs = ts;
  if (project && !s.project) s.project = project;
  s.tools[tool] = (s.tools[tool] || 0) + 1;

  // Unlock achievements (append-only, in order).
  for (const a of ACHIEVEMENTS) {
    if (!state.achievements.includes(a.id) && a.test(state)) {
      state.achievements.push(a.id);
      state.unlockedAt[a.id] = ts;
    }
  }
  return state;
}

export function levelOf(totalEvents) {
  let lvl = LEVELS[0], next = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (totalEvents >= LEVELS[i].calls) lvl = LEVELS[i];
    else { next = LEVELS[i]; break; }
  }
  const progress = next
    ? (totalEvents - lvl.calls) / (next.calls - lvl.calls)
    : 1;
  return { ...lvl, index: LEVELS.indexOf(lvl), next, progress: Math.min(1, progress) };
}
