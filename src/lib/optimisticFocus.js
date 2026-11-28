/**
 * Optimistic focus credit for stats + leaderboard.
 *
 * When a pomodoro finishes we bump the cached numbers right away, before the
 * server has confirmed. Until it does, the bump is "pending": any refetch
 * that lands in the meantime (e.g. the stats modal opening) adds the pending
 * minutes on top of the server answer so the numbers never jump back down.
 * Once the server confirms, the pending bump is dropped and the caches are
 * refetched, which then return the real totals.
 */

/** @type {Map<string, { userId: string, date: string, minutes: number }>} */
const pending = new Map();

export function addPendingFocus(id, entry) {
  pending.set(id, entry);
}

export function clearPendingFocus(id) {
  pending.delete(id);
}

function pendingFor(userId) {
  const out = [];
  for (const p of pending.values()) {
    if (p.userId === userId) out.push(p);
  }
  return out;
}

/** Add minutes (and a session) to one day of an /analytics/calendar result. */
export function bumpCalendar(rows, date, minutes, sessions = 1) {
  if (!Array.isArray(rows)) return rows;
  let found = false;
  const next = rows.map((r) => {
    if (String(r?.date ?? "").slice(0, 10) !== date) return r;
    found = true;
    return {
      ...r,
      total_focus_minutes: (r.total_focus_minutes || 0) + minutes,
      session_count: (r.session_count || 0) + sessions,
    };
  });
  if (!found) {
    next.push({ date, total_focus_minutes: minutes, session_count: sessions });
  }
  return next;
}

/**
 * Add minutes to the viewer's leaderboard row, then re-rank. If they pass
 * someone in the top list they move up; if they climb into the top list from
 * the appended "you" row, the last top entry is dropped to keep its size.
 */
export function bumpBoard(board, userId, minutes) {
  if (!Array.isArray(board) || !userId) return board;
  const selfIdx = board.findIndex((e) => e.user_id === userId);
  if (selfIdx === -1) return board;

  // Top block = leading entries with contiguous ranks 1..k.
  let topLen = 0;
  while (topLen < board.length && board[topLen].rank === topLen + 1) topLen++;

  const self = { ...board[selfIdx], focus_minutes: board[selfIdx].focus_minutes + minutes };
  const inTop = selfIdx < topLen;
  const top = board.slice(0, topLen).filter((e) => e.user_id !== userId);

  const lastTop = top[top.length - 1];
  const entersTop = inTop || !lastTop || self.focus_minutes > lastTop.focus_minutes;

  if (!entersTop) {
    // Still outside the top list: keep their rank (we can't see who's between).
    return board.map((e, i) => (i === selfIdx ? self : e));
  }

  const size = inTop ? topLen : Math.max(topLen, 1);
  const merged = [...top, self]
    .sort((a, b) => b.focus_minutes - a.focus_minutes)
    .slice(0, size)
    .map((e, i) => ({ ...e, rank: i + 1 }));
  return merged;
}

/** Apply any not-yet-confirmed focus to a fresh calendar result. */
export function withPendingCalendar(rows, userId, from, to) {
  let out = rows;
  for (const p of pendingFor(userId)) {
    if (p.date >= from && p.date <= to) out = bumpCalendar(out, p.date, p.minutes);
  }
  return out;
}

export function withPendingAllTime(total, userId) {
  return pendingFor(userId).reduce((sum, p) => sum + p.minutes, total);
}

export function withPendingBoard(board, userId) {
  let out = board;
  for (const p of pendingFor(userId)) out = bumpBoard(out, userId, p.minutes);
  return out;
}
