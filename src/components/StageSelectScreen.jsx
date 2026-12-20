import { ArrowLeft, Swords, Skull, FolderPlus, ChevronRight } from 'lucide-react';
import { WORLDS, getStagesByWorld } from '../utils/dataLoader.js';

const RANK_STYLE = {
  S: 'bg-amber-400 text-slate-950 shadow-amber-400/30',
  A: 'bg-emerald-400 text-slate-950 shadow-emerald-400/20',
  B: 'bg-sky-400 text-slate-950',
  C: 'bg-slate-600 text-slate-100',
};

export default function StageSelectScreen({
  worldId,
  stages,
  stageProgress,
  onBack,
  onStartStage,
}) {
  const world = WORLDS.find((w) => w.id === worldId) || WORLDS[0];
  const worldStages = getStagesByWorld(stages, worldId);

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
          <p className="text-[11px] font-bold text-slate-400">{world.subtitle}</p>
          <h1 className="font-display text-xl font-black text-white leading-tight">{world.name}</h1>
        </div>
      </header>

      <div className="space-y-3.5 flex-1">
        {worldStages.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/80 border border-dashed border-slate-700 p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <FolderPlus className="w-6 h-6" />
            </div>
            <h2 className="font-display text-base font-bold text-slate-200 mb-1.5">
              ステージ準備中
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                src/data/{worldId}/
              </code>{' '}
              にJSONファイルを追加するだけで、コード変更なしに自動でステージが追加されます。
            </p>
          </div>
        ) : (
          worldStages.map((stage) => {
            const progress = stageProgress[stage.stageId];
            const bestRank = progress?.bestRank || null;

            return (
              <button
                key={stage.stageId}
                type="button"
                onClick={() => onStartStage(stage)}
                className={`w-full text-left rounded-2xl bg-slate-900/95 border ${world.border} p-4 shadow-lg transition active:scale-[0.985] group`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-black tracking-wider px-2 py-0.5 rounded-full border ${world.badgeBg}`}
                      >
                        STAGE {String(stage.order).padStart(2, '0')}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        全{stage.encounters.length}戦
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-extrabold text-white leading-snug">
                      {stage.title}
                    </h2>
                  </div>

                  <div className="shrink-0 flex flex-col items-end">
                    {bestRank ? (
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-display text-lg font-black shadow-md ${
                          RANK_STYLE[bestRank] || RANK_STYLE.C
                        }`}
                      >
                        {bestRank}
                      </div>
                    ) : (
                      <span className="text-[11px] font-bold text-slate-400 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-lg">
                        未クリア
                      </span>
                    )}
                  </div>
                </div>

                {/* Topics */}
                <ul className="mt-3 space-y-1">
                  {(stage.topics || []).map((topic, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-slate-300/90 flex items-start gap-2 leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80 mt-1.5 shrink-0" />
                      <span>{topic}</span>
                    </li>
                  ))}
                </ul>

                {/* Boss footer */}
                <div className="mt-3.5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-rose-300 min-w-0">
                    <Skull className="w-4 h-4 shrink-0" />
                    <span className="truncate font-semibold">{stage.boss?.name}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-300 shrink-0">
                    <Swords className="w-3.5 h-3.5" />
                    <span>挑戦</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
