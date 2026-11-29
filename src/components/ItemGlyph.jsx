import { useEffect, useRef } from 'react';
import { drawItem } from '../game/draw.js';

export default function ItemGlyph({ type }) {
  const ref = useRef(null);
  const size = 52;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawItem(ctx, 1, 1, size - 2, size - 2, type);
  }, [type]);

  return (
    <canvas
      ref={ref}
      className="glyph"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
