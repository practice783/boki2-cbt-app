import { useEffect, useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import { loadMemo, saveMemo } from '../utils/storage.js';

export default function MemoDrawer({ onClose }) {
  const [text, setText] = useState(() => loadMemo());

  useEffect(() => {
    saveMemo(text);
  }, [text]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="計算用メモパッド"
    >
      <div
        className="w-full max-w-[460px] rounded-t-2xl bg-slate-900 border-t border-x border-slate-700 shadow-2xl animate-slide-up safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-sm text-slate-100">計算用メモパッド</span>
            <span className="text-[11px] text-slate-400">自動保存</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setText('')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition"
              aria-label="メモを消去"
            >
              <Trash2 className="w-3.5 h-3.5" />
              消去
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="メモを閉じる"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="例：&#10;単価 = (4,000×200 + 20,000) ÷ 200 = 4,100&#10;売上原価 = 120 × 4,100 = 492,000&#10;企業側加算: 85,000 + 90,000 = 175,000"
            className="w-full h-56 rounded-xl bg-slate-950 border border-slate-700 p-3 text-base text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-400/70 resize-none tabular-nums leading-relaxed"
          />
        </div>
      </div>
    </div>
  );
}
