import { useRef, useState } from 'react';
import { Download, Upload, Trash2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { exportStateAsJson, parseImportedState } from '../utils/storage.js';

export default function SettingsModal({ state, onClose, onImportState, onResetState }) {
  const fileInputRef = useRef(null);
  const [feedback, setFeedback] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    try {
      const json = exportStateAsJson(state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `boki2-rpg-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'success', text: 'バックアップJSONをダウンロードしました。' });
    } catch {
      setFeedback({ type: 'error', text: 'エクスポートに失敗しました。' });
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedState(text);
      onImportState(imported);
      setFeedback({ type: 'success', text: 'バックアップデータを復元しました。' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'JSONファイルの読み込みに失敗しました。',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetState();
    setConfirmReset(false);
    setFeedback({ type: 'success', text: '全データを初期化しました。' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="設定メニュー"
    >
      <div
        className="w-full max-w-[460px] rounded-t-2xl sm:rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl animate-slide-up safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h2 className="font-display text-lg font-bold text-slate-100">設定・データ管理</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
            aria-label="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {feedback && (
            <div
              className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-sm border ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-left transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-lg bg-sky-500/15 text-sky-300">
                  <Download className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-slate-100">JSONエクスポート</div>
                  <div className="text-xs text-slate-400">戦績・レベル・宿敵リストを保存</div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-left transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-lg bg-amber-500/15 text-amber-300">
                  <Upload className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-slate-100">JSONインポート</div>
                  <div className="text-xs text-slate-400">保存したバックアップから復元</div>
                </div>
              </div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={handleReset}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition active:scale-[0.99] ${
                confirmReset
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}
            >
              <Trash2 className="w-4 h-4" />
              {confirmReset ? '本当に全データを初期化しますか？' : 'セーブデータを初期化'}
            </button>
            {confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="mt-2 w-full py-2 text-xs text-slate-400 hover:text-slate-200"
              >
                キャンセル
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
