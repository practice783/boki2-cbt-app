import { ArrowLeft, Skull, Swords, CheckCircle2 } from 'lucide-react';

export default function NemesisScreen({
  nemesisEntries,
  encounterIndex,
  onBack,
  onStartRevenge,
}) {
  const validItems = nemesisEntries
    .map((entry) => ({
      entry,
      encounter: encounterIndex[entry.id],
    }))
    .filter((item) => Boolean(item.encounter));

  return (
    <div className="min-h-[100dvh] flex flex-col px-4 safe-pt safe-pb max-w-[460px] mx-auto animate-fade-in">
      <header className="flex items-center gap-3 pb-4">
        <button
          type="button"
          onClick={onBack}
          className="p-2.5 -ml-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white active:scale-95 transition"
          aria-label="戻る"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <p className="text-[11px] font-bold text-rose-300">弱点リベンジ</p>
          <h1 className="font-display text-xl font-black text-white leading-tight">
            宿敵リスト（{validItems.length}体）
          </h1>
        </div>
      </header>

      {validItems.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="font-display text-lg font-extrabold text-white mb-1.5">
            未討伐の宿敵はいません！
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            バトルで誤答した問題が自動的にここに登録されます。弱点を討伐してSランクを目指しましょう。
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-bold text-slate-100 active:scale-95 transition"
          >
            ホームに戻る
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <button
              type="button"
              onClick={() => onStartRevenge(validItems.map((v) => v.encounter))}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 hover:brightness-105 text-white font-display text-base font-black shadow-lg shadow-rose-500/25 flex items-center justify-center gap-2 transition active:scale-[0.985]"
            >
              <Swords className="w-5 h-5" />
              宿敵 {validItems.length}体 に連続リベンジ！
            </button>
            <p className="text-[11px] text-slate-400 text-center mt-2">
              正解した問題は自動で宿敵リストから除外されます
            </p>
          </div>

          <div className="space-y-2.5 flex-1">
            {validItems.map(({ entry, encounter }) => (
              <div
                key={entry.id}
                className="rounded-2xl bg-slate-900 border border-rose-500/30 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
                    <Skull className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {encounter.examType || encounter.type}
                      </span>
                      <span className="text-[10px] font-bold text-rose-300 tabular-nums">
                        誤答 {entry.wrongCount}回
                      </span>
                    </div>
                    <h2 className="font-display text-sm font-extrabold text-white truncate">
                      {encounter.enemyName}
                    </h2>
                    <p className="text-[11px] text-slate-400 truncate">{encounter.stageTitle}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartRevenge([encounter])}
                  className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-bold text-rose-200 shrink-0 active:scale-95 transition"
                >
                  再戦
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
