const STORAGE_KEY = 'boki2_cbt_rpg_state_v1';
const MEMO_KEY = 'boki2_cbt_rpg_memo_v1';

export const RANK_PRIORITY = {
  S: 4,
  A: 3,
  B: 2,
  C: 1,
};

export const INITIAL_STATE = {
  version: 1,
  xp: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  maxCombo: 0,
  /** @type {Record<string, { bestRank: string, bestAccuracy: number, clearCount: number, lastClearedAt: string }>} */
  stageProgress: {},
  /** @type {Record<string, { id: string, stageId: string, world: string, wrongCount: number, lastWrongAt: string }>} */
  nemesis: {},
};

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...INITIAL_STATE, stageProgress: {}, nemesis: {} };
    const parsed = JSON.parse(raw);
    return {
      version: 1,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      maxCombo: typeof parsed.maxCombo === 'number' ? parsed.maxCombo : 0,
      stageProgress:
        parsed.stageProgress && typeof parsed.stageProgress === 'object'
          ? parsed.stageProgress
          : {},
      nemesis:
        parsed.nemesis && typeof parsed.nemesis === 'object' ? parsed.nemesis : {},
    };
  } catch {
    return { ...INITIAL_STATE, stageProgress: {}, nemesis: {} };
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / privacy mode errors gracefully
  }
}

export function resetState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
  return { ...INITIAL_STATE, stageProgress: {}, nemesis: {} };
}

export function exportStateAsJson(state) {
  const payload = {
    app: 'boki2-cbt-rpg',
    exportedAt: new Date().toISOString(),
    data: state,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedState(jsonText) {
  const parsed = JSON.parse(jsonText);
  const candidate = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;

  if (!candidate || typeof candidate !== 'object') {
    throw new Error('バックアップJSONの形式が不正です。');
  }

  return {
    version: 1,
    xp: typeof candidate.xp === 'number' && Number.isFinite(candidate.xp) ? Math.max(0, candidate.xp) : 0,
    totalAnswered:
      typeof candidate.totalAnswered === 'number' ? Math.max(0, candidate.totalAnswered) : 0,
    totalCorrect:
      typeof candidate.totalCorrect === 'number' ? Math.max(0, candidate.totalCorrect) : 0,
    maxCombo: typeof candidate.maxCombo === 'number' ? Math.max(0, candidate.maxCombo) : 0,
    stageProgress:
      candidate.stageProgress && typeof candidate.stageProgress === 'object'
        ? candidate.stageProgress
        : {},
    nemesis:
      candidate.nemesis && typeof candidate.nemesis === 'object' ? candidate.nemesis : {},
  };
}

export function loadMemo() {
  try {
    return window.localStorage.getItem(MEMO_KEY) || '';
  } catch {
    return '';
  }
}

export function saveMemo(text) {
  try {
    window.localStorage.setItem(MEMO_KEY, text);
  } catch {
    // Ignore errors
  }
}
