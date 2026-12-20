// Automatically load every stage JSON placed under src/data/shogyo/ or src/data/kogyo/
const stageModules = import.meta.glob('../data/**/*.json', { eager: true });

export const WORLDS = [
  {
    id: 'shogyo',
    name: '商業簿記大陸',
    subtitle: '商都エリア',
    description: '仕訳・収益認識・決算整理・連結財務諸表を制覇せよ',
    accent: 'sky',
    gradient: 'from-sky-500/20 via-slate-900 to-slate-950',
    border: 'border-sky-500/35 hover:border-sky-400/70',
    badgeBg: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    buttonBg: 'bg-sky-500 hover:bg-sky-400 text-slate-950',
  },
  {
    id: 'kogyo',
    name: '工業簿記大陸',
    subtitle: '鉄鋼工場エリア',
    description: '費目別・個別／総合原価計算・標準原価・CVPを攻略せよ',
    accent: 'orange',
    gradient: 'from-orange-500/20 via-slate-900 to-slate-950',
    border: 'border-orange-500/35 hover:border-orange-400/70',
    badgeBg: 'bg-orange-500/15 text-orange-300 border-orange-400/30',
    buttonBg: 'bg-orange-500 hover:bg-orange-400 text-slate-950',
  },
];

export function loadAllStages() {
  const stages = [];
  for (const [path, mod] of Object.entries(stageModules)) {
    const raw = mod?.default ?? mod;
    if (!raw || !raw.stageId || !Array.isArray(raw.encounters)) continue;
    stages.push({
      ...raw,
      _sourcePath: path,
    });
  }
  return stages.sort((a, b) => {
    if (a.world !== b.world) return a.world.localeCompare(b.world);
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

export function getStagesByWorld(stages, worldId) {
  return stages
    .filter((s) => s.world === worldId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function buildEncounterIndex(stages) {
  /** @type {Record<string, any>} */
  const map = {};
  for (const stage of stages) {
    for (const enc of stage.encounters) {
      map[enc.id] = {
        ...enc,
        stageId: stage.stageId,
        stageTitle: stage.title,
        world: stage.world,
      };
    }
  }
  return map;
}
