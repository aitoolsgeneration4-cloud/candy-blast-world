import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Hammer,
  Lightbulb,
  Map,
  Pause,
  Play,
  Plus,
  Settings,
  Shuffle,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import homeBg from './assets/images/candy_home_bg_1798469397992.jpg';
import playBg from './assets/images/candy_play_bg_1798469399118.jpg';
import { CandyIcon, ObjectiveIcon } from './components/CandyIcon';
import { GameBoard, GameBoardHandle } from './components/GameBoard';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import {
  DailyRewardsModal,
  GameOverModal,
  LevelCompleteModal,
  PauseModal,
  SettingsModal,
} from './components/Modals';
import { OfflineToast, PWAInstallButton } from './components/PWAInstallButton';
import { sound } from './game/audio';
import { getLevelConfig, getWorldForLevel } from './game/levels';
import {
  BOOSTER_COSTS,
  RESCUE_MOVES_COST,
  canClaimDailyReward,
  claimDailyReward,
  createDefaultSave,
  getTotalStars,
  loadSave,
  persistSave,
  recordLevelCompletion,
  updateSettings,
} from './game/storage';
import {
  BoosterType,
  GameStatsSnapshot,
  SaveData,
  ScreenName,
  SettingsState,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<ScreenName>('loading');
  const [loadProgress, setLoadProgress] = useState(0);
  const [currentLevelId, setCurrentLevelId] = useState<number>(() =>
    Math.min(50, Math.max(1, loadSave().unlockedLevel))
  );
  const [paused, setPaused] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDaily, setShowDaily] = useState(false);
  const [activeBooster, setActiveBooster] = useState<BoosterType | null>(null);
  const [rewardToast, setRewardToast] = useState<string | null>(null);

  const boardRef = useRef<GameBoardHandle | null>(null);
  const completionRecordedRef = useRef<string | null>(null);

  const currentLevel = useMemo(() => getLevelConfig(currentLevelId), [currentLevelId]);
  const currentWorld = useMemo(() => getWorldForLevel(currentLevelId), [currentLevelId]);

  const [snapshot, setSnapshot] = useState<GameStatsSnapshot>(() => ({
    levelId: currentLevel.id,
    score: 0,
    movesLeft: currentLevel.moves,
    combo: 0,
    maxCombo: 0,
    starsEarned: 0,
    objectives: currentLevel.objectives.map((o) => ({
      objective: o,
      current: 0,
      done: false,
    })),
    status: 'playing',
    coinsEarned: 0,
    activeBooster: null,
    bonusMovesAdded: 0,
  }));

  // Sync audio preferences
  useEffect(() => {
    sound.configure(
      save.settings.sfxEnabled,
      save.settings.musicEnabled,
      save.settings.musicVolume
    );
  }, [save.settings]);

  // Smooth animated loading screen intro (~1.1s)
  useEffect(() => {
    const start = performance.now();
    const duration = 1050;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setLoadProgress(Math.round(p * 100));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => setScreen('home'), 140);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Keyboard Escape toggles pause or closes open modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSettings) setShowSettings(false);
        else if (showDaily) setShowDaily(false);
        else if (activeBooster) setActiveBooster(null);
        else if (screen === 'playing' && snapshot.status === 'playing') {
          setPaused((p) => !p);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBooster, screen, showDaily, showSettings, snapshot.status]);

  const showToast = useCallback((msg: string) => {
    setRewardToast(msg);
    window.setTimeout(() => {
      setRewardToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const handleSnapshot = useCallback(
    (snap: GameStatsSnapshot) => {
      setSnapshot(snap);
      if (snap.status === 'won') {
        const key = `${snap.levelId}-${snap.score}-${snap.coinsEarned}`;
        if (completionRecordedRef.current !== key) {
          completionRecordedRef.current = key;
          setSave((prev) =>
            recordLevelCompletion(
              prev,
              snap.levelId,
              snap.score,
              snap.starsEarned,
              snap.coinsEarned
            )
          );
        }
      }
    },
    []
  );

  const startLevel = (levelId: number) => {
    sound.unlock();
    sound.playClick();
    completionRecordedRef.current = null;
    setCurrentLevelId(levelId);
    setActiveBooster(null);
    setPaused(false);
    setScreen('playing');
  };

  const handleRestart = () => {
    sound.playClick();
    completionRecordedRef.current = null;
    setActiveBooster(null);
    setPaused(false);
    boardRef.current?.restart();
  };

  const handleNextLevel = () => {
    if (currentLevelId < 50) {
      startLevel(currentLevelId + 1);
    } else {
      setScreen('levels');
    }
  };

  const handleSettingsChange = (patch: Partial<SettingsState>) => {
    sound.unlock();
    setSave((prev) => updateSettings(prev, patch));
  };

  const handleResetProgress = () => {
    const fresh = createDefaultSave();
    persistSave(fresh);
    setSave(fresh);
    setCurrentLevelId(1);
    setShowSettings(false);
    showToast('Progress reset');
  };

  const handleClaimDaily = () => {
    sound.unlock();
    sound.playLevelWin();
    const { next, reward } = claimDailyReward(save);
    setSave(next);
    showToast(`Claimed +${reward.coins} coins!`);
    setShowDaily(false);
  };

  const handleToggleAudioQuick = () => {
    sound.unlock();
    const nextOn = !(save.settings.sfxEnabled || save.settings.musicEnabled);
    handleSettingsChange({ sfxEnabled: nextOn, musicEnabled: nextOn });
  };

  const handleBoosterClick = (type: BoosterType) => {
    sound.unlock();
    if (snapshot.status !== 'playing' || paused) return;

    if (type === 'extraMoves') {
      const owned = save.boosters.extraMoves > 0;
      if (!owned && save.coins < BOOSTER_COSTS.extraMoves) {
        showToast(`Need ${BOOSTER_COSTS.extraMoves} coins`);
        return;
      }
      setSave((prev) => {
        const next: SaveData = owned
          ? { ...prev, boosters: { ...prev.boosters, extraMoves: prev.boosters.extraMoves - 1 } }
          : { ...prev, coins: prev.coins - BOOSTER_COSTS.extraMoves };
        persistSave(next);
        return next;
      });
      boardRef.current?.addBonusMoves(5);
      return;
    }

    // Targeting booster (Hammer or Color Splash)
    if (activeBooster === type) {
      setActiveBooster(null);
      return;
    }
    const owned = save.boosters[type] > 0;
    if (!owned && save.coins < BOOSTER_COSTS[type]) {
      showToast(`Need ${BOOSTER_COSTS[type]} coins`);
      return;
    }
    sound.playClick();
    setActiveBooster(type);
  };

  const handleBoosterUsed = useCallback((type: BoosterType) => {
    setActiveBooster(null);
    setSave((prev) => {
      const count = prev.boosters[type] ?? 0;
      const next: SaveData =
        count > 0
          ? { ...prev, boosters: { ...prev.boosters, [type]: count - 1 } }
          : { ...prev, coins: Math.max(0, prev.coins - BOOSTER_COSTS[type]) };
      persistSave(next);
      return next;
    });
  }, []);

  const handleRescueMoves = () => {
    if (save.coins < RESCUE_MOVES_COST) return;
    setSave((prev) => {
      const next = { ...prev, coins: prev.coins - RESCUE_MOVES_COST };
      persistSave(next);
      return next;
    });
    boardRef.current?.addBonusMoves(5);
  };

  const totalStars = useMemo(() => getTotalStars(save), [save]);
  const dailyAvailable = canClaimDailyReward(save);
  const starPct = Math.min(
    100,
    (snapshot.score / Math.max(1, currentLevel.starThresholds[2])) * 100
  );

  // ======================== LOADING SCREEN ========================
  if (screen === 'loading') {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#ffedf3] via-[#fff6e9] to-[#e0f2fe] px-6 text-center">
        <div className="flex items-center gap-3">
          {(['red', 'blue', 'yellow', 'green', 'purple', 'orange'] as const).map(
            (clr, i) => (
              <div
                key={clr}
                className="animate-bounce-candy"
                style={{ animationDelay: `${i * 95}ms` }}
              >
                <CandyIcon color={clr} size={46} className="drop-shadow-md" />
              </div>
            )
          )}
        </div>
        <h1 className="font-display mt-7 text-4xl font-bold tracking-tight text-[#4c1130] sm:text-5xl">
          Candy Blast World
        </h1>
        <p className="mt-2 text-sm font-bold text-rose-700/80">
          Preparing sweet puzzles…
        </p>
        <div className="mt-6 h-3.5 w-64 overflow-hidden rounded-full bg-white/85 p-0.5 shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-500 via-amber-400 to-sky-500 transition-[width] duration-100"
            style={{ width: `${loadProgress}%` }}
          />
        </div>
      </div>
    );
  }

  // ======================== HOME SCREEN ========================
  if (screen === 'home') {
    return (
      <div className="relative flex h-full w-full flex-col overflow-hidden">
        <img
          src={homeBg}
          alt="Sunny Candy Blast World kingdom valley"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2d1022]/30 via-transparent to-[#2d1022]/40" />

        {/* Quiet Top Row */}
        <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-4 rounded-2xl bg-white/92 px-4 py-2 text-sm font-extrabold text-[#4c1130] shadow-md">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Coins className="h-4 w-4 text-amber-500" />
              {save.coins}
            </span>
            <span aria-hidden="true" className="text-rose-200">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              {totalStars}/150
            </span>
          </div>

          <div className="flex items-center gap-2">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={handleToggleAudioQuick}
              aria-label="Toggle sound"
              className="candy-btn flex h-11 w-11 items-center justify-center rounded-2xl bg-white/92 text-[#4c1130] shadow-md"
            >
              {save.settings.sfxEnabled || save.settings.musicEnabled ? (
                <Volume2 className="h-5 w-5 text-pink-600" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.unlock();
                sound.playClick();
                setShowSettings(true);
              }}
              aria-label="Open settings"
              className="candy-btn flex h-11 w-11 items-center justify-center rounded-2xl bg-white/92 text-[#4c1130] shadow-md"
            >
              <Settings className="h-5 w-5 text-rose-700" />
            </button>
          </div>
        </header>

        {/* Center Hero Focal Anchor */}
        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-8 text-center">
          <div className="animate-float-slow mb-3 flex items-center gap-2">
            <CandyIcon color="red" size={38} className="-rotate-12 drop-shadow-md" />
            <CandyIcon color="yellow" size={44} className="-translate-y-2 drop-shadow-md" />
            <CandyIcon color="blue" size={38} className="rotate-12 drop-shadow-md" />
          </div>

          <h1
            className="font-display text-balance text-5xl font-bold tracking-tight text-white sm:text-6xl md:text-7xl"
            style={{
              textShadow:
                '0 4px 0 #701a45, 0 10px 26px rgba(45,16,34,0.45)',
            }}
          >
            Candy Blast World
          </h1>

          <p className="mt-3 max-w-md rounded-2xl bg-white/80 px-4 py-1.5 text-sm font-bold text-[#4c1130] shadow-sm backdrop-blur-xs sm:text-base">
            50 colorful levels · Special combos · Offline play
          </p>

          <div className="mt-7 flex w-full max-w-xs flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => startLevel(save.unlockedLevel)}
              className="candy-btn shine-sheen flex w-full items-center justify-center gap-2.5 rounded-3xl bg-gradient-to-b from-pink-400 via-pink-500 to-rose-600 px-8 py-4 font-display text-2xl font-bold text-white shadow-[0_6px_0_#9f1239,0_14px_28px_rgba(76,17,48,0.35)]"
            >
              <Play className="h-6 w-6 fill-current" />
              Play Level {save.unlockedLevel}
            </button>

            <div className="grid w-full grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  setScreen('levels');
                }}
                className="candy-btn flex items-center justify-center gap-2 rounded-2xl bg-white/95 py-3 font-display text-base font-bold text-[#4c1130] shadow-md"
              >
                <Map className="h-4 w-4 text-sky-600" />
                Levels
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  setShowDaily(true);
                }}
                className={`candy-btn relative flex items-center justify-center gap-2 rounded-2xl py-3 font-display text-base font-bold shadow-md ${
                  dailyAvailable
                    ? 'bg-gradient-to-b from-amber-300 to-orange-400 text-[#4c1130]'
                    : 'bg-white/95 text-[#4c1130]'
                }`}
              >
                <Gift className="h-4 w-4 text-rose-600" />
                Daily Gift
              </button>
            </div>
          </div>

          {save.bestScore > 0 && (
            <div className="mt-5 text-xs font-extrabold text-white drop-shadow-sm">
              High Score: {save.bestScore.toLocaleString()}
            </div>
          )}
        </main>

        {showSettings && (
          <SettingsModal
            settings={save.settings}
            onChange={handleSettingsChange}
            onResetProgress={handleResetProgress}
            onClose={() => setShowSettings(false)}
          />
        )}
        {showDaily && (
          <DailyRewardsModal
            save={save}
            onClaim={handleClaimDaily}
            onClose={() => setShowDaily(false)}
          />
        )}
        <OfflineToast />
        {rewardToast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-[#4c1130] px-4 py-2.5 text-sm font-bold text-white shadow-xl">
            {rewardToast}
          </div>
        )}
      </div>
    );
  }

  // ======================== LEVEL SELECT SCREEN ========================
  if (screen === 'levels') {
    return (
      <>
        <LevelSelectScreen
          save={save}
          onSelectLevel={startLevel}
          onBack={() => {
            sound.playClick();
            setScreen('home');
          }}
        />
        <OfflineToast />
      </>
    );
  }

  // ======================== GAMEPLAY SCREEN ========================
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      <img
        src={playBg}
        alt="Soft pastel candy sky background"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      {/* Responsive Desktop Split / Mobile Stack */}
      <div className="relative z-10 flex h-full w-full flex-col lg:flex-row lg:items-center lg:justify-center lg:gap-6 lg:p-4">
        {/* TOP HUD (mobile) / LEFT SIDEBAR (desktop) */}
        <aside className="flex shrink-0 flex-col gap-2 px-3 pt-2.5 sm:px-5 lg:w-72 lg:rounded-[28px] lg:bg-white/85 lg:p-5 lg:shadow-xl lg:backdrop-blur-xs">
          {/* Header Row: Level + Utility Buttons */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-rose-600 truncate">
                {currentWorld.name} · Lv {currentLevel.id}
              </div>
              <div className="font-display text-lg font-bold leading-tight text-[#4c1130] truncate lg:text-2xl">
                {currentLevel.title}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleAudioQuick}
                aria-label="Toggle sound"
                className="candy-btn flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-[#4c1130] shadow-sm"
              >
                {save.settings.sfxEnabled || save.settings.musicEnabled ? (
                  <Volume2 className="h-4 w-4 text-pink-600" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setPaused(true);
                }}
                aria-label="Pause game"
                className="candy-btn flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-[#4c1130] shadow-sm"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Moves + Objectives + Score Bar */}
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/92 px-3 py-2 shadow-sm lg:flex-col lg:items-stretch lg:gap-4 lg:bg-transparent lg:p-0 lg:shadow-none">
            {/* Moves Counter */}
            <div className="flex items-center gap-2 lg:justify-between lg:rounded-2xl lg:bg-rose-50 lg:px-4 lg:py-3">
              <span className="text-[11px] font-extrabold text-rose-700 lg:text-sm">
                Moves
              </span>
              <span
                className={`font-display text-2xl font-bold leading-none tabular-nums lg:text-4xl ${
                  snapshot.movesLeft <= 5 ? 'text-rose-600' : 'text-[#4c1130]'
                }`}
              >
                {snapshot.movesLeft}
              </span>
            </div>

            {/* Objectives */}
            <div className="flex flex-1 items-center justify-center gap-3 overflow-x-auto lg:flex-col lg:items-stretch lg:gap-2">
              {snapshot.objectives.map((op, i) => (
                <div
                  key={i}
                  className="flex shrink-0 items-center gap-1.5 lg:justify-between lg:rounded-xl lg:bg-white lg:px-3 lg:py-2 lg:shadow-xs"
                >
                  <div className="flex items-center gap-1.5">
                    <ObjectiveIcon
                      kind={op.objective.kind}
                      color={op.objective.color}
                      size={24}
                    />
                    <span className="hidden text-xs font-bold text-slate-600 lg:inline">
                      {op.objective.label}
                    </span>
                  </div>
                  {op.done ? (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className="font-display text-sm font-bold tabular-nums text-[#4c1130] lg:text-base">
                      {op.objective.kind === 'score'
                        ? `${Math.max(0, op.objective.target - op.current).toLocaleString()}`
                        : `${op.objective.target - op.current}`}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Score & Coins */}
            <div className="hidden text-right lg:block">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold text-slate-500">Score</span>
                <span className="font-display text-xl font-bold tabular-nums text-[#4c1130]">
                  {snapshot.score.toLocaleString()}
                </span>
              </div>
              {/* 3-Star Progress Bar */}
              <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full bg-rose-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-rose-500 transition-[width] duration-200"
                  style={{ width: `${starPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] font-bold tabular-nums text-slate-500">
                <span>★ {currentLevel.starThresholds[0].toLocaleString()}</span>
                <span>★★ {currentLevel.starThresholds[1].toLocaleString()}</span>
                <span>★★★ {currentLevel.starThresholds[2].toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Mobile Compact Score + Star Progress */}
          <div className="flex items-center gap-3 px-1 lg:hidden">
            <span className="font-display text-sm font-bold tabular-nums text-[#4c1130]">
              {snapshot.score.toLocaleString()}
            </span>
            <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/80 shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-rose-500 transition-[width] duration-200"
                style={{ width: `${starPct}%` }}
              />
            </div>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`h-3.5 w-3.5 ${
                    n <= snapshot.starsEarned
                      ? 'fill-amber-400 text-amber-500'
                      : 'fill-white/70 text-rose-300'
                  }`}
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-extrabold tabular-nums text-[#4c1130]">
              <Coins className="h-3.5 w-3.5 text-amber-500" />
              {save.coins}
            </span>
          </div>

          {/* Desktop Coins & Utility Hint/Shuffle */}
          <div className="hidden items-center justify-between border-t border-rose-100 pt-3 lg:flex">
            <span className="inline-flex items-center gap-1.5 font-display text-base font-bold tabular-nums text-amber-600">
              <Coins className="h-4 w-4" />
              {save.coins} Coins
            </span>
            <span className="text-xs font-bold text-slate-500">
              Best: {save.levels[currentLevel.id]?.highScore?.toLocaleString() ?? 0}
            </span>
          </div>

          {/* Active Booster Tip Banner */}
          {activeBooster && (
            <div className="flex items-center justify-between rounded-xl bg-amber-400/95 px-3 py-1.5 text-xs font-extrabold text-[#4c1130] shadow-sm">
              <span>
                {activeBooster === 'hammer'
                  ? 'Tap any candy or chocolate to smash'
                  : 'Tap a candy color to blast all of it'}
              </span>
              <button
                type="button"
                onClick={() => setActiveBooster(null)}
                className="ml-2 underline"
              >
                Cancel
              </button>
            </div>
          )}
        </aside>

        {/* CENTER 9x9 CANVAS BOARD */}
        <main className="relative flex min-h-0 flex-1 items-center justify-center p-1 sm:p-2 lg:h-full lg:max-w-[740px]">
          <GameBoard
            level={currentLevel}
            paused={paused || showSettings || showDaily}
            activeBooster={activeBooster}
            onBoosterUsed={handleBoosterUsed}
            onSnapshot={handleSnapshot}
            reducedMotion={save.settings.reducedMotion}
            boardRef={boardRef}
          />
        </main>

        {/* BOTTOM BOOSTERS BAR (mobile) / RIGHT RAIL (desktop) */}
        <footer className="flex shrink-0 items-center justify-center gap-2 px-3 pb-3 pt-1 sm:gap-3 lg:w-28 lg:flex-col lg:gap-3 lg:rounded-[28px] lg:bg-white/85 lg:p-3 lg:shadow-xl lg:backdrop-blur-xs">
          {/* Hint */}
          <button
            type="button"
            onClick={() => boardRef.current?.triggerHint()}
            className="candy-btn flex min-h-[54px] min-w-[58px] flex-col items-center justify-center rounded-2xl bg-white/95 px-2.5 py-1.5 text-[#4c1130] shadow-md lg:w-full"
          >
            <Lightbulb className="h-5 w-5 text-amber-500" />
            <span className="mt-0.5 text-[10px] font-extrabold">Hint</span>
          </button>

          {/* Shuffle */}
          <button
            type="button"
            onClick={() => boardRef.current?.triggerShuffle()}
            className="candy-btn flex min-h-[54px] min-w-[58px] flex-col items-center justify-center rounded-2xl bg-white/95 px-2.5 py-1.5 text-[#4c1130] shadow-md lg:w-full"
          >
            <Shuffle className="h-5 w-5 text-sky-500" />
            <span className="mt-0.5 text-[10px] font-extrabold">Shuffle</span>
          </button>

          {/* Hammer Booster */}
          <button
            type="button"
            onClick={() => handleBoosterClick('hammer')}
            className={`candy-btn relative flex min-h-[54px] min-w-[60px] flex-col items-center justify-center rounded-2xl px-2.5 py-1.5 shadow-md lg:w-full ${
              activeBooster === 'hammer'
                ? 'bg-amber-400 text-[#4c1130] ring-2 ring-pink-500'
                : 'bg-white/95 text-[#4c1130]'
            }`}
          >
            <Hammer className="h-5 w-5 text-rose-600" />
            <span className="mt-0.5 text-[10px] font-extrabold">Hammer</span>
            <span className="absolute -right-1 -top-1 rounded-full bg-[#4c1130] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
              {save.boosters.hammer > 0 ? save.boosters.hammer : BOOSTER_COSTS.hammer}
            </span>
          </button>

          {/* Color Splash Booster */}
          <button
            type="button"
            onClick={() => handleBoosterClick('colorSplash')}
            className={`candy-btn relative flex min-h-[54px] min-w-[60px] flex-col items-center justify-center rounded-2xl px-2.5 py-1.5 shadow-md lg:w-full ${
              activeBooster === 'colorSplash'
                ? 'bg-amber-400 text-[#4c1130] ring-2 ring-pink-500'
                : 'bg-white/95 text-[#4c1130]'
            }`}
          >
            <Sparkles className="h-5 w-5 text-purple-600" />
            <span className="mt-0.5 text-[10px] font-extrabold">Splash</span>
            <span className="absolute -right-1 -top-1 rounded-full bg-[#4c1130] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
              {save.boosters.colorSplash > 0
                ? save.boosters.colorSplash
                : BOOSTER_COSTS.colorSplash}
            </span>
          </button>

          {/* +5 Moves Booster */}
          <button
            type="button"
            onClick={() => handleBoosterClick('extraMoves')}
            className="candy-btn relative flex min-h-[54px] min-w-[60px] flex-col items-center justify-center rounded-2xl bg-white/95 px-2.5 py-1.5 text-[#4c1130] shadow-md lg:w-full"
          >
            <Plus className="h-5 w-5 text-emerald-600" />
            <span className="mt-0.5 text-[10px] font-extrabold">+5 Moves</span>
            <span className="absolute -right-1 -top-1 rounded-full bg-[#4c1130] px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-white">
              {save.boosters.extraMoves > 0
                ? save.boosters.extraMoves
                : BOOSTER_COSTS.extraMoves}
            </span>
          </button>
        </footer>
      </div>

      {/* MODALS */}
      {paused && (
        <PauseModal
          level={currentLevel}
          onResume={() => setPaused(false)}
          onRestart={handleRestart}
          onLevels={() => {
            setPaused(false);
            setScreen('levels');
          }}
          onHome={() => {
            setPaused(false);
            setScreen('home');
          }}
          onSettings={() => setShowSettings(true)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={save.settings}
          onChange={handleSettingsChange}
          onResetProgress={handleResetProgress}
          onClose={() => setShowSettings(false)}
        />
      )}

      {snapshot.status === 'won' && (
        <LevelCompleteModal
          level={currentLevel}
          snapshot={snapshot}
          isLastLevel={currentLevel.id >= 50}
          onNext={handleNextLevel}
          onReplay={handleRestart}
          onLevels={() => setScreen('levels')}
        />
      )}

      {snapshot.status === 'lost' && (
        <GameOverModal
          level={currentLevel}
          snapshot={snapshot}
          coins={save.coins}
          onRescueMoves={handleRescueMoves}
          onRestart={handleRestart}
          onLevels={() => setScreen('levels')}
        />
      )}

      <OfflineToast />
      {rewardToast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-[#4c1130] px-4 py-2.5 text-sm font-bold text-white shadow-xl">
          {rewardToast}
        </div>
      )}
    </div>
  );
}
