import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadAllStages, buildEncounterIndex } from './utils/dataLoader.js';
import {
  RANK_PRIORITY,
  loadState,
  saveState,
  resetState,
} from './utils/storage.js';
import { calculateRank, calculateXpReward } from './utils/game.js';
import HomeScreen from './components/HomeScreen.jsx';
import StageSelectScreen from './components/StageSelectScreen.jsx';
import BattleScreen from './components/BattleScreen.jsx';
import ResultScreen from './components/ResultScreen.jsx';
import NemesisScreen from './components/NemesisScreen.jsx';
import SettingsModal from './components/SettingsModal.jsx';

export default function App() {
  const stages = useMemo(() => loadAllStages(), []);
  const encounterIndex = useMemo(() => buildEncounterIndex(stages), [stages]);

  const [state, setState] = useState(() => loadState());
  const [screen, setScreen] = useState('home'); // home | stages | battle | result | nemesis
  const [selectedWorld, setSelectedWorld] = useState('shogyo');
  const [activeBattle, setActiveBattle] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const nemesisEntries = useMemo(
    () =>
      Object.values(state.nemesis).filter((entry) => Boolean(encounterIndex[entry.id])),
    [state.nemesis, encounterIndex]
  );

  const handleSelectWorld = (worldId) => {
    setSelectedWorld(worldId);
    setScreen('stages');
  };

  const handleStartStage = (stage) => {
    setActiveBattle({
      mode: 'stage',
      stageId: stage.stageId,
      title: stage.title,
      encounters: stage.encounters,
      navigation: stage.navigation || null,
      runKey: Date.now(),
    });
    setScreen('battle');
  };

  const handleStartRevenge = (encounters) => {
    if (!encounters || encounters.length === 0) return;
    setActiveBattle({
      mode: 'revenge',
      stageId: null,
      title: encounters.length === 1 ? encounters[0].enemyName : `宿敵 ${encounters.length}体`,
      encounters,
      runKey: Date.now(),
    });
    setScreen('battle');
  };

  const handleRecordAnswer = useCallback((encounter, isCorrect) => {
    setState((prev) => {
      const nextNemesis = { ...prev.nemesis };
      if (isCorrect) {
        // Remove from nemesis list once defeated
        delete nextNemesis[encounter.id];
      } else {
        const existing = nextNemesis[encounter.id];
        nextNemesis[encounter.id] = {
          id: encounter.id,
          stageId: encounter.stageId || activeBattle?.stageId || '',
          world: encounter.world || selectedWorld,
          wrongCount: (existing?.wrongCount || 0) + 1,
          lastWrongAt: new Date().toISOString(),
        };
      }

      return {
        ...prev,
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
        nemesis: nextNemesis,
      };
    });
  }, [activeBattle?.stageId, selectedWorld]);

  const handleFinishBattle = useCallback(
    ({ total, correctCount, remainingHp, maxCombo }) => {
      if (!activeBattle) return;
      const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      const rank = calculateRank(accuracyPct, remainingHp);
      const isRevenge = activeBattle.mode === 'revenge';
      const xpGained = calculateXpReward(correctCount, total, maxCombo, rank, isRevenge);

      const prevXp = state.xp;
      const newXp = prevXp + xpGained;

      setState((prev) => {
        const nextStageProgress = { ...prev.stageProgress };
        if (!isRevenge && activeBattle.stageId) {
          const prevStage = nextStageProgress[activeBattle.stageId];
          const prevRankScore = RANK_PRIORITY[prevStage?.bestRank] || 0;
          const newRankScore = RANK_PRIORITY[rank] || 0;
          nextStageProgress[activeBattle.stageId] = {
            bestRank: newRankScore >= prevRankScore ? rank : prevStage.bestRank,
            bestAccuracy: Math.max(prevStage?.bestAccuracy || 0, accuracyPct),
            clearCount: (prevStage?.clearCount || 0) + 1,
            lastClearedAt: new Date().toISOString(),
          };
        }

        return {
          ...prev,
          xp: prev.xp + xpGained,
          maxCombo: Math.max(prev.maxCombo, maxCombo),
          stageProgress: nextStageProgress,
        };
      });

      setLastResult({
        stageTitle: activeBattle.title,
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
      });
      setScreen('result');
    },
    [activeBattle, state.xp]
  );

  const handleRetryBattle = () => {
    if (!activeBattle) {
      setScreen('home');
      return;
    }
    setActiveBattle((prev) => ({
      ...prev,
      runKey: Date.now(),
    }));
    setScreen('battle');
  };

  const handleImportState = (imported) => {
    setState(imported);
    saveState(imported);
  };

  const handleResetState = () => {
    const fresh = resetState();
    setState(fresh);
  };

  return (
    <div className="min-h-[100dvh]">
      {screen === 'home' && (
        <HomeScreen
          state={state}
          stages={stages}
          nemesisCount={nemesisEntries.length}
          onSelectWorld={handleSelectWorld}
          onOpenNemesis={() => setScreen('nemesis')}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {screen === 'stages' && (
        <StageSelectScreen
          worldId={selectedWorld}
          stages={stages}
          stageProgress={state.stageProgress}
          onBack={() => setScreen('home')}
          onStartStage={handleStartStage}
        />
      )}

      {screen === 'nemesis' && (
        <NemesisScreen
          nemesisEntries={nemesisEntries}
          encounterIndex={encounterIndex}
          onBack={() => setScreen('home')}
          onStartRevenge={handleStartRevenge}
        />
      )}

      {screen === 'battle' && activeBattle && (
        <BattleScreen
          key={activeBattle.runKey}
          title={activeBattle.title}
          encounters={activeBattle.encounters}
          navigation={activeBattle.navigation}
          isRevenge={activeBattle.mode === 'revenge'}
          onExit={() => setScreen(activeBattle.mode === 'revenge' ? 'nemesis' : 'stages')}
          onRecordAnswer={handleRecordAnswer}
          onFinish={handleFinishBattle}
        />
      )}

      {screen === 'result' && lastResult && (
        <ResultScreen
          result={lastResult}
          onRetry={handleRetryBattle}
          onHome={() => setScreen('home')}
        />
      )}

      {showSettings && (
        <SettingsModal
          state={state}
          onClose={() => setShowSettings(false)}
          onImportState={handleImportState}
          onResetState={handleResetState}
        />
      )}
    </div>
  );
}
