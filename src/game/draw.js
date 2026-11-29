import { COLS, ROWS, ITEM_NAMES } from './logic.js';
import { cellOrigin } from './geometry.js';

const PLATE_TOP = '#6d543c';
const PLATE_BOTTOM = '#3a291c';
const TILE_TOP = '#7b5d3f';
const TILE_MID = '#594029';
const TILE_BOTTOM = '#3c2a1b';
const RIM = '#e4c58a';
const RIM_HOT = '#ffe7ad';
const CHEVRON = '#3dce6c';

const PARTICLE = {
  gelatin: '#ffb43a',
  antler: '#f4f1ea',
  powder: '#7fe3e0',
};

const FLOAT_INK = {
  gelatin: '#ffe3a6',
  antler: '#f7f4ef',
  powder: '#d9fffe',
};

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function clamp01(value) {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function easeOut(value) {
  return 1 - (1 - value) ** 3;
}

function drawPlate(ctx, geo) {
  const { frame, width, height } = geo;
  ctx.save();
  roundRect(ctx, frame, frame, width - frame * 2, height - frame * 2, 18);
  const fill = ctx.createLinearGradient(0, frame, 0, height - frame);
  fill.addColorStop(0, PLATE_TOP);
  fill.addColorStop(1, PLATE_BOTTOM);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = RIM;
  ctx.stroke();
  roundRect(ctx, frame + 5, frame + 5, width - (frame + 5) * 2, height - (frame + 5) * 2, 14);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(70, 44, 24, 0.55)';
  ctx.stroke();
  ctx.restore();
}

function drawCorners(ctx, geo) {
  const inset = geo.frame + 8;
  const len = Math.max(14, geo.width * 0.028);
  const points = [
    [inset, inset, 1, 1],
    [geo.width - inset, inset, -1, 1],
    [inset, geo.height - inset, 1, -1],
    [geo.width - inset, geo.height - inset, -1, -1],
  ];
  ctx.save();
  ctx.strokeStyle = '#f0d7a2';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const [x, y, sx, sy] of points) {
    ctx.beginPath();
    ctx.moveTo(x + sx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTile(ctx, x, y, size) {
  const margin = size * 0.035;
  const radius = size * 0.16;
  const tx = x + margin;
  const ty = y + margin;
  const tw = size - margin * 2;
  const th = size - margin * 2;
  ctx.save();
  roundRect(ctx, tx, ty, tw, th, radius);
  const fill = ctx.createLinearGradient(tx, ty, tx, ty + th);
  fill.addColorStop(0, TILE_TOP);
  fill.addColorStop(0.48, TILE_MID);
  fill.addColorStop(1, TILE_BOTTOM);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.clip();
  const shine = ctx.createLinearGradient(tx, ty, tx, ty + th * 0.5);
  shine.addColorStop(0, 'rgba(255,255,255,0.16)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(tx, ty, tw, th * 0.5);
  ctx.restore();

  ctx.save();
  roundRect(ctx, tx, ty, tw, th, radius);
  ctx.lineWidth = Math.max(1.4, size * 0.02);
  ctx.strokeStyle = RIM;
  ctx.stroke();
  ctx.restore();
}

function drawChevron(ctx, x, y, size) {
  const cx = x + size / 2;
  const cy = y + size * 0.118;
  const s = size * 0.055;
  ctx.beginPath();
  ctx.moveTo(cx - s * 1.45, cy + s * 0.75);
  ctx.lineTo(cx, cy - s * 0.55);
  ctx.lineTo(cx + s * 1.45, cy + s * 0.75);
  ctx.strokeStyle = CHEVRON;
  ctx.lineWidth = Math.max(1.7, size * 0.024);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function itemBox(slot) {
  const top = slot.size * 0.14;
  const inset = slot.size * 0.045;
  return {
    x: slot.x + inset,
    y: slot.y + top,
    w: slot.size - inset * 2,
    h: slot.size - top - slot.size * 0.03,
  };
}

function drawShadow(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 6, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.9, w * 0.3, h * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, cx, cy, s, rot, points, colors) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  points.forEach(([px, py], index) => {
    const x = px * s;
    const y = py * s;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  const fill = ctx.createLinearGradient(-s, -s, s * 0.6, s);
  fill.addColorStop(0, colors[0]);
  fill.addColorStop(0.42, colors[1]);
  fill.addColorStop(1, colors[2]);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = Math.max(0.7, s * 0.07);
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.9)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.2, -s * 0.35);
  ctx.lineTo(s * 0.22, -s * 0.08);
  ctx.lineTo(-s * 0.02, s * 0.18);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  ctx.fill();
  ctx.restore();
}

function drawGelatin(ctx, x, y, w, h) {
  const cx = x + w * 0.5;
  drawShadow(ctx, x, y, w, h);

  ctx.save();
  ctx.lineWidth = Math.max(1, w * 0.016);
  ctx.strokeStyle = '#d9d3c8';
  ctx.fillStyle = '#f6f3ee';
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.9, w * 0.18, h * 0.038, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  roundRect(ctx, cx - w * 0.04, y + h * 0.7, w * 0.08, h * 0.16, w * 0.03);
  ctx.fillStyle = '#fbfaf7';
  ctx.fill();
  ctx.strokeStyle = '#e4e0d8';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.36, y + h * 0.52);
  ctx.quadraticCurveTo(cx - w * 0.42, y + h * 0.76, cx, y + h * 0.78);
  ctx.quadraticCurveTo(cx + w * 0.42, y + h * 0.76, cx + w * 0.36, y + h * 0.52);
  ctx.quadraticCurveTo(cx, y + h * 0.6, cx - w * 0.36, y + h * 0.52);
  ctx.closePath();
  const bowl = ctx.createLinearGradient(cx - w * 0.3, y + h * 0.5, cx + w * 0.2, y + h * 0.8);
  bowl.addColorStop(0, '#ffffff');
  bowl.addColorStop(0.55, '#f4f6f8');
  bowl.addColorStop(1, '#d5dbe3');
  ctx.fillStyle = bowl;
  ctx.fill();
  ctx.strokeStyle = '#e1e6ee';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.52, w * 0.36, h * 0.09, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = '#f7f8fa';
  ctx.lineWidth = Math.max(2, w * 0.035);
  ctx.stroke();

  const rocks = [
    [0.32, 0.5, 0.2, 0.2, [[-0.15, -0.85], [0.9, -0.35], [0.65, 0.55], [-0.25, 0.9], [-0.95, 0.15], [-0.7, -0.45]], ['#fff1c4', '#ffb43a', '#e07010']],
    [0.68, 0.48, 0.2, -0.25, [[0.05, -0.9], [0.95, -0.05], [0.5, 0.8], [-0.4, 0.7], [-0.9, -0.1], [-0.35, -0.7]], ['#ffe7a6', '#ff9d28', '#d4680c']],
    [0.5, 0.56, 0.16, 0.5, [[0, -0.9], [0.85, -0.15], [0.45, 0.85], [-0.55, 0.7], [-0.8, -0.2]], ['#ffd56a', '#f08a18', '#c45e08']],
    [0.46, 0.3, 0.18, -0.1, [[-0.05, -0.8], [0.8, -0.45], [0.7, 0.35], [0.1, 0.85], [-0.75, 0.4], [-0.85, -0.25]], ['#fff8dc', '#ffc247', '#ef8e16']],
    [0.3, 0.34, 0.13, 0.45, [[0, -0.9], [0.8, -0.1], [0.35, 0.8], [-0.65, 0.45], [-0.7, -0.4]], ['#fff', '#ffbf45', '#f09418']],
    [0.66, 0.32, 0.14, 0.7, [[0.1, -0.95], [0.85, 0.05], [0.25, 0.8], [-0.7, 0.35], [-0.55, -0.55]], ['#fff3c8', '#ffc44d', '#e88810']],
  ];
  rocks.forEach(([px, py, s, rot, points, colors]) => {
    drawRock(ctx, x + px * w, y + py * h, w * s, rot, points, colors);
  });

  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.54, w * 0.36, h * 0.1, 0, 0, Math.PI);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.2, w * 0.045);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, y + h * 0.54, w * 0.36, h * 0.1, 0, 0.15, Math.PI - 0.15);
  ctx.strokeStyle = '#d5dbe3';
  ctx.lineWidth = Math.max(1, w * 0.012);
  ctx.stroke();
  ctx.restore();
}

function drawAntlerPiece(ctx, x, y, s, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  ctx.beginPath();
  ctx.moveTo(0.02, 0.18);
  ctx.bezierCurveTo(0.08, 0.02, 0.16, 0.04, 0.2, -0.1);
  ctx.lineTo(0.08, -0.42);
  ctx.quadraticCurveTo(0.14, -0.5, 0.22, -0.4);
  ctx.lineTo(0.3, -0.12);
  ctx.bezierCurveTo(0.4, -0.22, 0.36, -0.5, 0.3, -0.66);
  ctx.quadraticCurveTo(0.38, -0.74, 0.46, -0.58);
  ctx.lineTo(0.48, -0.2);
  ctx.bezierCurveTo(0.62, -0.28, 0.78, -0.22, 0.9, -0.42);
  ctx.quadraticCurveTo(0.98, -0.34, 0.84, -0.16);
  ctx.lineTo(0.62, 0.02);
  ctx.quadraticCurveTo(0.34, 0.2, 0.02, 0.18);
  ctx.closePath();
  const bone = ctx.createLinearGradient(0, -0.7, 0.4, 0.2);
  bone.addColorStop(0, '#ffffff');
  bone.addColorStop(0.45, '#f0ece6');
  bone.addColorStop(1, '#c9c3ba');
  ctx.fillStyle = bone;
  ctx.fill();
  ctx.lineWidth = 0.035;
  ctx.strokeStyle = '#a39d94';
  ctx.stroke();
  ctx.restore();
}

function drawAntler(ctx, x, y, w, h) {
  drawShadow(ctx, x, y, w, h);
  const cx = x + w * 0.5;
  const cy = y + h * 0.58;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.28);
  roundRect(ctx, -w * 0.36, -h * 0.24, w * 0.72, h * 0.48, w * 0.04);
  const wood = ctx.createLinearGradient(-w * 0.3, -h * 0.2, w * 0.3, h * 0.2);
  wood.addColorStop(0, '#f3ddb4');
  wood.addColorStop(0.5, '#f8e7c6');
  wood.addColorStop(1, '#e2c088');
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.strokeStyle = '#c49658';
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.stroke();
  ctx.restore();

  drawAntlerPiece(ctx, x + w * 0.2, y + h * 0.62, w * 0.72, false);
  drawAntlerPiece(ctx, x + w * 0.78, y + h * 0.7, w * 0.62, true);
}

function drawPowder(ctx, x, y, w, h) {
  const cx = x + w * 0.5;
  const rimY = y + h * 0.58;
  drawShadow(ctx, x, y, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.4, rimY);
  ctx.bezierCurveTo(cx - w * 0.46, y + h * 0.96, cx + w * 0.46, y + h * 0.96, cx + w * 0.4, rimY);
  ctx.bezierCurveTo(cx + w * 0.22, rimY + h * 0.08, cx - w * 0.22, rimY + h * 0.08, cx - w * 0.4, rimY);
  ctx.closePath();
  const bowl = ctx.createLinearGradient(cx, rimY, cx, y + h);
  bowl.addColorStop(0, '#e7a15c');
  bowl.addColorStop(0.5, '#c47138');
  bowl.addColorStop(1, '#8a4a22');
  ctx.fillStyle = bowl;
  ctx.fill();
  ctx.lineWidth = Math.max(1, w * 0.016);
  ctx.strokeStyle = '#6b3816';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, rimY, w * 0.4, h * 0.12, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = '#f0c088';
  ctx.lineWidth = Math.max(1.5, w * 0.03);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - w * 0.34, rimY);
  ctx.bezierCurveTo(cx - w * 0.4, y + h * 0.34, cx - w * 0.12, y + h * 0.26, cx - w * 0.02, y + h * 0.28);
  ctx.bezierCurveTo(cx + w * 0.14, y + h * 0.22, cx + w * 0.42, y + h * 0.32, cx + w * 0.34, rimY);
  ctx.closePath();
  const heap = ctx.createLinearGradient(cx, y + h * 0.24, cx, rimY);
  heap.addColorStop(0, '#e7fffe');
  heap.addColorStop(0.35, '#8ee4e2');
  heap.addColorStop(1, '#3bb5b4');
  ctx.fillStyle = heap;
  ctx.fill();

  const grains = [
    [0.36, 0.42], [0.46, 0.34], [0.56, 0.32], [0.66, 0.4],
    [0.32, 0.5], [0.42, 0.44], [0.52, 0.4], [0.62, 0.46],
    [0.4, 0.52], [0.5, 0.5], [0.6, 0.54], [0.34, 0.54],
    [0.7, 0.5], [0.48, 0.36], [0.58, 0.48],
  ];
  grains.forEach(([px, py], index) => {
    ctx.beginPath();
    ctx.fillStyle = index % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(24, 130, 128, 0.35)';
    ctx.arc(x + px * w, y + py * h, w * (index % 2 ? 0.018 : 0.026), 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.beginPath();
  ctx.ellipse(cx - w * 0.04, y + h * 0.36, w * 0.12, h * 0.045, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, rimY, w * 0.4, h * 0.12, 0, 0.05, Math.PI - 0.05);
  ctx.strokeStyle = '#a86432';
  ctx.lineWidth = Math.max(2.4, w * 0.05);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, rimY + h * 0.012, w * 0.34, h * 0.07, 0, 0.2, Math.PI - 0.2);
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.35)';
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.stroke();
  ctx.restore();
}

export function drawItem(ctx, x, y, w, h, type, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (type === 'gelatin') drawGelatin(ctx, x, y, w, h);
  else if (type === 'antler') drawAntler(ctx, x, y, w, h);
  else drawPowder(ctx, x, y, w, h);
  ctx.restore();
}

function drawItemInCell(ctx, geo, row, col, type, alpha, scale) {
  const slot = cellOrigin(geo, row, col);
  const box = itemBox(slot);
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);
  drawItem(ctx, box.x, box.y, box.w, box.h, type, alpha);
  ctx.restore();
}

function drawSelection(ctx, geo, selection, alpha, showPath) {
  if (!selection?.cells?.length) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  selection.cells.forEach(([row, col]) => {
    const slot = cellOrigin(geo, row, col);
    const margin = slot.size * 0.035;
    const radius = slot.size * 0.16;
    roundRect(ctx, slot.x + margin, slot.y + margin, slot.size - margin * 2, slot.size - margin * 2, radius);
    ctx.fillStyle = 'rgba(255, 214, 110, 0.22)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, slot.size * 0.032);
    ctx.strokeStyle = RIM_HOT;
    ctx.shadowColor = 'rgba(255, 196, 70, 0.9)';
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.shadowBlur = 0;
  });

  if (selection.mode === 'square') {
    const rows = selection.cells.map(([row]) => row);
    const cols = selection.cells.map(([, col]) => col);
    const minRow = Math.min(...rows);
    const maxRow = Math.max(...rows);
    const minCol = Math.min(...cols);
    const maxCol = Math.max(...cols);
    const a = cellOrigin(geo, minRow, minCol);
    const b = cellOrigin(geo, maxRow, maxCol);
    const outset = 3;
    roundRect(
      ctx,
      a.x - outset,
      a.y - outset,
      b.x + b.size - a.x + outset * 2,
      b.y + b.size - a.y + outset * 2,
      16,
    );
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 226, 140, 0.95)';
    ctx.stroke();
  }

  if (showPath && selection.mode === 'line' && selection.cells.length >= 2) {
    const centers = selection.cells.map(([row, col]) => {
      const slot = cellOrigin(geo, row, col);
      return [slot.x + slot.size / 2, slot.y + slot.size / 2];
    });
    ctx.beginPath();
    centers.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.lineWidth = Math.max(4, geo.cell * 0.055);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 214, 90, 0.92)';
    ctx.stroke();
    const [x1, y1] = centers[centers.length - 2];
    const [x2, y2] = centers[centers.length - 1];
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const head = geo.cell * 0.16;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - 0.45), y2 - head * Math.sin(angle - 0.45));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle + 0.45), y2 - head * Math.sin(angle + 0.45));
    ctx.stroke();
  }
  ctx.restore();
}

function clipPlate(ctx, geo) {
  roundRect(
    ctx,
    geo.frame + 2,
    geo.frame + 2,
    geo.width - (geo.frame + 2) * 2,
    geo.height - (geo.frame + 2) * 2,
    16,
  );
  ctx.clip();
}

function drawChevrons(ctx, geo) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const slot = cellOrigin(geo, row, col);
      drawChevron(ctx, slot.x, slot.y, slot.size);
    }
  }
}

function drawTiles(ctx, geo) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const slot = cellOrigin(geo, row, col);
      drawTile(ctx, slot.x, slot.y, slot.size);
    }
  }
}

function drawFloat(ctx, geo, anim, progress) {
  if (!anim.cells?.length) return;
  let sx = 0;
  let sy = 0;
  anim.cells.forEach(([row, col]) => {
    const slot = cellOrigin(geo, row, col);
    sx += slot.x + slot.size / 2;
    sy += slot.y + slot.size / 2;
  });
  sx /= anim.cells.length;
  sy = Math.max(geo.cell * 0.35, sy / anim.cells.length - geo.cell * (0.42 + progress * 0.45));
  const text = `${ITEM_NAMES[anim.type] ?? ''} ×${anim.count}`;
  ctx.save();
  ctx.globalAlpha = 1 - progress;
  ctx.font = `700 ${Math.round(geo.cell * 0.22)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(70, 36, 16, 0.45)';
  ctx.strokeText(text, sx, sy);
  ctx.fillStyle = FLOAT_INK[anim.type] ?? '#fff8ea';
  ctx.fillText(text, sx, sy);
  ctx.restore();
}

function drawParticles(ctx, geo, anim, progress) {
  anim.particles?.forEach((particle) => {
    const slot = cellOrigin(geo, particle.r, particle.c);
    const cx = slot.x + slot.size / 2 + Math.cos(particle.angle) * particle.dist * progress;
    const cy = slot.y + slot.size / 2 + Math.sin(particle.angle) * particle.dist * progress;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = PARTICLE[anim.type] ?? '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy, particle.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

export function drawFrame(ctx, { geo, board, selection, anim, now }) {
  ctx.clearRect(0, 0, geo.width, geo.height);
  drawPlate(ctx, geo);
  drawTiles(ctx, geo);

  ctx.save();
  clipPlate(ctx, geo);

  if (anim?.phase === 'fall') {
    const progress = easeOut(clamp01((now - anim.t0) / anim.duration));
    const ordered = [...anim.pieces].sort((a, b) => {
      const ar = a.fromRow + (a.toRow - a.fromRow) * progress;
      const br = b.fromRow + (b.toRow - b.fromRow) * progress;
      return ar - br || a.col - b.col;
    });
    ordered.forEach((piece) => {
      const row = piece.fromRow + (piece.toRow - piece.fromRow) * progress;
      drawItemInCell(ctx, geo, row, piece.col, piece.type, 1, 1);
    });
  } else if (anim?.phase === 'clear') {
    const progress = clamp01((now - anim.t0) / anim.duration);
    const removed = new Set(anim.cells.map(([row, col]) => `${row},${col}`));
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const dying = removed.has(`${row},${col}`);
        const alpha = dying ? 1 - progress : 1;
        if (alpha <= 0.02) continue;
        drawItemInCell(
          ctx,
          geo,
          row,
          col,
          anim.board[row][col].type,
          alpha,
          dying ? 1 - progress * 0.35 : 1,
        );
      }
    }
    drawParticles(ctx, geo, anim, progress);
  } else if (board) {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        drawItemInCell(ctx, geo, row, col, board[row][col].type, 1, 1);
      }
    }
  }
  ctx.restore();

  if (anim?.phase === 'clear') {
    const progress = clamp01((now - anim.t0) / anim.duration);
    drawSelection(ctx, geo, { cells: anim.cells, mode: anim.mode }, 1 - progress, false);
    drawFloat(ctx, geo, anim, progress);
  } else if (selection) {
    drawSelection(ctx, geo, selection, 1, true);
  }

  drawChevrons(ctx, geo);
  drawCorners(ctx, geo);
}
