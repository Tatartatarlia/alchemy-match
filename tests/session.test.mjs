import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readSession, sanitizeBoard, sanitizeOrder } from '../src/game/session.js';

function cell(type, id) {
  return { id, type };
}

function fullBoard(type = 'gelatin') {
  return Array.from({ length: 4 }, (_, row) =>
    Array.from({ length: 6 }, (_, col) => cell(type, `${type}-${row}-${col}`)),
  );
}

describe('棋盘存档', () => {
  it('保留六列四行的药材和编号', () => {
    const board = fullBoard('antler');
    board[1][2] = cell('powder', 'keep');
    const saved = sanitizeBoard(board);
    assert.equal(saved[1][2].type, 'powder');
    assert.equal(saved[1][2].id, 'keep');
    assert.equal(saved.length, 4);
    assert.equal(saved[0].length, 6);
  });

  it('尺寸不对或种类不明的棋盘会丢掉', () => {
    assert.equal(sanitizeBoard(fullBoard().slice(0, 3)), null);
    const broken = fullBoard();
    broken[0][0] = { id: 'x', type: 'stone' };
    assert.equal(sanitizeBoard(broken), null);
  });

  it('重复编号会改成不重复的', () => {
    const board = fullBoard();
    board[0][1] = cell('gelatin', 'same');
    board[0][0] = cell('powder', 'same');
    const saved = sanitizeBoard(board);
    assert.notEqual(saved[0][0].id, saved[0][1].id);
  });
});

describe('刷新后的对局', () => {
  it('两块棋盘、订单和模式一起读回来', () => {
    const practiceBoard = fullBoard('gelatin');
    const alchemyBoard = fullBoard('powder');
    const session = readSession({
      mode: 'alchemy',
      practiceBoard,
      alchemyBoard,
      startBoard: alchemyBoard,
      order: {
        targets: { gelatin: 4, antler: 5, powder: 6 },
        collected: { gelatin: 4, antler: 5, powder: 6 },
        stepsLeft: 2,
        stepLimit: 17,
        status: 'playing',
      },
    });
    assert.equal(session.mode, 'alchemy');
    assert.equal(session.practiceBoard[0][0].type, 'gelatin');
    assert.equal(session.alchemyBoard[0][0].type, 'powder');
    assert.equal(session.startBoard[0][0].type, 'powder');
    assert.equal(session.order.status, 'success');
    assert.equal(session.order.stepsLeft, 2);
  });

  it('没有棋盘的存档不能用', () => {
    assert.equal(readSession({ mode: 'alchemy' }), null);
    assert.equal(sanitizeOrder(null), null);
  });
});
