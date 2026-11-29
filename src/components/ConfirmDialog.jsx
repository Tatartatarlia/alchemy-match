import { useEffect, useRef } from 'react';
import { ITEM_NAMES, TYPES } from '../game/logic.js';

export default function ConfirmDialog({ open, history, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  const cancelAction = useRef(onCancel);
  cancelAction.current = onCancel;

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') cancelAction.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const operations = Number.isInteger(history.operations) ? history.operations : history.logs.length;
  const parts = TYPES
    .filter((type) => history.totals[type] > 0)
    .map((type) => `${ITEM_NAMES[type]} ${history.totals[type].toLocaleString('zh-CN')}`);
  const operationText = operations > 0
    ? `消除操作 ${operations.toLocaleString('zh-CN')} 次。`
    : '';
  const detail = parts.length
    ? `当前记录：${parts.join('、')}。`
    : '';

  return (
    <div className="modal-backdrop" onMouseDown={onCancel}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="clear-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="clear-title">清空记录</h2>
        <p>确定清空全部消除记录吗？{operationText}{detail}次数和数量都会清空，且无法恢复。</p>
        <div className="modal-actions">
          <button ref={cancelRef} type="button" className="ghost-button" onClick={onCancel}>
            取消
          </button>
          <button type="button" className="danger-button" onClick={onConfirm}>
            确定清空
          </button>
        </div>
      </div>
    </div>
  );
}
