import { COLS, ROWS, TYPES, cloneBoard } from './logic.js';

export const SESSION_KEY = 'alchemy-match-session-v1';

function uniqueId(id, row, col, seen) {
  const base = typeof id === 'string' && id ? id : `cell-${row}-${col}`;
  let next = base;
  let salt = 0;
  while (seen.has(next)) {
    salt += 1;
    next = `${base}-${salt}`;
  }
  seen.add(next);
  return next;
}

export function sanitizeBoard(data) {
  if (!Array.isArray(data) || data.length !== ROWS) return null;
  const seen = new Set();
  const board = [];
  for (let row = 0; row < ROWS; row += 1) {
    const source = data[row];
    if (!Array.isArray(source) || source.length !== COLS) return null;
    const nextRow = [];
    for (let col = 0; col < COLS; col += 1) {
      const cell = source[col];
      if (!TYPES.includes(cell?.type)) return null;
      nextRow.push({
        id: uniqueId(cell.id, row, col, seen),
        type: cell.type,
      });
    }
    board.push(nextRow);
  }
  return board;
}

function whole(value, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) return null;
  return number;
}

export function sanitizeOrder(data) {
  if (!data || typeof data !== 'object') return null;
  const targets = {};
  const collected = {};
  for (const type of TYPES) {
    const need = whole(data.targets?.[type], 1, 99);
    const have = whole(data.collected?.[type], 0, 999);
    if (need == null || have == null) return null;
    targets[type] = need;
    collected[type] = have;
  }
  const stepLimit = whole(data.stepLimit, 1, 999);
  const stepsLeft = whole(data.stepsLeft, 0, 999);
  if (stepLimit == null || stepsLeft == null || stepsLeft > stepLimit) return null;
  const done = TYPES.every((type) => collected[type] >= targets[type]);
  let status = 'playing';
  if (done) status = 'success';
  else if (stepsLeft <= 0) status = 'failed';
  return { targets, collected, stepsLeft, stepLimit, status };
}

export function readSession(data) {
  if (!data || typeof data !== 'object') return null;
  const practiceBoard = sanitizeBoard(data.practiceBoard);
  const alchemyBoard = sanitizeBoard(data.alchemyBoard);
  const startBoard = sanitizeBoard(data.startBoard);
  const order = sanitizeOrder(data.order);
  if (!practiceBoard && !alchemyBoard) return null;
  return {
    mode: data.mode === 'alchemy' ? 'alchemy' : 'practice',
    practiceBoard,
    alchemyBoard,
    startBoard: startBoard ?? (alchemyBoard ? cloneBoard(alchemyBoard) : null),
    order,
  };
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return readSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      mode: session.mode,
      practiceBoard: session.practiceBoard,
      alchemyBoard: session.alchemyBoard,
      startBoard: session.startBoard,
      order: session.order,
    }));
  } catch {
    // 无法写入时，这一次打开的页面里仍然保留棋盘
  }
}
