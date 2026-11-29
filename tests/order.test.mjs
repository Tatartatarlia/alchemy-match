import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyOrderElimination, createOrder, retryOrder } from '../src/game/order.js';

describe('炼药订单', () => {
  it('只有一张订单，步数比三种药材需求之和多 2', () => {
    const order = createOrder(() => 0);
    assert.deepEqual(order.targets, { gelatin: 4, antler: 4, powder: 4 });
    assert.equal(order.stepLimit, 14);
    assert.equal(order.stepsLeft, 14);
    assert.equal(order.status, 'playing');
    assert.deepEqual(order.collected, { gelatin: 0, antler: 0, powder: 0 });
  });

  it('每次消除只扣 1 步，并累加该药材数量', () => {
    const order = createOrder(() => 0);
    const next = applyOrderElimination(order, 'gelatin', 4);
    assert.equal(next.collected.gelatin, 4);
    assert.equal(next.stepsLeft, 13);
    assert.equal(next.status, 'playing');
    assert.equal(order.stepsLeft, 14);
  });

  it('收齐订单时，用掉最后一步也算完成', () => {
    const order = {
      targets: { gelatin: 1, antler: 1, powder: 1 },
      collected: { gelatin: 1, antler: 1, powder: 0 },
      stepsLeft: 1,
      stepLimit: 5,
      status: 'playing',
    };
    const next = applyOrderElimination(order, 'powder', 3);
    assert.equal(next.status, 'success');
    assert.equal(next.stepsLeft, 0);
    assert.equal(next.collected.powder, 3);
  });

  it('步数用尽且未收齐时失败', () => {
    const order = {
      targets: { gelatin: 4, antler: 4, powder: 4 },
      collected: { gelatin: 1, antler: 0, powder: 0 },
      stepsLeft: 1,
      stepLimit: 14,
      status: 'playing',
    };
    const next = applyOrderElimination(order, 'antler', 1);
    assert.equal(next.status, 'failed');
    assert.equal(next.stepsLeft, 0);
  });

  it('结束后不再改变订单', () => {
    const order = {
      targets: { gelatin: 1, antler: 1, powder: 1 },
      collected: { gelatin: 1, antler: 1, powder: 1 },
      stepsLeft: 0,
      stepLimit: 5,
      status: 'success',
    };
    assert.equal(applyOrderElimination(order, 'gelatin', 1), order);
  });

  it('再试一次保留同一张订单的需求，并恢复步数', () => {
    const failed = {
      targets: { gelatin: 6, antler: 5, powder: 4 },
      collected: { gelatin: 2, antler: 1, powder: 0 },
      stepsLeft: 0,
      stepLimit: 17,
      status: 'failed',
    };
    const again = retryOrder(failed);
    assert.deepEqual(again.targets, failed.targets);
    assert.equal(again.stepLimit, 17);
    assert.equal(again.stepsLeft, 17);
    assert.equal(again.status, 'playing');
    assert.deepEqual(again.collected, { gelatin: 0, antler: 0, powder: 0 });
  });
});
