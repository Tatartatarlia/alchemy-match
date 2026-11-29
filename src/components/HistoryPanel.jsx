import ItemGlyph from './ItemGlyph.jsx';
import { ITEM_NAMES, MODE_LABELS, TYPES } from '../game/logic.js';

function formatWhen(at) {
  const date = new Date(at);
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function HistoryPanel({ history, hasHistory, onRequestClear }) {
  const total = TYPES.reduce((sum, type) => sum + history.totals[type], 0);
  const operations = Number.isInteger(history.operations) ? history.operations : history.logs.length;

  return (
    <aside className="history">
      <div className="history-head">
        <h2>消除记录</h2>
        <span>累计 {total.toLocaleString('zh-CN')}</span>
      </div>
      <p className="operation-count">
        <span>消除操作总次数</span>
        <strong key={operations}>{operations.toLocaleString('zh-CN')}</strong>
      </p>

      <ul className="stats">
        {TYPES.map((type) => (
          <li key={type} className="stat">
            <span className="glyph-wrap">
              <ItemGlyph type={type} />
            </span>
            <span className="stat-name">{ITEM_NAMES[type]}</span>
            <span className="stat-count" key={history.totals[type]}>
              {history.totals[type].toLocaleString('zh-CN')}
            </span>
          </li>
        ))}
      </ul>

      <h3>最近消除</h3>
      {history.logs.length === 0 ? (
        <p className="log-empty">还没有消除记录</p>
      ) : (
        <ol className="log-list">
          {history.logs.map((entry) => (
            <li key={`${entry.id}-${entry.at}`} className={`log-item log-${entry.type}`}>
              <span>{formatWhen(entry.at)}</span>
              <span>
                {MODE_LABELS[entry.mode]} · {ITEM_NAMES[entry.type]} ×{entry.count}
              </span>
            </li>
          ))}
        </ol>
      )}

      <button
        type="button"
        className="clear-button"
        onClick={onRequestClear}
        disabled={!hasHistory}
        aria-haspopup="dialog"
      >
        清空记录
      </button>
      <p className="history-note">记录保存在这台设备的浏览器里。清空前会再确认一次。</p>
    </aside>
  );
}
