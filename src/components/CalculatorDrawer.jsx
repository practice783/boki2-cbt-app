import { useState } from 'react';
import { X, Delete } from 'lucide-react';

function formatCalcDisplay(val) {
  if (val === 'Error') return val;
  const parts = String(val).split('.');
  const intPart = parts[0];
  const isNeg = intPart.startsWith('-');
  const digits = intPart.replace(/[^\d]/g, '') || '0';
  const formattedInt = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = isNeg ? '-' : '';
  return parts.length > 1 ? `${prefix}${formattedInt}.${parts[1]}` : `${prefix}${formattedInt}`;
}

function compute(a, b, op) {
  const numA = Number(a);
  const numB = Number(b);
  if (!Number.isFinite(numA) || !Number.isFinite(numB)) return NaN;
  let result;
  switch (op) {
    case '+':
      result = numA + numB;
      break;
    case '-':
      result = numA - numB;
      break;
    case '×':
      result = numA * numB;
      break;
    case '÷':
      if (numB === 0) return Infinity;
      result = numA / numB;
      break;
    default:
      return numB;
  }
  // Avoid floating point noise like 0.30000000000000004
  return Math.round(result * 1e10) / 1e10;
}

export default function CalculatorDrawer({ onClose }) {
  const [display, setDisplay] = useState('0');
  const [accumulator, setAccumulator] = useState(null);
  const [operator, setOperator] = useState(null);
  const [resetNext, setResetNext] = useState(false);
  const [memory, setMemory] = useState(0);

  const handleDigit = (digit) => {
    if (display === 'Error') {
      setDisplay(digit === '00' ? '0' : digit);
      setResetNext(false);
      return;
    }
    if (resetNext) {
      setDisplay(digit === '00' ? '0' : digit);
      setResetNext(false);
      return;
    }
    if (display === '0') {
      setDisplay(digit === '00' ? '0' : digit);
    } else if (display.replace(/[^\d]/g, '').length < 13) {
      setDisplay(display + digit);
    }
  };

  const handleDot = () => {
    if (display === 'Error' || resetNext) {
      setDisplay('0.');
      setResetNext(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleOperator = (nextOp) => {
    if (display === 'Error') return;
    const current = Number(display);
    if (accumulator === null) {
      setAccumulator(current);
    } else if (operator && !resetNext) {
      const res = compute(accumulator, current, operator);
      if (!Number.isFinite(res)) {
        setDisplay('Error');
        setAccumulator(null);
        setOperator(null);
        setResetNext(true);
        return;
      }
      setAccumulator(res);
      setDisplay(String(res));
    }
    setOperator(nextOp);
    setResetNext(true);
  };

  const handleEquals = () => {
    if (display === 'Error' || operator === null || accumulator === null) return;
    const res = compute(accumulator, Number(display), operator);
    if (!Number.isFinite(res)) {
      setDisplay('Error');
    } else {
      setDisplay(String(res));
    }
    setAccumulator(null);
    setOperator(null);
    setResetNext(true);
  };

  const handleAllClear = () => {
    setDisplay('0');
    setAccumulator(null);
    setOperator(null);
    setResetNext(false);
  };

  const handleClearEntry = () => {
    setDisplay('0');
    setResetNext(false);
  };

  const handleBackspace = () => {
    if (display === 'Error' || resetNext) {
      setDisplay('0');
      setResetNext(false);
      return;
    }
    if (display.length <= 1 || (display.length === 2 && display.startsWith('-'))) {
      setDisplay('0');
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const handleToggleSign = () => {
    if (display === 'Error' || display === '0') return;
    setDisplay(display.startsWith('-') ? display.slice(1) : `-${display}`);
  };

  const handleMemory = (action) => {
    if (display === 'Error') return;
    const current = Number(display) || 0;
    if (action === 'MC') setMemory(0);
    if (action === 'MR') {
      setDisplay(String(memory));
      setResetNext(true);
    }
    if (action === 'M+') {
      setMemory((m) => Math.round((m + current) * 1e10) / 1e10);
      setResetNext(true);
    }
    if (action === 'M-') {
      setMemory((m) => Math.round((m - current) * 1e10) / 1e10);
      setResetNext(true);
    }
  };

  const keyBase =
    'h-12 rounded-xl font-display font-bold text-lg transition active:scale-95 flex items-center justify-center select-none';
  const memKey =
    'h-9 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700/80 transition active:scale-95';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="簡易電卓"
    >
      <div
        className="w-full max-w-[460px] rounded-t-2xl bg-slate-900 border-t border-x border-slate-700 shadow-2xl animate-slide-up safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-sm text-slate-100">簡易電卓</span>
            {memory !== 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 tabular-nums">
                M: {formatCalcDisplay(memory)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="電卓を閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* Display */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 text-right">
            <div className="text-[11px] text-slate-500 h-4 tabular-nums">
              {accumulator !== null && operator ? `${formatCalcDisplay(accumulator)} ${operator}` : ''}
            </div>
            <div className="font-display text-3xl font-black text-amber-300 tabular-nums truncate">
              {formatCalcDisplay(display)}
            </div>
          </div>

          {/* Memory row */}
          <div className="grid grid-cols-4 gap-2">
            {['MC', 'MR', 'M-', 'M+'].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => handleMemory(label)}
                className={memKey}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Main keypad */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleAllClear}
              className={`${keyBase} bg-rose-500/20 text-rose-200 border border-rose-500/30`}
            >
              AC
            </button>
            <button
              type="button"
              onClick={handleClearEntry}
              className={`${keyBase} bg-slate-800 text-slate-200 border border-slate-700`}
            >
              C
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className={`${keyBase} bg-slate-800 text-slate-200 border border-slate-700`}
              aria-label="1文字削除"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleOperator('÷')}
              className={`${keyBase} ${
                operator === '÷' && resetNext
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              ÷
            </button>

            {['7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className={`${keyBase} bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70`}
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator('×')}
              className={`${keyBase} ${
                operator === '×' && resetNext
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              ×
            </button>

            {['4', '5', '6'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className={`${keyBase} bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70`}
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator('-')}
              className={`${keyBase} ${
                operator === '-' && resetNext
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              −
            </button>

            {['1', '2', '3'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className={`${keyBase} bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/70`}
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator('+')}
              className={`${keyBase} ${
                operator === '+' && resetNext
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}
            >
              ＋
            </button>

            <button
              type="button"
              onClick={handleToggleSign}
              className={`${keyBase} bg-slate-800/90 text-slate-200 border border-slate-700/70 text-base`}
            >
              +/−
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className={`${keyBase} bg-slate-800/90 text-slate-100 border border-slate-700/70`}
            >
              0
            </button>
            <button
              type="button"
              onClick={() => handleDigit('00')}
              className={`${keyBase} bg-slate-800/90 text-slate-100 border border-slate-700/70 text-base`}
            >
              00
            </button>
            <button
              type="button"
              onClick={handleEquals}
              className={`${keyBase} bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20`}
            >
              ＝
            </button>
          </div>
          <button
            type="button"
            onClick={handleDot}
            className="w-full h-9 rounded-lg bg-slate-800/70 text-slate-300 border border-slate-700/60 text-xs font-bold active:scale-[0.99]"
          >
            小数点（ . ）を入力
          </button>
        </div>
      </div>
    </div>
  );
}
