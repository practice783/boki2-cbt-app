import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  Flame,
  Calculator,
  NotebookPen,
  Plus,
  Trash2,
  Swords,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Skull,
  Shield,
} from 'lucide-react';
import {
  MAX_PLAYER_HP,
  shuffleArray,
  formatNumberWithCommas,
  parseNumericInput,
  checkJournalAnswer,
  checkTableAnswer,
} from '../utils/game.js';
import CalculatorDrawer from './CalculatorDrawer.jsx';
import MemoDrawer from './MemoDrawer.jsx';

const PLACEHOLDER_REGEX = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

const RANK_BADGE = {
  normal: { label: 'NORMAL', cls: 'bg-slate-800 text-slate-300 border-slate-700' },
  midboss: { label: 'MID BOSS', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  boss: { label: 'STAGE BOSS', cls: 'bg-rose-500/20 text-rose-200 border-rose-500/50' },
};

function createEmptyRow() {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    account: '',
    amount: '',
  };
}

export default function BattleScreen({
  title,
  encounters,
  navigation = null,
  isRevenge = false,
  onExit,
  onRecordAnswer,
  onFinish,
}) {
  const navConfig = {
    allowSkip: navigation?.allowSkip ?? true,
    allowJump: navigation?.allowJump ?? true,
    showNextOnWrong: navigation?.showNextOnWrong ?? true,
    saveDraftOnSkip: navigation?.saveDraftOnSkip ?? true,
  };

  const [index, setIndex] = useState(0);
  const [hp, setHp] = useState(MAX_PLAYER_HP);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [enemyHpPct, setEnemyHpPct] = useState(100);

  // Per-encounter saved state map so drafts & answers persist across jump/skip
  const [savedResponses, setSavedResponses] = useState({});
  const shuffledCacheRef = useRef({});

  // Answer state
  const [debitRows, setDebitRows] = useState([createEmptyRow()]);
  const [creditRows, setCreditRows] = useState([createEmptyRow()]);
  const [tableValues, setTableValues] = useState({});
  const [selectedChoice, setSelectedChoice] = useState('');
  const [draftValues, setDraftValues] = useState({});
  const [draftChecked, setDraftChecked] = useState(false);

  // Result & feedback state for current question
  const [gradedResult, setGradedResult] = useState(null);
  const [shakeEnemy, setShakeEnemy] = useState(false);
  const [shakePlayer, setShakePlayer] = useState(false);
  const [floatingText, setFloatingText] = useState(null);

  // Drawers
  const [showCalc, setShowCalc] = useState(false);
  const [showMemo, setShowMemo] = useState(false);

  const feedbackRef = useRef(null);
  const current = encounters[index];
  const total = encounters.length;

  // Shuffle accountOptions / choices once per encounter within this battle session
  const shuffledOptions = useMemo(() => {
    if (current?.type === 'journal' && Array.isArray(current.accountOptions)) {
      if (!shuffledCacheRef.current[`j_${current.id}`]) {
        shuffledCacheRef.current[`j_${current.id}`] = shuffleArray(current.accountOptions);
      }
      return shuffledCacheRef.current[`j_${current.id}`];
    }
    return [];
  }, [current?.id]);

  const shuffledChoices = useMemo(() => {
    if (current?.type === 'choice' && Array.isArray(current.choices)) {
      if (!shuffledCacheRef.current[`c_${current.id}`]) {
        shuffledCacheRef.current[`c_${current.id}`] = shuffleArray(current.choices);
      }
      return shuffledCacheRef.current[`c_${current.id}`];
    }
    return [];
  }, [current?.id]);

  const snapshotCurrent = (overrideGradedResult = gradedResult, overrideEnemyHpPct = enemyHpPct) => {
    if (!current) return;
    setSavedResponses((prev) => ({
      ...prev,
      [current.id]: {
        debitRows,
        creditRows,
        tableValues,
        selectedChoice,
        draftValues,
        draftChecked,
        gradedResult: overrideGradedResult,
        enemyHpPct: overrideEnemyHpPct,
      },
    }));
  };

  const loadEncounterState = (targetIndex) => {
    const target = encounters[targetIndex];
    if (!target) return;
    const saved = navConfig.saveDraftOnSkip ? savedResponses[target.id] : null;
    if (saved) {
      setDebitRows(saved.debitRows?.length ? saved.debitRows : [createEmptyRow()]);
      setCreditRows(saved.creditRows?.length ? saved.creditRows : [createEmptyRow()]);
      setTableValues(saved.tableValues || {});
      setSelectedChoice(saved.selectedChoice || '');
      setDraftValues(saved.draftValues || {});
      setDraftChecked(Boolean(saved.draftChecked));
      setGradedResult(saved.gradedResult || null);
      setEnemyHpPct(saved.gradedResult?.isCorrect ? 0 : 100);
    } else {
      setDebitRows([createEmptyRow()]);
      setCreditRows([createEmptyRow()]);
      setTableValues({});
      setSelectedChoice('');
      setDraftValues({});
      setDraftChecked(false);
      setGradedResult(null);
      setEnemyHpPct(100);
    }
    setFloatingText(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJump = (targetIndex) => {
    if (targetIndex === index || targetIndex < 0 || targetIndex >= total) return;
    if (navConfig.saveDraftOnSkip) {
      snapshotCurrent();
    }
    setIndex(targetIndex);
    loadEncounterState(targetIndex);
  };

  const handleSkip = () => {
    if (!navConfig.allowSkip) return;
    if (navConfig.saveDraftOnSkip) {
      snapshotCurrent();
    }
    // Jump to next unanswered question if any, otherwise wrap or go to next
    for (let offset = 1; offset <= total; offset += 1) {
      const candidate = (index + offset) % total;
      const candId = encounters[candidate].id;
      if (candidate !== index && !savedResponses[candId]?.gradedResult) {
        setIndex(candidate);
        loadEncounterState(candidate);
        return;
      }
    }
    const nextIdx = (index + 1) % total;
    setIndex(nextIdx);
    loadEncounterState(nextIdx);
  };

  // Live debit/credit balance sums for journal input aid
  const debitSum = useMemo(
    () => debitRows.reduce((sum, r) => sum + (parseNumericInput(r.amount) || 0), 0),
    [debitRows]
  );
  const creditSum = useMemo(
    () => creditRows.reduce((sum, r) => sum + (parseNumericInput(r.amount) || 0), 0),
    [creditRows]
  );

  const updateRow = (side, rowId, field, value) => {
    const setter = side === 'debit' ? setDebitRows : setCreditRows;
    const formatted = field === 'amount' ? formatNumberWithCommas(value) : value;
    setter((prev) => prev.map((r) => (r.id === rowId ? { ...r, [field]: formatted } : r)));
  };

  const addRow = (side) => {
    const setter = side === 'debit' ? setDebitRows : setCreditRows;
    setter((prev) => (prev.length >= 6 ? prev : [...prev, createEmptyRow()]));
  };

  const removeRow = (side, rowId) => {
    const setter = side === 'debit' ? setDebitRows : setCreditRows;
    setter((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.id !== rowId)));
  };

  const handleSubmit = () => {
    if (!current || gradedResult) return;

    let result;
    if (current.type === 'journal') {
      result = checkJournalAnswer(debitRows, creditRows, current.answer);
    } else if (current.type === 'table') {
      result = checkTableAnswer(tableValues, current.answers);
    } else if (current.type === 'choice') {
      result = { isCorrect: selectedChoice !== '' && selectedChoice === current.answer };
    } else {
      result = { isCorrect: false };
    }

    const isCorrect = result.isCorrect;
    setGradedResult(result);
    const nextEnemyHp = isCorrect ? 0 : 100;

    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setCorrectCount((c) => c + 1);
      setEnemyHpPct(0);
      setShakeEnemy(true);
      const customDmg = current.reward?.damage;
      const dmg = typeof customDmg === 'number' ? customDmg : 100 + nextCombo * 25;
      const label = current.reward?.critLabel || (nextCombo >= 2 ? 'CRITICAL!' : 'HIT!');
      setFloatingText({
        text: `${label} -${dmg.toLocaleString()}`,
        tone: 'good',
        confetti: true,
      });
      setTimeout(() => setShakeEnemy(false), 450);
    } else {
      setCombo(0);
      setHp((prev) => Math.max(0, prev - 1));
      setShakePlayer(true);
      setFloatingText({ text: 'MISS! HP -1', tone: 'bad' });
      setTimeout(() => setShakePlayer(false), 450);
    }

    snapshotCurrent(result, nextEnemyHp);
    onRecordAnswer(current, isCorrect);

    setTimeout(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 120);
  };

  const answeredCount = useMemo(
    () => encounters.filter((enc) => Boolean(savedResponses[enc.id]?.gradedResult)).length,
    [encounters, savedResponses]
  );

  const allAnswered = answeredCount >= total;

  const handleNext = () => {
    if (allAnswered) {
      onFinish({
        total,
        correctCount,
        remainingHp: hp,
        maxCombo,
      });
      return;
    }

    // Find next unanswered question after current index
    for (let offset = 1; offset <= total; offset += 1) {
      const candidate = (index + offset) % total;
      const candId = encounters[candidate].id;
      if (!savedResponses[candId]?.gradedResult) {
        handleJump(candidate);
        return;
      }
    }

    onFinish({
      total,
      correctCount,
      remainingHp: hp,
      maxCombo,
    });
  };

  const toggleTableSign = (key) => {
    setTableValues((prev) => {
      const cur = String(prev[key] ?? '');
      const next = cur.startsWith('-') ? cur.slice(1) : cur === '' ? '-' : `-${cur}`;
      return { ...prev, [key]: next };
    });
  };

  const renderTableCell = (cell, rIdx, cIdx) => {
    if (typeof cell !== 'string') return cell;
    PLACEHOLDER_REGEX.lastIndex = 0;
    const match = /^\{\{\s*([A-Za-z0-9_]+)\s*\}\}$/.exec(cell.trim());
    if (match) {
      const key = match[1];
      const val = tableValues[key] ?? '';
      const detail = gradedResult?.details?.[key];
      return (
        <div key={`${rIdx}-${cIdx}`} className="min-w-[164px]">
          <div className="flex items-center gap-1">
            {!gradedResult && (
              <button
                type="button"
                onClick={() => toggleTableSign(key)}
                aria-label={`${key}の符号を切り替え`}
                title="プラス／マイナス切替"
                className={`px-2 py-2 rounded-lg text-xs font-black border shrink-0 transition active:scale-95 ${
                  String(val).startsWith('-')
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                ±
              </button>
            )}
            <input
              type="text"
              inputMode="numeric"
              disabled={Boolean(gradedResult)}
              value={val}
              onChange={(e) =>
                setTableValues((prev) => ({
                  ...prev,
                  [key]: formatNumberWithCommas(e.target.value),
                }))
              }
              placeholder={`${key}を入力`}
              aria-label={`空欄 ${key}`}
              className={`flex-1 min-w-0 w-full rounded-lg px-2.5 py-2 text-right text-base tabular-nums font-semibold border focus:outline-none transition ${
                detail
                  ? detail.ok
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                    : 'bg-rose-950/60 border-rose-500 text-rose-200'
                  : 'bg-slate-950 border-slate-600 text-slate-100 focus:border-amber-400'
              }`}
            />
          </div>
          {detail && !detail.ok && (
            <div className="text-[11px] font-bold text-emerald-300 text-right mt-1 tabular-nums">
              正解: {detail.expected.toLocaleString()}
            </div>
          )}
        </div>
      );
    }
    return cell;
  };

  if (!current) return null;

  const rankBadge = RANK_BADGE[current.rank] || RANK_BADGE.normal;
  const EnemyIcon = current.rank === 'boss' ? Skull : current.rank === 'midboss' ? Shield : Swords;

  return (
    <div
      className={`min-h-[100dvh] flex flex-col max-w-[460px] mx-auto pb-24 ${
        shakePlayer ? 'animate-shake' : ''
      }`}
    >
      {/* Sticky Battle Header */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/90 px-4 safe-pt pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            className="p-2 -ml-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white active:scale-95 transition"
            aria-label="撤退する"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Hearts (HP) */}
          <div className="flex items-center gap-1" aria-label={`残りHP ${hp} / ${MAX_PLAYER_HP}`}>
            {Array.from({ length: MAX_PLAYER_HP }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 transition-all duration-300 ${
                  i < hp ? 'fill-rose-500 text-rose-500 scale-100' : 'text-slate-700 scale-90'
                }`}
              />
            ))}
          </div>

          {/* Combo & Question progress */}
          <div className="flex items-center gap-2">
            {combo > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-amber-300 bg-amber-500/15 border border-amber-500/30 rounded-full px-2 py-0.5 tabular-nums animate-pop-in">
                <Flame className="w-3 h-3 fill-amber-400 text-amber-400" />
                {combo}
              </span>
            )}
            <span className="text-xs font-bold text-slate-300 tabular-nums bg-slate-900 border border-slate-800 rounded-lg px-2 py-1">
              {index + 1} / {total}
            </span>
          </div>
        </div>
        {isRevenge && (
          <div className="mt-1.5 text-center text-[11px] font-bold text-rose-300 tracking-wide">
            宿敵リベンジモード — {title}
          </div>
        )}
        {navConfig.allowJump && total > 1 && (
          <div className="mt-2 flex items-center gap-1.5 overflow-x-auto scroll-thin pb-0.5">
            {encounters.map((enc, idx) => {
              const saved = savedResponses[enc.id];
              const isCurrent = idx === index;
              const isGraded = Boolean(saved?.gradedResult);
              const isCorrect = saved?.gradedResult?.isCorrect;
              const hasDraftInput =
                !isGraded &&
                saved &&
                (Object.values(saved.tableValues || {}).some((v) => v !== '') ||
                  Object.values(saved.draftValues || {}).some((v) => v !== '') ||
                  (saved.debitRows || []).some((r) => r.account || r.amount) ||
                  (saved.creditRows || []).some((r) => r.account || r.amount) ||
                  Boolean(saved.selectedChoice));

              return (
                <button
                  key={enc.id}
                  type="button"
                  onClick={() => handleJump(idx)}
                  aria-label={`問題 ${idx + 1} へ移動`}
                  className={`min-w-8 h-7 px-2 rounded-lg text-xs font-black tabular-nums border shrink-0 transition active:scale-95 ${
                    isCurrent
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-sm'
                      : isGraded
                        ? isCorrect
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : hasDraftInput
                          ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="px-4 pt-3 space-y-4 flex-1">
        {/* Enemy Area */}
        <section
          className={`relative rounded-2xl border p-3.5 shadow-lg overflow-hidden ${
            current.rank === 'boss'
              ? 'bg-gradient-to-br from-rose-950/70 via-slate-900 to-slate-950 border-rose-500/40'
              : current.rank === 'midboss'
                ? 'bg-gradient-to-br from-amber-950/50 via-slate-900 to-slate-950 border-amber-500/35'
                : 'bg-slate-900/95 border-slate-700/70'
          } ${shakeEnemy ? 'animate-shake' : ''}`}
        >
          {floatingText && (
            <>
              {floatingText.confetti && (
                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
                  {[
                    { dx: '-90px', dy: '60px', rot: '-260deg', c: '#fbbf24', l: '45%' },
                    { dx: '-60px', dy: '-35px', rot: '310deg', c: '#34d399', l: '50%' },
                    { dx: '-30px', dy: '75px', rot: '-420deg', c: '#38bdf8', l: '48%' },
                    { dx: '0px', dy: '-45px', rot: '200deg', c: '#f472b6', l: '50%' },
                    { dx: '35px', dy: '70px', rot: '380deg', c: '#fbbf24', l: '52%' },
                    { dx: '68px', dy: '-30px', rot: '-300deg', c: '#34d399', l: '50%' },
                    { dx: '95px', dy: '55px', rot: '450deg', c: '#38bdf8', l: '55%' },
                    { dx: '-110px', dy: '15px', rot: '180deg', c: '#f97316', l: '46%' },
                    { dx: '112px', dy: '10px', rot: '-220deg', c: '#fde047', l: '54%' },
                    { dx: '-20px', dy: '-55px', rot: '500deg', c: '#a7f3d0', l: '49%' },
                  ].map((p, i) => (
                    <span
                      key={i}
                      className="confetti-piece"
                      style={{
                        left: p.l,
                        top: '42%',
                        backgroundColor: p.c,
                        '--dx': p.dx,
                        '--dy': p.dy,
                        '--rot': p.rot,
                      }}
                    />
                  ))}
                </div>
              )}
              <div
                className={`pointer-events-none absolute left-1/2 top-1/2 z-20 font-display text-xl font-black whitespace-nowrap animate-float-up ${
                  floatingText.tone === 'good'
                    ? 'text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.6)]'
                    : 'text-rose-400 drop-shadow-[0_2px_8px_rgba(244,63,94,0.6)]'
                }`}
              >
                {floatingText.text}
              </div>
            </>
          )}

          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                current.rank === 'boss'
                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                  : current.rank === 'midboss'
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-sky-300'
              }`}
            >
              <EnemyIcon className="w-6 h-6" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span
                  className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${rankBadge.cls}`}
                >
                  {rankBadge.label}
                </span>
                {current.examType && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    {current.examType}
                  </span>
                )}
              </div>
              <h2 className="font-display text-base font-extrabold text-white truncate">
                {current.enemyName}
              </h2>
            </div>
          </div>

          {/* Enemy HP Gauge */}
          <div className="mt-3">
            <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1 tabular-nums">
              <span>ENEMY HP</span>
              <span>{enemyHpPct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-950/90 border border-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  enemyHpPct === 0
                    ? 'bg-slate-600'
                    : current.rank === 'boss'
                      ? 'bg-gradient-to-r from-rose-600 to-orange-400'
                      : 'bg-gradient-to-r from-emerald-500 to-lime-400'
                }`}
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
          </div>
        </section>

        {/* Question Text */}
        <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 shadow-md">
          <div className="text-[11px] font-bold text-amber-300/90 mb-2 tracking-wide">
            {current.type === 'journal'
              ? '仕訳コマンド'
              : current.type === 'table'
                ? '表・穴埋めコマンド'
                : '4択コマンド'}
          </div>
          <p className="text-[14px] leading-relaxed text-slate-100 whitespace-pre-line">
            {current.question}
          </p>
        </section>

        {/* Draft Worksheet (Optional CBT Scratchpad Aid) */}
        {current.draft && Array.isArray(current.draft.rows) && current.draft.rows.length > 0 && (
          <section className="rounded-2xl bg-slate-900/95 border border-sky-500/35 p-3.5 shadow-md space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-black tracking-wider text-sky-300 uppercase">
                  下書きワークシート（任意）
                </div>
                {current.draft.formatName && (
                  <h3 className="font-display text-sm font-extrabold text-slate-100 mt-0.5">
                    {current.draft.formatName}
                  </h3>
                )}
              </div>
              {!gradedResult && (
                <button
                  type="button"
                  onClick={() => setDraftChecked((v) => !v)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 shrink-0 transition active:scale-95"
                >
                  {draftChecked ? 'ヒントを隠す' : '下書きを確認'}
                </button>
              )}
            </div>

            {Array.isArray(current.draft.accountHints) && current.draft.accountHints.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 mr-0.5">勘定ヒント:</span>
                {current.draft.accountHints.map((hint) => (
                  <span
                    key={hint}
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 border border-slate-700"
                  >
                    {hint}
                  </span>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {current.draft.rows.map((dRow) => {
                const rawVal = draftValues[dRow.key] ?? '';
                const parsedVal = parseNumericInput(rawVal);
                const showCheck = draftChecked || Boolean(gradedResult);
                const isOk = parsedVal !== null && parsedVal === dRow.answer;
                const hasInput = rawVal !== '';

                return (
                  <div
                    key={dRow.key}
                    className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5 space-y-1.5"
                  >
                    <div className="text-xs font-semibold text-slate-200 leading-snug">
                      {dRow.label}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={Boolean(gradedResult)}
                        value={rawVal}
                        onChange={(e) =>
                          setDraftValues((prev) => ({
                            ...prev,
                            [dRow.key]: formatNumberWithCommas(e.target.value),
                          }))
                        }
                        placeholder="数値を入力"
                        aria-label={dRow.label}
                        className={`w-full rounded-lg pl-3 pr-12 py-2 text-right text-base font-semibold tabular-nums border focus:outline-none transition ${
                          showCheck && (hasInput || gradedResult)
                            ? isOk
                              ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                              : 'bg-rose-950/60 border-rose-500 text-rose-200'
                            : 'bg-slate-900 border-slate-700 text-slate-100 focus:border-sky-400'
                        }`}
                      />
                      {dRow.unit && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                          {dRow.unit}
                        </span>
                      )}
                    </div>
                    {showCheck && (
                      <div className="flex flex-col gap-0.5 pt-0.5 text-[11px]">
                        <div
                          className={`font-bold tabular-nums ${
                            isOk ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {isOk ? '✓ OK: ' : '正解: '}
                          {dRow.answer.toLocaleString()}
                          {dRow.unit || ''}
                        </div>
                        {dRow.linkNote && (
                          <div className="text-slate-400 leading-snug">{dRow.linkNote}</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Answer Input UI */}
        {current.type === 'journal' && (
          <section className="space-y-3">
            {(['debit', 'credit']).map((side) => {
              const rows = side === 'debit' ? debitRows : creditRows;
              const sum = side === 'debit' ? debitSum : creditSum;
              const isDebit = side === 'debit';
              return (
                <div
                  key={side}
                  className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-black px-2 py-0.5 rounded-md ${
                        isDebit
                          ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                          : 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                      }`}
                    >
                      {isDebit ? '借方（左）' : '貸方（右）'}
                    </span>
                    <span className="text-xs font-bold text-slate-400 tabular-nums">
                      合計: <strong className="text-slate-100">{sum.toLocaleString()}</strong> 円
                    </span>
                  </div>

                  <div className="space-y-2">
                    {rows.map((row) => (
                      <div key={row.id} className="space-y-1.5 bg-slate-950/70 rounded-xl p-2 border border-slate-800">
                        <div className="flex items-center gap-1.5">
                          <select
                            disabled={Boolean(gradedResult)}
                            value={row.account}
                            onChange={(e) => updateRow(side, row.id, 'account', e.target.value)}
                            aria-label={`${isDebit ? '借方' : '貸方'}の勘定科目`}
                            className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-2.5 text-base text-slate-100 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                          >
                            <option value="">勘定科目を選択...</option>
                            {shuffledOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {rows.length > 1 && !gradedResult && (
                            <button
                              type="button"
                              onClick={() => removeRow(side, row.id)}
                              className="p-2.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0"
                              aria-label="行を削除"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="numeric"
                            disabled={Boolean(gradedResult)}
                            value={row.amount}
                            onChange={(e) => updateRow(side, row.id, 'amount', e.target.value)}
                            placeholder="金額を入力（例: 100,000）"
                            aria-label={`${isDebit ? '借方' : '貸方'}の金額`}
                            className="w-full rounded-lg bg-slate-900 border border-slate-700 pl-3 pr-9 py-2.5 text-right text-base font-semibold text-slate-100 tabular-nums placeholder:text-slate-600 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                            円
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {!gradedResult && (
                    <button
                      type="button"
                      onClick={() => addRow(side)}
                      className="w-full py-2 rounded-xl border border-dashed border-slate-700 hover:border-slate-500 text-xs font-bold text-slate-300 flex items-center justify-center gap-1 transition active:scale-[0.99]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {isDebit ? '借方に行を追加' : '貸方に行を追加'}
                    </button>
                  )}
                </div>
              );
            })}

            {/* Balance indicator */}
            <div
              className={`rounded-xl px-3.5 py-2 text-xs font-bold flex items-center justify-between border tabular-nums ${
                debitSum > 0 && debitSum === creditSum
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              <span>貸借バランスチェック</span>
              <span>
                {debitSum > 0 && debitSum === creditSum
                  ? `一致（${debitSum.toLocaleString()}円）`
                  : `差額 ${Math.abs(debitSum - creditSum).toLocaleString()}円`}
              </span>
            </div>
          </section>
        )}

        {current.type === 'table' && current.tableData && (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3 shadow-md">
            <div className="overflow-x-auto scroll-thin -mx-1 px-1">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {current.tableData.headers.map((header, i) => (
                      <th
                        key={i}
                        className="text-left text-xs font-bold text-amber-300 bg-slate-950/90 border border-slate-800 px-3 py-2.5 whitespace-nowrap"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {current.tableData.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="border border-slate-800 bg-slate-900/60 px-2.5 py-2.5 text-slate-200 align-middle"
                        >
                          {renderTableCell(cell, rIdx, cIdx)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {current.type === 'choice' && (
          <section className="space-y-2.5">
            {shuffledChoices.map((choice, idx) => {
              const isSelected = selectedChoice === choice;
              const isCorrectChoice = gradedResult && choice === current.answer;
              const isWrongSelected = gradedResult && isSelected && choice !== current.answer;

              return (
                <button
                  key={`${choice}-${idx}`}
                  type="button"
                  disabled={Boolean(gradedResult)}
                  onClick={() => setSelectedChoice(choice)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition active:scale-[0.99] ${
                    isCorrectChoice
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                      : isWrongSelected
                        ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                        : isSelected
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </section>
        )}

        {/* Action Button or Feedback */}
        {!gradedResult ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:brightness-105 text-slate-950 font-display text-lg font-black shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition active:scale-[0.985]"
            >
              <Swords className="w-5 h-5" strokeWidth={2.5} />
              攻撃する（解答）
            </button>
            {navConfig.allowSkip && total > 1 && (
              <button
                type="button"
                onClick={handleSkip}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center gap-1.5 transition active:scale-[0.985]"
              >
                <span>スキップして次の未解答問題へ（入力は保存）</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <section ref={feedbackRef} className="space-y-3 animate-fade-in">
            {/* Verdict banner */}
            <div
              className={`rounded-2xl p-4 border ${
                gradedResult.isCorrect
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100'
                  : 'bg-rose-500/15 border-rose-400/50 text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2.5 font-display text-lg font-black">
                {gradedResult.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                    <span>正解！ 敵を撃破した！</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-6 h-6 text-rose-400 shrink-0" />
                    <span>不正解… 宿敵リストに登録</span>
                  </>
                )}
              </div>
              {gradedResult.isCorrect && current.reward && (
                <div className="mt-2.5 pt-2.5 border-t border-emerald-500/25 space-y-1.5">
                  {current.reward.praise && (
                    <p className="text-xs font-bold text-amber-200 leading-snug">
                      {current.reward.praise}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-black tabular-nums">
                    {typeof current.reward.xp === 'number' && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200">
                        +{current.reward.xp.toLocaleString()} XP
                      </span>
                    )}
                    {typeof current.reward.gold === 'number' && (
                      <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 border border-yellow-400/40 text-yellow-200">
                        +{current.reward.gold.toLocaleString()} G
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Correct Answer Box */}
            <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-2.5">
              <div className="text-xs font-black text-emerald-300 tracking-wide">
                正解の{current.type === 'journal' ? '仕訳' : '金額／解答'}
              </div>

              {current.type === 'journal' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="font-bold text-sky-300 text-[11px]">借方</div>
                    {current.answer.debit.map((row, idx) => (
                      <div key={idx} className="flex flex-col gap-0.5 border-t border-slate-800/80 pt-1">
                        <span className="font-semibold text-slate-100">{row.account}</span>
                        <span className="text-slate-300 text-right tabular-nums">
                          {row.amount.toLocaleString()}円
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="font-bold text-orange-300 text-[11px]">貸方</div>
                    {current.answer.credit.map((row, idx) => (
                      <div key={idx} className="flex flex-col gap-0.5 border-t border-slate-800/80 pt-1">
                        <span className="font-semibold text-slate-100">{row.account}</span>
                        <span className="text-slate-300 text-right tabular-nums">
                          {row.amount.toLocaleString()}円
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {current.type === 'table' && (
                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                  {Object.entries(current.answers).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between rounded-lg bg-slate-950/90 border border-slate-800 px-2.5 py-2"
                    >
                      <span className="font-bold text-amber-300">{k}</span>
                      <span className="font-semibold text-slate-100">{v.toLocaleString()}円</span>
                    </div>
                  ))}
                </div>
              )}

              {current.type === 'choice' && (
                <div className="rounded-lg bg-slate-950/90 border border-slate-800 px-3 py-2 text-sm font-bold text-emerald-200">
                  {current.answer}
                </div>
              )}
            </div>

            {/* Explanation */}
            {current.explanation && (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1.5">
                <div className="text-xs font-black text-sky-300">解説</div>
                <p className="text-[13px] text-slate-200 leading-relaxed whitespace-pre-line tabular-nums">
                  {current.explanation}
                </p>
              </div>
            )}

            {/* Trap Point */}
            {current.trapPoint && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>本試験ひっかけポイント</span>
                </div>
                <p className="text-[13px] text-amber-100/95 leading-relaxed whitespace-pre-line">
                  {current.trapPoint}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display text-lg font-black shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition active:scale-[0.985]"
            >
              <span>{allAnswered ? 'リザルトを見る' : '次の未解答問題へ進む'}</span>
              <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
            </button>
          </section>
        )}
      </main>

      {/* Bottom Floating Equipment Bar */}
      <nav
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-30 bg-slate-950/92 backdrop-blur-md border-t border-slate-800 px-4 pt-2.5 safe-pb"
        aria-label="バトル補助ツール"
      >
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setShowMemo(false);
              setShowCalc((v) => !v);
            }}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-100 transition active:scale-95"
          >
            <Calculator className="w-4 h-4 text-amber-400" />
            簡易電卓
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCalc(false);
              setShowMemo((v) => !v);
            }}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sm font-bold text-slate-100 transition active:scale-95"
          >
            <NotebookPen className="w-4 h-4 text-sky-400" />
            計算メモ
          </button>
        </div>
      </nav>

      {showCalc && <CalculatorDrawer onClose={() => setShowCalc(false)} />}
      {showMemo && <MemoDrawer onClose={() => setShowMemo(false)} />}
    </div>
  );
}
