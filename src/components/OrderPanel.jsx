import ItemGlyph from './ItemGlyph.jsx';
import { ITEM_NAMES, TYPES } from '../game/logic.js';

export default function OrderPanel({ order, busy, onRetry, onNext, onReplace }) {
  const stepsTight = order.status === 'playing' && order.stepsLeft <= 3;

  return (
    <aside className="history">
      <div className="history-head">
        <h2>当前订单</h2>
        <span className={stepsTight ? 'steps-tight' : undefined}>
          剩余 {order.stepsLeft} 步
        </span>
      </div>
      <p className="order-note">这一单共 {order.stepLimit} 步。每消除一次消耗 1 步，多消几个就能省步数。</p>

      <ul className="stats">
        {TYPES.map((type) => {
          const need = order.targets[type];
          const have = Math.min(order.collected[type], need);
          const done = order.collected[type] >= need;
          return (
            <li key={type} className="stat order-stat">
              <span className="glyph-wrap">
                <ItemGlyph type={type} />
              </span>
              <span className="order-progress">
                <span className="stat-name">{ITEM_NAMES[type]}</span>
                <span className="meter" aria-hidden="true">
                  <span className={done ? 'meter-fill done' : 'meter-fill'} style={{ width: `${(have / need) * 100}%` }} />
                </span>
              </span>
              <span className={done ? 'stat-count done-count' : 'stat-count'} key={`${type}-${have}`}>
                {have}/{need}
              </span>
            </li>
          );
        })}
      </ul>

      {order.status === 'success' && <p className="order-result success">炼成了，这一单已经收齐。</p>}
      {order.status === 'failed' && <p className="order-result failed">步数用尽，这一单还没完成。</p>}

      {order.status === 'success' && (
        <button type="button" className="clear-button" onClick={onNext} disabled={busy}>
          下一单
        </button>
      )}
      {order.status === 'failed' && (
        <div className="order-actions">
          <button type="button" className="clear-button" onClick={onRetry} disabled={busy}>
            再试一次
          </button>
          <button type="button" className="clear-button ghost-order" onClick={onReplace} disabled={busy}>
            换一单
          </button>
        </div>
      )}
    </aside>
  );
}
