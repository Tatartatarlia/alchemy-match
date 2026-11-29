import { TYPES } from './logic.js';

export const HISTORY_KEY = 'alchemy-match-history-v1';
const MAX_LOGS = 50;
const MODES = new Set(['single', 'line', 'square']);

export function emptyHistory() {
  return {
    totals: { gelatin: 0, antler: 0, powder: 0 },
    operations: 0,
    logs: [],
  };
}

function readOperations(value, logCount) {
  const count = Number(value);
  if (Number.isInteger(count) && count >= 0) return Math.max(count, logCount);
  return logCount;
}

export function sanitizeHistory(data) {
  const totals = { gelatin: 0, antler: 0, powder: 0 };
  for (const type of TYPES) {
    const value = Number(data?.totals?.[type]);
    if (Number.isFinite(value) && value > 0) totals[type] = Math.floor(value);
  }

  const logs = [];
  if (Array.isArray(data?.logs)) {
    for (const entry of data.logs) {
      const count = Number(entry?.count);
      const at = Number(entry?.at);
      if (!TYPES.includes(entry?.type) || !MODES.has(entry?.mode)) continue;
      if (!Number.isInteger(count) || count <= 0 || !Number.isFinite(at)) continue;
      logs.push({
        id: String(entry.id ?? `${at}-${logs.length}`),
        at,
        type: entry.type,
        count,
        mode: entry.mode,
      });
      if (logs.length >= MAX_LOGS) break;
    }
  }

  return {
    totals,
    operations: readOperations(data?.operations, logs.length),
    logs,
  };
}

export function appendRecord(history, entry) {
  if (!TYPES.includes(entry?.type)) return history;
  if (!Number.isInteger(entry.count) || entry.count <= 0) return history;
  const previous = Number.isInteger(history.operations) ? history.operations : history.logs.length;
  return {
    totals: {
      ...history.totals,
      [entry.type]: history.totals[entry.type] + entry.count,
    },
    operations: previous + 1,
    logs: [entry, ...history.logs].slice(0, MAX_LOGS),
  };
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return emptyHistory();
    return sanitizeHistory(JSON.parse(raw));
  } catch {
    return emptyHistory();
  }
}

export function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // 无存储空间或隐私模式时只保留当前页面中的记录
  }
}
