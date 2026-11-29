export const COLS = 6;
export const ROWS = 4;

export const TYPES = ['gelatin', 'antler', 'powder'];

export const ITEM_NAMES = {
  gelatin: '黄明胶',
  antler: '鹿角霜',
  powder: '青石粉',
};

export const MODE_LABELS = {
  single: '单击',
  line: '连线',
  square: '方块',
};

let seq = 0;

export function uid(prefix = 'id') {
  seq += 1;
  return `${prefix}-${seq}`;
}

function pickType(rng) {
  const index = Math.min(TYPES.length - 1, Math.floor(rng() * TYPES.length));
  return TYPES[index];
}

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => ({ id: cell.id, type: cell.type })));
}

export function createBoard(rng = Math.random) {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({
      id: uid('cell'),
      type: pickType(rng),
    })),
  );
}

function inBounds(row, col) {
  return row >= 0 && col >= 0 && row < ROWS && col < COLS;
}

function singleSelection(row, col, type) {
  return {
    cells: [[row, col]],
    mode: 'single',
    capped: false,
    type,
  };
}

function lineCells(r0, c0, r1, c1) {
  const dr = Math.sign(r1 - r0);
  const dc = Math.sign(c1 - c0);
  const dist = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
  const cells = [];
  for (let i = 0; i <= dist; i += 1) {
    cells.push([r0 + dr * i, c0 + dc * i]);
  }
  return cells;
}

/**
 * 从按下的格子连到当前格子。
 * 横竖必须是同一条直线、物品相同，最多 4 个。
 * 斜向只有落在 2×2、3×3、4×4 的对角上，且整块全相同，才选中整块。
 */
export function resolveSelection(board, r0, c0, r1, c1) {
  const start = board?.[r0]?.[c0];
  if (!start) {
    return { cells: [], mode: 'single', capped: false, type: null };
  }
  const single = singleSelection(r0, c0, start.type);
  if (!inBounds(r1, c1) || (r0 === r1 && c0 === c1)) return single;

  if (r0 === r1 || c0 === c1) {
    const all = lineCells(r0, c0, r1, c1);
    const same = all.every(([row, col]) => board[row][col]?.type === start.type);
    if (!same || all.length < 2) return single;
    return {
      cells: all.slice(0, 4),
      mode: 'line',
      capped: all.length > 4,
      type: start.type,
    };
  }

  const dr = Math.abs(r1 - r0);
  const dc = Math.abs(c1 - c0);
  if (dr === dc && dr >= 1 && dr <= 3) {
    const rowStart = Math.min(r0, r1);
    const colStart = Math.min(c0, c1);
    const size = dr + 1;
    const cells = [];
    for (let row = rowStart; row < rowStart + size; row += 1) {
      for (let col = colStart; col < colStart + size; col += 1) {
        if (board[row][col]?.type !== start.type) return single;
        cells.push([row, col]);
      }
    }
    return { cells, mode: 'square', capped: false, type: start.type };
  }

  return single;
}

/** 手指稍微滑出已选格子时，保留上一次有效选区，避免断线。回到已选格子内则允许缩短。 */
export function stabilizeSelection(previous, next, cell) {
  if (!previous || previous.cells.length < 2) return next;
  if (!next || next.mode !== 'single') return next;
  if (!cell) return previous;
  const [row, col] = cell;
  const inside = previous.cells.some(([pr, pc]) => pr === row && pc === col);
  if (inside) return next;
  const near = previous.cells.some(
    ([pr, pc]) => Math.abs(pr - row) <= 1 && Math.abs(pc - col) <= 1,
  );
  return near ? previous : next;
}

export function collapse(board, removed, rng = Math.random) {
  const gone = new Set(removed.map(([row, col]) => `${row},${col}`));
  const next = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const pieces = [];

  for (let col = 0; col < COLS; col += 1) {
    const survivors = [];
    for (let row = 0; row < ROWS; row += 1) {
      if (!gone.has(`${row},${col}`)) {
        survivors.push({
          id: board[row][col].id,
          type: board[row][col].type,
          fromRow: row,
        });
      }
    }
    const need = ROWS - survivors.length;
    const spawned = Array.from({ length: need }, (_, index) => ({
      id: uid('cell'),
      type: pickType(rng),
      fromRow: index - need,
    }));
    const column = [...spawned, ...survivors];
    for (let row = 0; row < ROWS; row += 1) {
      const piece = column[row];
      next[row][col] = { id: piece.id, type: piece.type };
      pieces.push({
        id: piece.id,
        type: piece.type,
        col,
        fromRow: piece.fromRow,
        toRow: row,
      });
    }
  }

  return { board: next, pieces };
}

export function describeSelection(selection, busy) {
  if (busy) return '药材下落中…';
  if (!selection || selection.cells.length === 0) {
    return '按住沿横、竖、斜向拖动；单击可消除单个药材';
  }
  const name = ITEM_NAMES[selection.type] ?? '药材';
  if (selection.mode === 'square') {
    const size = Math.round(Math.sqrt(selection.cells.length));
    return `松手消除 ${size}×${size} 的${name}，共 ${selection.cells.length} 个`;
  }
  if (selection.mode === 'line') {
    return selection.capped
      ? `松手消除 ${name} ×${selection.cells.length}，已到横竖上限`
      : `松手消除 ${name} ×${selection.cells.length}`;
  }
  return `松手消除 1 个${name}，或继续拖向相同药材`;
}
