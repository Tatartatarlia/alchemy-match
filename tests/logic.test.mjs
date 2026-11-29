import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COLS,
  ROWS,
  collapse,
  resolveSelection,
  stabilizeSelection,
} from '../src/game/logic.js';
import { appendRecord, emptyHistory, sanitizeHistory } from '../src/game/storage.js';

const TYPE = { G: 'gelatin', A: 'antler', P: 'powder' };

function boardFrom(lines) {
  assert.equal(lines.length, ROWS);
  return lines.map((line, row) => {
    assert.equal(line.length, COLS);
    return [...line].map((ch, col) => ({ id: `${row}-${col}`, type: TYPE[ch] }));
  });
}

describe('连线规则', () => {
  it('横竖连接 2 到 4 个相同物品', () => {
    const board = boardFrom([
      'GGGGAA',
      'AAAAAA',
      'PPPPPP',
      'GGGGGG',
    ]);
    const three = resolveSelection(board, 0, 0, 0, 2);
    assert.equal(three.mode, 'line');
    assert.deepEqual(three.cells, [[0, 0], [0, 1], [0, 2]]);
    assert.equal(three.capped, false);

    const four = resolveSelection(board, 0, 0, 0, 3);
    assert.equal(four.cells.length, 4);
  });

  it('横竖超过 4 个时只保留从起点开始的 4 个', () => {
    const board = boardFrom([
      'GGGGGG',
      'AAAAAA',
      'PPPPPP',
      'GAGAGA',
    ]);
    const capped = resolveSelection(board, 0, 5, 0, 0);
    assert.equal(capped.mode, 'line');
    assert.equal(capped.capped, true);
    assert.deepEqual(capped.cells, [[0, 5], [0, 4], [0, 3], [0, 2]]);
  });

  it('直线中间种类不同时不能连过去', () => {
    const board = boardFrom([
      'GGAGGG',
      'AAAAAA',
      'PPPPPP',
      'GGGGGG',
    ]);
    const broken = resolveSelection(board, 0, 0, 0, 5);
    assert.equal(broken.mode, 'single');
    assert.deepEqual(broken.cells, [[0, 0]]);
  });

  it('竖向最多连满 4 个', () => {
    const board = boardFrom([
      'GAAAAA',
      'GAAAAA',
      'GPPPPP',
      'GPPPPP',
    ]);
    const vertical = resolveSelection(board, 0, 0, 3, 0);
    assert.equal(vertical.mode, 'line');
    assert.equal(vertical.cells.length, 4);
    assert.equal(vertical.capped, false);
  });

  it('2×2、3×3、4×4 全相同才允许斜向整块选择', () => {
    const board = boardFrom([
      'GGGGAA',
      'GGGGAA',
      'GGGGPP',
      'GGGGPP',
    ]);
    const square2 = resolveSelection(board, 0, 4, 1, 5);
    assert.equal(square2.mode, 'square');
    assert.equal(square2.cells.length, 4);

    const square3 = resolveSelection(board, 0, 0, 2, 2);
    assert.equal(square3.mode, 'square');
    assert.equal(square3.cells.length, 9);

    const square4 = resolveSelection(board, 3, 3, 0, 0);
    assert.equal(square4.mode, 'square');
    assert.equal(square4.cells.length, 16);
    assert.equal(square4.type, 'gelatin');
  });

  it('斜向方块里有不同物品时不能连续选择', () => {
    const board = boardFrom([
      'GAGPPP',
      'AGGPPP',
      'PPPPPP',
      'AAAAAA',
    ]);
    const mixed = resolveSelection(board, 0, 0, 1, 1);
    assert.equal(mixed.mode, 'single');
  });

  it('不是正方块的斜向不能选择', () => {
    const board = boardFrom([
      'GGGGGG',
      'GGGGGG',
      'GGGGGG',
      'GGGGGG',
    ]);
    const skew = resolveSelection(board, 0, 0, 1, 2);
    assert.equal(skew.mode, 'single');
  });
});

describe('拖动容错', () => {
  const line = {
    cells: [[0, 0], [0, 1], [0, 2]],
    mode: 'line',
    capped: false,
    type: 'gelatin',
  };
  const single = {
    cells: [[0, 0]],
    mode: 'single',
    capped: false,
    type: 'gelatin',
  };

  it('滑到选区旁一格时保留已连上的物品', () => {
    const kept = stabilizeSelection(line, single, [1, 2]);
    assert.equal(kept, line);
  });

  it('回到起点时允许缩回单格', () => {
    const back = stabilizeSelection(line, single, [0, 0]);
    assert.equal(back, single);
  });

  it('滑远了就取消连线', () => {
    const dropped = stabilizeSelection(line, single, [3, 5]);
    assert.equal(dropped, single);
  });
});

describe('消除后下落', () => {
  it('上方物品落入空位，顶部按随机结果补新物品', () => {
    const board = boardFrom([
      'GAPGAP',
      'AAAAAA',
      'PPPPPP',
      'GGGGGG',
    ]);
    const { board: next, pieces } = collapse(board, [[1, 0], [2, 0]], () => 0);
    assert.equal(next[2][0].id, '0-0');
    assert.equal(next[3][0].id, '3-0');
    assert.equal(next[0][0].type, 'gelatin');
    assert.equal(next[1][0].type, 'gelatin');
    assert.equal(next[0][1].id, '0-1');
    assert.equal(next[3][1].id, '3-1');

    const moved = pieces.find((piece) => piece.id === '0-0');
    assert.deepEqual([moved.fromRow, moved.toRow, moved.col], [0, 2, 0]);
    const spawned = pieces.find((piece) => piece.col === 0 && piece.toRow === 0);
    assert.equal(spawned.fromRow, -2);
  });

  it('整列消除后从上方掉入 4 个新物品', () => {
    const board = boardFrom([
      'GAPGAP',
      'AAAAAA',
      'PPPPPP',
      'GGGGGG',
    ]);
    const removed = [0, 1, 2, 3].map((row) => [row, 2]);
    const { pieces } = collapse(board, removed, () => 0.9);
    const column = pieces.filter((piece) => piece.col === 2).sort((a, b) => a.toRow - b.toRow);
    assert.deepEqual(column.map((piece) => piece.fromRow), [-4, -3, -2, -1]);
    assert.equal(column[0].type, 'powder');
  });
});

describe('消除记录', () => {
  it('按种类累加数量，并保留最近的记录', () => {
    const first = appendRecord(emptyHistory(), {
      id: 'a',
      at: 1,
      type: 'gelatin',
      count: 4,
      mode: 'line',
    });
    const second = appendRecord(first, {
      id: 'b',
      at: 2,
      type: 'powder',
      count: 1,
      mode: 'single',
    });
    assert.equal(second.totals.gelatin, 4);
    assert.equal(second.totals.powder, 1);
    assert.equal(second.totals.antler, 0);
    assert.equal(second.logs[0].id, 'b');
    assert.equal(second.operations, 2);
    assert.equal(emptyHistory().operations, 0);
  });

  it('没有次数的旧记录按明细条数补上，已有次数不会被明细上限缩小', () => {
    const inferred = sanitizeHistory({
      totals: { gelatin: 4, antler: 0, powder: 1 },
      logs: [
        { id: 'b', at: 2, type: 'powder', count: 1, mode: 'single' },
        { id: 'a', at: 1, type: 'gelatin', count: 4, mode: 'line' },
      ],
    });
    assert.equal(inferred.operations, 2);

    const kept = sanitizeHistory({
      totals: { gelatin: 0, antler: 0, powder: 0 },
      operations: 80,
      logs: [
        { id: 'only', at: 3, type: 'gelatin', count: 2, mode: 'line' },
      ],
    });
    assert.equal(kept.operations, 80);
  });

  it('脏数据会被丢掉', () => {
    const clean = sanitizeHistory({
      totals: { gelatin: 2.8, antler: -3, powder: '4', extra: 9 },
      logs: [
        { id: 7, at: 10, type: 'antler', count: 2, mode: 'square' },
        { id: 'bad', at: 11, type: 'nope', count: 1, mode: 'single' },
        { id: 'zero', at: 12, type: 'gelatin', count: 0, mode: 'line' },
      ],
    });
    assert.deepEqual(clean.totals, { gelatin: 2, antler: 0, powder: 4 });
    assert.equal(clean.logs.length, 1);
    assert.equal(clean.logs[0].type, 'antler');
    assert.equal(clean.logs[0].id, '7');
    assert.equal(clean.operations, 1);
  });
});
