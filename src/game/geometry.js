import { COLS, ROWS } from './logic.js';

export function layout(width) {
  const frame = Math.max(8, Math.round(width * 0.016));
  const pad = frame + Math.max(10, Math.round(width * 0.022));
  const gap = Math.max(6, Math.round(width * 0.014));
  const cell = (width - pad * 2 - gap * (COLS - 1)) / COLS;
  const height = pad * 2 + ROWS * cell + gap * (ROWS - 1);
  return { width, height, frame, pad, gap, cell };
}

export function cellOrigin(geo, row, col) {
  const stride = geo.cell + geo.gap;
  return {
    x: geo.pad + col * stride,
    y: geo.pad + row * stride,
    size: geo.cell,
  };
}

export function hitCell(geo, x, y) {
  if (x < 0 || y < 0 || x > geo.width || y > geo.height) return null;
  const stride = geo.cell + geo.gap;
  const col = Math.floor((x - geo.pad) / stride);
  const row = Math.floor((y - geo.pad) / stride);
  if (row < 0 || col < 0 || row >= ROWS || col >= COLS) return null;
  return [row, col];
}
