export const MAX_PLAYER_HP = 5;

const TITLE_TIERS = [
  { minLevel: 1, title: '見習い記帳士' },
  { minLevel: 3, title: '仕訳の旅人' },
  { minLevel: 5, title: '試算表の剣士' },
  { minLevel: 8, title: '決算書の賢者' },
  { minLevel: 12, title: '原価計算の匠' },
  { minLevel: 16, title: '連結会計の覇者' },
  { minLevel: 20, title: '簿記二級の伝説' },
];

export function xpForLevel(level) {
  // Progressive curve: Lv1->2 needs 120 XP, Lv2->3 needs 170 XP, etc.
  return 70 + level * 50;
}

export function getLevelInfo(totalXp) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  const required = xpForLevel(level);
  const progressPct = Math.min(100, Math.round((remaining / required) * 100));

  let title = TITLE_TIERS[0].title;
  for (const tier of TITLE_TIERS) {
    if (level >= tier.minLevel) title = tier.title;
  }

  return {
    level,
    title,
    currentXp: remaining,
    requiredXp: required,
    progressPct,
    totalXp,
  };
}

export function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatNumberWithCommas(value) {
  if (value === '' || value === null || value === undefined) return '';
  const str = String(value).replace(/,/g, '');
  const isNegative = str.startsWith('-');
  const digits = str.replace(/[^\d]/g, '');
  if (!digits) return isNegative ? '-' : '';
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return isNegative ? `-${formatted}` : formatted;
}

export function parseNumericInput(value) {
  if (value === '' || value === null || value === undefined) return null;
  const cleaned = String(value).replace(/[,\s]/g, '');
  if (cleaned === '' || cleaned === '-') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/**
 * Unordered exact-pair match for journal entries (handles duplicate lines properly).
 */
function sideMatches(userRows, expectedRows) {
  const normalizedUser = userRows
    .map((r) => ({
      account: (r.account || '').trim(),
      amount: parseNumericInput(r.amount),
    }))
    .filter((r) => r.account !== '' || r.amount !== null);

  if (normalizedUser.length !== expectedRows.length) return false;

  const userPool = normalizedUser.map((r) => `${r.account}::${r.amount}`).sort();
  const expectedPool = expectedRows.map((r) => `${r.account.trim()}::${r.amount}`).sort();

  return userPool.every((item, idx) => item === expectedPool[idx]);
}

export function checkJournalAnswer(userDebit, userCredit, answer) {
  const debitOk = sideMatches(userDebit, answer.debit);
  const creditOk = sideMatches(userCredit, answer.credit);
  return {
    isCorrect: debitOk && creditOk,
    debitOk,
    creditOk,
  };
}

export function checkTableAnswer(userValues, answers) {
  const details = {};
  let allCorrect = true;
  for (const [key, expected] of Object.entries(answers)) {
    const actual = parseNumericInput(userValues[key]);
    const ok = actual !== null && actual === expected;
    details[key] = { ok, actual, expected };
    if (!ok) allCorrect = false;
  }
  return {
    isCorrect: allCorrect,
    details,
  };
}

export function calculateRank(accuracyPct, remainingHp) {
  if (accuracyPct === 100 && remainingHp >= 4) return 'S';
  if (accuracyPct >= 80 && remainingHp >= 2) return 'A';
  if (accuracyPct >= 50) return 'B';
  return 'C';
}

export function calculateXpReward(correctCount, totalCount, maxCombo, rank, isRevenge = false) {
  const basePerCorrect = isRevenge ? 45 : 35;
  const comboBonus = Math.min(maxCombo, 10) * 8;
  const rankBonus =
    isRevenge ? 20 : rank === 'S' ? 80 : rank === 'A' ? 50 : rank === 'B' ? 25 : 10;
  const perfectBonus = totalCount > 0 && correctCount === totalCount ? 30 : 0;
  return correctCount * basePerCorrect + comboBonus + rankBonus + perfectBonus;
}
