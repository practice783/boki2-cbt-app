import { Trophy, Sparkles, Heart, Flame, RotateCcw, Home, ArrowUpCircle } from 'lucide-react';
import { MAX_PLAYER_HP, getLevelInfo } from '../utils/game.js';

const RANK_THEME = {
  S: {
    ring: 'from-amber-300 via-yellow-400 to-orange-500',
    text: 'text-amber-300',
    label: 'PERFECT LEGEND',
  },
  A: {
    ring: 'from-emerald-300 to-teal-500',
    text: 'text-emerald-300',
    label: 'EXCELLENT CLEAR',
  },
  B: {
    ring: 'from-sky-300 to-blue-500',
    text: 'text-sky-300',
    label: 'STAGE CLEAR',
  },
  C: {
    ring: 'from-slate-400 to-slate-600',
    text: 'text-slate-300',
    label: 'CHALLENGE DONE',
  },
};

export default function ResultScreen({ result, onRetry, onHome }) {
  const {
    stageTitle,
    isRevenge,
    total,
    correctCount,
    remainingHp,
    maxCombo,
    accuracyPct,
    rank,
    xpGained,
    prevXp,
    newXp,
  } = result;

  const beforeLv = getLevelInfo(prevXp);
  const afterLv = getLevelInfo(newXp);
  const leveledUp = afterLv.level > beforeLv.level;
  const theme = RANK_THEME[rank] || RANK_THEME.C;

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center px-4 safe-pt safe-pb max-w-[460px] mx-auto animate-fade-in">
      <div className="rounded-3xl bg-slate-900/95 border border-slate-700/80 p-6 shadow-2xl space-y-5">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300 bg-slate-800 border border-slate-700 rounded-full px-3 py-1 mb-2">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            {isRevenge ? '宿敵リベンジ完了' : stageTitle}
          </div>
          <h1 className="font-display text-2xl font-black text-white">バトルリザルト</h1>
        </div>

        {/* Rank Emblem */}
        <div className="flex flex-col items-center py-2">
          <div
            className={`w-28 h-28 rounded-3xl bg-gradient-to-br ${theme.ring} p-[3px] shadow-xl animate-pop-in`}
          >
            <div className="w-full h-full rounded-[21px] bg-slate-950 flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold tracking-widest text-slate-400">RANK</span>
              <span className={`font-display text-6xl font-black leading-none ${theme.text}`}>
                {rank}
              </span>
            </div>
          </div>
          <div className={`mt-2.5 text-xs font-black tracking-widest ${theme.text}`}>
            {theme.label}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400 mb-1">正答率</div>
            <div className="font-display text-xl font-black text-white tabular-nums">
              {accuracyPct}%
            </div>
            <div className="text-[10px] text-slate-500 tabular-nums">
              {correctCount}/{total}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400 mb-1 flex items-center justify-center gap-1">
              <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
              残HP
            </div>
            <div className="font-display text-xl font-black text-rose-300 tabular-nums">
              {remainingHp}
            </div>
            <div className="text-[10px] text-slate-500 tabular-nums">/ {MAX_PLAYER_HP}</div>
          </div>
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3">
            <div className="text-[11px] text-slate-400 mb-1 flex items-center justify-center gap-1">
              <Flame className="w-3 h-3 text-amber-400 fill-amber-400" />
              最大コンボ
            </div>
            <div className="font-display text-xl font-black text-amber-300 tabular-nums">
              {maxCombo}
            </div>
            <div className="text-[10px] text-slate-500">連続正解</div>
          </div>
        </div>

        {/* XP & Level Up */}
        <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
              <Sparkles className="w-4 h-4" />
              獲得経験値
            </span>
            <span className="font-display text-xl font-black text-amber-300 tabular-nums">
              +{xpGained} XP
            </span>
          </div>

          {leveledUp && (
            <div className="rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-400/50 px-3 py-2 flex items-center gap-2 text-amber-200 animate-pop-in">
              <ArrowUpCircle className="w-5 h-5 text-amber-300 shrink-0" />
              <div className="text-xs font-bold">
                LEVEL UP! Lv.{beforeLv.level} →{' '}
                <span className="text-sm font-black text-white">Lv.{afterLv.level}</span>（称号：
                {afterLv.title}）
              </div>
            </div>
          )}

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
              <span>Lv.{afterLv.level} {afterLv.title}</span>
              <span>
                {afterLv.currentXp} / {afterLv.requiredXp}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-700"
                style={{ width: `${afterLv.progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-bold text-slate-100 flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            もう一度
          </button>
          <button
            type="button"
            onClick={onHome}
            className="py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-black flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <Home className="w-4 h-4" />
            ホームへ
          </button>
        </div>
      </div>
    </div>
  );
}
