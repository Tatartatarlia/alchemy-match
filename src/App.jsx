import { useLayoutEffect, useRef, useState } from 'react';
import Board from './components/Board.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import HistoryPanel from './components/HistoryPanel.jsx';
import OrderPanel from './components/OrderPanel.jsx';
import { describeSelection, TYPES } from './game/logic.js';
import { isSoundEnabled, primeSound, setSoundEnabled } from './game/sound.js';
import { useGame } from './game/useGame.js';

const PRACTICE_RULES = [
  '按住药材，沿横向或竖向拖动，连接 2 到 4 个相同药材，松手消除。',
  '斜向拖到对角时，只有 2×2、3×3、4×4 区域内全部相同，才会整块选中并消除。',
  '单击一个药材，直接消除这一个。消除后上方落下，空位从顶部随机补入。',
];

const ALCHEMY_RULES = [
  ...PRACTICE_RULES,
  '每消除一次消耗 1 步，不论消掉几个。步数用尽前收齐这一张订单。',
];

function useContainerWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = () => {
      const next = Math.floor(element.clientWidth);
      setWidth((prev) => (prev === next ? prev : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

export default function App() {
  const game = useGame();
  const [askClear, setAskClear] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [wrapRef, width] = useContainerWidth();
  const alchemyMode = game.mode === 'alchemy';
  const session = alchemyMode ? game.alchemy : game.practice;
  const operations = Number.isInteger(game.history.operations)
    ? game.history.operations
    : game.history.logs.length;
  const hasHistory = operations > 0
    || TYPES.some((type) => game.history.totals[type] > 0);

  let hint = describeSelection(session.selection, session.busy);
  if (alchemyMode && game.order.status === 'success') hint = '订单已完成，可以开始下一单';
  if (alchemyMode && game.order.status === 'failed') hint = '步数已用尽，可以再试一次或换一单';
  const hintHot = !alchemyMode || game.order.status === 'playing'
    ? session.selection && session.selection.mode !== 'single' && !session.busy
    : false;
  const rules = alchemyMode ? ALCHEMY_RULES : PRACTICE_RULES;

  return (
    <main className="app">
      <header className="hero">
        <div className="seal" aria-hidden="true">消</div>
        <div>
          <h1>药材连消</h1>
          <p className="subtitle">黄明胶、鹿角霜、青石粉</p>
        </div>
        <div className="hero-actions">
          <div className="sound-switch">
            <span>音效</span>
            <button
              type="button"
              aria-pressed={soundOn}
              aria-label={soundOn ? '关闭消除音效' : '打开消除音效'}
              onClick={() => {
                const next = !soundOn;
                setSoundEnabled(next);
                setSoundOn(next);
                if (next) primeSound();
              }}
            >
              {soundOn ? '开' : '关'}
            </button>
          </div>
          <label className="mode-switch">
            模式
            <select
              value={game.mode}
              aria-label="游戏模式"
              onChange={(event) => {
                setAskClear(false);
                game.setMode(event.target.value);
              }}
            >
              <option value="practice">练习模式</option>
              <option value="alchemy">炼药模式</option>
            </select>
          </label>
        </div>
      </header>
      <div className="divider" />
      <div className="layout">
        <section className="board-column">
          <ol className="rules">
            {rules.map((rule, index) => (
              <li key={rule}>
                <span>{index + 1}</span>
                {rule}
              </li>
            ))}
          </ol>
          <div className="board-wrap" ref={wrapRef}>
            {width > 0 && (
              <Board
                width={width}
                board={session.board}
                selection={session.busy ? null : session.selection}
                anim={session.anim}
                busy={session.busy}
                onPointerDown={session.pointerDown}
                onPointerMove={session.pointerMove}
                onPointerUp={session.pointerUp}
                onPointerCancel={session.pointerCancel}
              />
            )}
          </div>
          <p className={hintHot ? 'hint hint-hot' : 'hint'} aria-live="polite">{hint}</p>
        </section>
        {alchemyMode ? (
          <OrderPanel
            order={game.order}
            busy={session.busy}
            onRetry={game.retryAlchemy}
            onNext={game.replaceAlchemyOrder}
            onReplace={game.replaceAlchemyOrder}
          />
        ) : (
          <HistoryPanel
            history={game.history}
            hasHistory={hasHistory}
            onRequestClear={() => setAskClear(true)}
          />
        )}
      </div>
      <ConfirmDialog
        open={askClear && !alchemyMode}
        history={game.history}
        onCancel={() => setAskClear(false)}
        onConfirm={() => {
          game.clearHistory();
          setAskClear(false);
        }}
      />
    </main>
  );
}
