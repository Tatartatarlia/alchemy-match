import { useEffect, useMemo, useRef } from 'react';
import { drawFrame } from '../game/draw.js';
import { hitCell, layout } from '../game/geometry.js';

export default function Board({
  width,
  board,
  selection,
  anim,
  busy,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}) {
  const canvasRef = useRef(null);
  const propsRef = useRef({});
  const geo = useMemo(() => layout(width), [width]);
  propsRef.current = {
    board,
    selection,
    anim,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let frame = 0;

    const loop = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bitmapWidth = Math.round(geo.width * dpr);
      const bitmapHeight = Math.round(geo.height * dpr);
      if (canvas.width !== bitmapWidth || canvas.height !== bitmapHeight) {
        canvas.width = bitmapWidth;
        canvas.height = bitmapHeight;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const props = propsRef.current;
      drawFrame(ctx, {
        geo,
        board: props.board,
        selection: props.selection,
        anim: props.anim,
        now: performance.now(),
      });
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [geo]);

  const cellFromEvent = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * geo.width;
    const y = ((event.clientY - rect.top) / rect.height) * geo.height;
    return hitCell(geo, x, y);
  };

  return (
    <canvas
      ref={canvasRef}
      className={busy ? 'board-canvas is-busy' : 'board-canvas'}
      style={{ width: geo.width, height: geo.height }}
      role="application"
      aria-label="药材棋盘，六列四行。拖动连接相同药材，或单击消除单个药材。"
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.button != null && event.button !== 0) return;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // 指针已经松开时，浏览器会拒绝捕获
        }
        propsRef.current.onPointerDown(cellFromEvent(event));
      }}
      onPointerMove={(event) => {
        propsRef.current.onPointerMove(cellFromEvent(event));
      }}
      onPointerUp={(event) => {
        propsRef.current.onPointerUp(cellFromEvent(event));
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={() => propsRef.current.onPointerCancel()}
    />
  );
}
