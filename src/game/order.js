import { TYPES } from './logic.js';

const EMPTY_COLLECTED = { gelatin: 0, antler: 0, powder: 0 };

function rollTarget(rng) {
  return 4 + Math.floor(rng() * 4);
}

/** 一张订单。步数比需求总数多 2 步，用来清开挡路的药材；连消可以省步。 */
export function createOrder(rng = Math.random) {
  const targets = {
    gelatin: rollTarget(rng),
    antler: rollTarget(rng),
    powder: rollTarget(rng),
  };
  const sum = TYPES.reduce((total, type) => total + targets[type], 0);
  const stepLimit = sum + 2;
  return {
    targets,
    collected: { ...EMPTY_COLLECTED },
    stepsLeft: stepLimit,
    stepLimit,
    status: 'playing',
  };
}

export function orderComplete(order) {
  return TYPES.every((type) => order.collected[type] >= order.targets[type]);
}

/** 一次消除计 1 步。收齐时即使这一步用完步数，也算完成。 */
export function applyOrderElimination(order, type, count) {
  if (!order || order.status !== 'playing') return order;
  if (!TYPES.includes(type) || !Number.isInteger(count) || count <= 0) return order;
  const collected = {
    ...order.collected,
    [type]: order.collected[type] + count,
  };
  const stepsLeft = order.stepsLeft - 1;
  const done = TYPES.every((item) => collected[item] >= order.targets[item]);
  let status = 'playing';
  if (done) status = 'success';
  else if (stepsLeft <= 0) status = 'failed';
  return { ...order, collected, stepsLeft, status };
}

export function retryOrder(order) {
  return {
    ...order,
    collected: { ...EMPTY_COLLECTED },
    stepsLeft: order.stepLimit,
    status: 'playing',
  };
}
