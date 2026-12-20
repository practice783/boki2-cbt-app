import {
  Landmark,
  Factory,
  Skull,
  Settings,
  ChevronRight,
  Trophy,
  Sparkles,
  Swords,
} from 'lucide-react';
import { WORLDS, getStagesByWorld } from '../utils/dataLoader.js';
import { getLevelInfo } from '../utils/game.js';

export default function HomeScreen({
  state,
  stages,
  nemesisCount,
  onSelectWorld,
  onOpenNemesis,
  onOpenSettings,
}) {
  const levelInfo = getLevelInfo(state.xp);
  const totalStages = stages.length;
  const clearedStages = stages.filter((s) => state.stageProgress[s.stageId]?.clearCount > 0).length;
  const clearRate = totalStages > 0 ? Math.round((clearedStages / totalStages) * 100) : 0;
  const accuracy =
    state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;

  return (
    <div className="min-h-[100dvh] flex flex-col px-4 safe-pt safe-pb max-w-[460px] mx-auto animate-fade-in">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-1 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Swords className="w-5 h-5 text-slate-950" strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="font-display text-lg font-black tracking-tight text-slate-50 leading-tight">
              簿記2級クエスト
            </h1>
            <p className="text-[11px] font-medium text-amber-300/90 tracking-wide">
              CBT本試験レベル攻略RPG
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-300 hover:border-slate-700 transition active:scale-95"
          aria-label="設定メニュー"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Player Status Card */}
      <section className="rounded-2xl bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-700/70 p-4 shadow-xl mb-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-full px-2.5 py-0.5 mb-1.5">
              <Sparkles className="w-3 h-3" />
              {levelInfo.title}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-black text-white tabular-nums leading-none">
                Lv.{levelInfo.level}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                累計 {state.xp.toLocaleString()} XP
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1 text-[11px] text-slate-400">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              総合クリア率
            </div>
            <div className="font-display text-2xl font-black text-emerald-400 tabular-nums leading-tight">
              {clearRate}%
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {clearedStages} / {totalStages} ステージ
            </div>
          </div>
        </div>

        {/* XP Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
            <span>EXP</span>
            <span>
              {levelInfo.currentXp} / {levelInfo.requiredXp}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>

        {state.totalAnswered > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 tabular-nums">
            <span>通算正答率: {accuracy}%</span>
            <span>最大コンボ: {state.maxCombo}</span>
          </div>
        )}
      </section>

      {/* World Selection */}
      <section className="space-y-3 mb-5">
        <h2 className="text-xs font-bold text-slate-400 tracking-wider uppercase px-1">
          攻略ワールドを選択
        </h2>

        {WORLDS.map((world) => {
          const worldStages = getStagesByWorld(stages, world.id);
          const worldCleared = worldStages.filter(
            (s) => state.stageProgress[s.stageId]?.clearCount > 0
          ).length;
          const Icon = world.id === 'shogyo' ? Landmark : Factory;

          return (
            <button
              key={world.id}
              type="button"
              onClick={() => onSelectWorld(world.id)}
              className={`w-full text-left rounded-2xl bg-gradient-to-br ${world.gradient} border ${world.border} p-4 shadow-lg transition active:scale-[0.985] group`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${world.badgeBg}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-400">{world.subtitle}</span>
                    <h3 className="font-display text-lg font-extrabold text-white leading-snug">
                      {world.name}
                    </h3>
                    <p className="text-xs text-slate-300/85 mt-1 leading-relaxed">
                      {world.description}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-slate-200 group-hover:translate-x-0.5 transition mt-3 shrink-0" />
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs tabular-nums">
                <span className="text-slate-400">
                  収録ステージ: <strong className="text-slate-200">{worldStages.length}</strong>
                </span>
                <span
                  className={
                    worldStages.length > 0 && worldCleared === worldStages.length
                      ? 'text-emerald-400 font-bold'
                      : 'text-slate-300'
                  }
                >
                  クリア {worldCleared} / {worldStages.length}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Nemesis Revenge Button */}
      <section className="mt-auto pt-1">
        <button
          type="button"
          onClick={onOpenNemesis}
          className="w-full relative flex items-center justify-between gap-3 px-4 py-4 rounded-2xl bg-gradient-to-r from-rose-950/90 via-slate-900 to-slate-900 border border-rose-500/40 hover:border-rose-400/70 shadow-lg transition active:scale-[0.985]"
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-11 h-11 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-300">
              <Skull className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-base font-extrabold text-rose-100">
                宿敵リスト（弱点リベンジ）
              </div>
              <div className="text-xs text-rose-200/75">
                {nemesisCount > 0
                  ? '誤答した強敵を連続討伐して弱点克服！'
                  : '現在、未討伐の宿敵はいません'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`min-w-7 h-7 px-2 rounded-full flex items-center justify-center text-xs font-black tabular-nums ${
                nemesisCount > 0
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/40'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {nemesisCount}
            </span>
            <ChevronRight className="w-5 h-5 text-rose-300/70" />
          </div>
        </button>
      </section>
    </div>
  );
}
