import { useEffect, useRef, useState } from 'react';
import { cloneBoard, collapse, createBoard, resolveSelection, stabilizeSelection } from './logic.js';
import { applyOrderElimination, createOrder, retryOrder } from './order.js';
import { playClearSound, primeSound } from './sound.js';
import { loadSession, saveSession } from './session.js';
import { appendRecord, emptyHistory, loadHistory, saveHistory } from './storage.js';

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
}

function useBoardSession(initialBoard) {
  const [board, setBoard] = useState(initialBoard);
  const [selection, setSelection] = useState(null);
  const [anim, setAnim] = useState(null);
  const [busy, setBusy] = useState(false);

  const boardRef = useRef(board);
  const busyRef = useRef(false);
  const dragRef = useRef(null);
  const timeouts = useRef([]);
  const enabledRef = useRef(true);
  const listenerRef = useRef(null);

  boardRef.current = board;

  useEffect(() => () => {
    timeouts.current.forEach((id) => clearTimeout(id));
  }, []);

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timeouts.current.push(id);
  };

  const stopTimers = () => {
    timeouts.current.forEach((id) => clearTimeout(id));
    timeouts.current = [];
  };

  const eliminate = (result) => {
    if (!enabledRef.current || busyRef.current) return;
    const snapshot = boardRef.current;
    const [row, col] = result.cells[0] ?? [];
    const type = snapshot?.[row]?.[col]?.type;
    if (!type) return;
    if (!result.cells.every(([r, c]) => snapshot[r][c]?.type === type)) return;

    busyRef.current = true;
    setBusy(true);
    setSelection(null);
    dragRef.current = null;

    listenerRef.current?.({
      type,
      count: result.cells.length,
      mode: result.mode,
    });
    playClearSound({
      type,
      count: result.cells.length,
      mode: result.mode,
    });

    const { board: next, pieces } = collapse(snapshot, result.cells);
    boardRef.current = next;
    setBoard(next);

    const reduced = prefersReducedMotion();
    const clearMs = reduced ? 1 : 240;
    const particles = reduced
      ? []
      : result.cells.flatMap(([r, c]) =>
        Array.from({ length: 5 }, (_, index) => ({
          r,
          c,
          angle: (Math.PI * 2 * index) / 5 + (r + 1) * (c + 1) * 0.35,
          dist: 14 + ((index * 13 + r + c) % 20),
          radius: 2 + (index % 3),
        })),
      );

    setAnim({
      phase: 'clear',
      t0: performance.now(),
      duration: clearMs,
      board: snapshot,
      cells: result.cells,
      type,
      count: result.cells.length,
      mode: result.mode,
      particles,
    });

    later(() => {
      const maxDrop = pieces.reduce((max, piece) => Math.max(max, piece.toRow - piece.fromRow), 0);
      const fallMs = reduced ? 1 : Math.min(700, 260 + maxDrop * 80);
      setAnim({
        phase: 'fall',
        t0: performance.now(),
        duration: Math.max(fallMs, 1),
        pieces,
      });
      later(() => {
        setAnim(null);
        busyRef.current = false;
        setBusy(false);
      }, fallMs);
    }, clearMs);
  };

  const pointerDown = (cell) => {
    primeSound();
    if (!enabledRef.current || !cell || busyRef.current) return;
    const [row, col] = cell;
    const type = boardRef.current[row]?.[col]?.type;
    if (!type) return;
    const single = { cells: [[row, col]], mode: 'single', capped: false, type };
    dragRef.current = { row, col, leftOrigin: false, lastResult: single };
    setSelection(single);
  };

  const pointerMove = (cell) => {
    const drag = dragRef.current;
    if (!drag || !enabledRef.current || busyRef.current || !cell) return;
    if (cell[0] !== drag.row || cell[1] !== drag.col) drag.leftOrigin = true;
    const next = resolveSelection(boardRef.current, drag.row, drag.col, cell[0], cell[1]);
    const stable = stabilizeSelection(drag.lastResult, next, cell);
    drag.lastResult = stable;
    setSelection(stable);
  };

  const pointerUp = (cell) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || busyRef.current) return;
    if (!enabledRef.current) {
      setSelection(null);
      return;
    }

    let result = drag.lastResult;
    if (cell) {
      const next = resolveSelection(boardRef.current, drag.row, drag.col, cell[0], cell[1]);
      result = stabilizeSelection(result, next, cell);
    }

    if (result && result.mode !== 'single' && result.cells.length >= 2) {
      eliminate(result);
      return;
    }

    const onOrigin = cell && cell[0] === drag.row && cell[1] === drag.col;
    if (onOrigin && !drag.leftOrigin) {
      eliminate({
        cells: [[drag.row, drag.col]],
        mode: 'single',
        capped: false,
        type: boardRef.current[drag.row][drag.col].type,
      });
      return;
    }

    setSelection(null);
  };

  const pointerCancel = () => {
    dragRef.current = null;
    if (!busyRef.current) setSelection(null);
  };

  const replaceBoard = (nextBoard) => {
    stopTimers();
    dragRef.current = null;
    busyRef.current = false;
    boardRef.current = nextBoard;
    setBoard(nextBoard);
    setSelection(null);
    setAnim(null);
    setBusy(false);
  };

  return {
    board,
    selection,
    anim,
    busy,
    pointerDown,
    pointerMove,
    pointerUp,
    pointerCancel,
    replaceBoard,
    enabledRef,
    listenerRef,
  };
}

function freshAlchemy() {
  const board = createBoard();
  return {
    board,
    startBoard: cloneBoard(board),
    order: createOrder(),
  };
}

export function useGame() {
  const [boot] = useState(() => {
    const saved = loadSession();
    return {
      mode: saved?.mode ?? 'practice',
      practiceBoard: saved?.practiceBoard ?? createBoard(),
      alchemy: saved?.alchemyBoard
        ? {
          board: saved.alchemyBoard,
          startBoard: saved.startBoard ?? cloneBoard(saved.alchemyBoard),
          order: saved.order ?? createOrder(),
        }
        : freshAlchemy(),
    };
  });
  const [mode, setModeState] = useState(boot.mode);
  const [history, setHistory] = useState(() => loadHistory());
  const [order, setOrder] = useState(boot.alchemy.order);
  const startBoardRef = useRef(boot.alchemy.startBoard);

  const practice = useBoardSession(boot.practiceBoard);
  const alchemy = useBoardSession(boot.alchemy.board);

  useEffect(() => {
    saveSession({
      mode,
      practiceBoard: practice.board,
      alchemyBoard: alchemy.board,
      startBoard: startBoardRef.current,
      order,
    });
  }, [mode, practice.board, alchemy.board, order]);

  practice.enabledRef.current = true;
  practice.listenerRef.current = (entry) => {
    const record = {
      id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      at: Date.now(),
      type: entry.type,
      count: entry.count,
      mode: entry.mode,
    };
    setHistory((prev) => {
      const next = appendRecord(prev, record);
      saveHistory(next);
      return next;
    });
  };

  alchemy.enabledRef.current = order.status === 'playing';
  alchemy.listenerRef.current = (entry) => {
    setOrder((prev) => applyOrderElimination(prev, entry.type, entry.count));
  };

  const setMode = (next) => {
    practice.pointerCancel();
    alchemy.pointerCancel();
    setModeState(next);
  };

  const clearHistory = () => {
    const next = emptyHistory();
    saveHistory(next);
    setHistory(next);
  };

  const retryAlchemy = () => {
    if (alchemy.busy) return;
    alchemy.replaceBoard(cloneBoard(startBoardRef.current));
    setOrder((prev) => retryOrder(prev));
  };

  const nextAlchemyOrder = () => {
    if (alchemy.busy) return;
    startBoardRef.current = cloneBoard(alchemy.board);
    setOrder(createOrder());
  };

  const replaceAlchemyOrder = () => {
    if (alchemy.busy) return;
    const board = createBoard();
    startBoardRef.current = cloneBoard(board);
    alchemy.replaceBoard(board);
    setOrder(createOrder());
  };

  return {
    mode,
    setMode,
    history,
    clearHistory,
    order,
    practice,
    alchemy,
    retryAlchemy,
    nextAlchemyOrder,
    replaceAlchemyOrder,
  };
}
