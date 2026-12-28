import React from 'react';
import {
  Check,
  Coins,
  Gift,
  Home,
  Map,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
  Music,
  Hammer,
  Plus,
} from 'lucide-react';
import {
  DAILY_REWARDS,
  RESCUE_MOVES_COST,
  canClaimDailyReward,
} from '../game/storage';
import {
  GameStatsSnapshot,
  LevelConfig,
  SaveData,
  SettingsState,
} from '../game/types';
import { ObjectiveIcon } from './CandyIcon';
import { PWAInstallButton } from './PWAInstallButton';

interface PauseModalProps {
  level: LevelConfig;
  onResume: () => void;
  onRestart: () => void;
  onLevels: () => void;
  onHome: () => void;
  onSettings: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  level,
  onResume,
  onRestart,
  onLevels,
  onHome,
  onSettings,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2d1022]/55 p-4 backdrop-blur-xs">
    <div className="animate-pop-in w-full max-w-sm rounded-[28px] bg-gradient-to-b from-white to-rose-50 p-6 text-center shadow-2xl">
      <div className="text-xs font-extrabold uppercase tracking-wider text-rose-500">
        Level {level.id} · {level.title}
      </div>
      <h2 className="font-display mt-1 text-3xl font-bold text-[#4c1130]">
        Paused
      </h2>

      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onResume}
          className="candy-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 py-3.5 font-display text-lg font-bold text-white shadow-lg shadow-emerald-900/20"
        >
          <Play className="h-5 w-5 fill-current" />
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="candy-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 py-3 font-display text-base font-bold text-white shadow-md"
        >
          <RotateCcw className="h-4 w-4" />
          Restart Level
        </button>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={onSettings}
            className="candy-btn flex flex-col items-center justify-center gap-1 rounded-2xl bg-white py-3 text-xs font-bold text-rose-900 shadow-sm"
          >
            <Volume2 className="h-4 w-4 text-pink-600" />
            Audio
          </button>
          <button
            type="button"
            onClick={onLevels}
            className="candy-btn flex flex-col items-center justify-center gap-1 rounded-2xl bg-white py-3 text-xs font-bold text-rose-900 shadow-sm"
          >
            <Map className="h-4 w-4 text-sky-600" />
            Levels
          </button>
          <button
            type="button"
            onClick={onHome}
            className="candy-btn flex flex-col items-center justify-center gap-1 rounded-2xl bg-white py-3 text-xs font-bold text-rose-900 shadow-sm"
          >
            <Home className="h-4 w-4 text-rose-600" />
            Home
          </button>
        </div>
      </div>
    </div>
  </div>
);

interface SettingsModalProps {
  settings: SettingsState;
  onChange: (patch: Partial<SettingsState>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = React.useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2d1022]/55 p-4 backdrop-blur-xs">
      <div className="animate-pop-in w-full max-w-md rounded-[28px] bg-gradient-to-b from-white to-rose-50 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#4c1130]">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="candy-btn flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
            <div className="flex items-center gap-3">
              {settings.sfxEnabled ? (
                <Volume2 className="h-5 w-5 text-pink-600" />
              ) : (
                <VolumeX className="h-5 w-5 text-slate-400" />
              )}
              <div>
                <div className="text-sm font-extrabold text-[#4c1130]">Sound Effects</div>
                <div className="text-xs text-slate-500">Swaps, pops & explosions</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange({ sfxEnabled: !settings.sfxEnabled })}
              className={`candy-btn rounded-xl px-4 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                settings.sfxEnabled
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {settings.sfxEnabled ? 'On' : 'Off'}
            </button>
          </div>

          <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Music className={`h-5 w-5 ${settings.musicEnabled ? 'text-sky-600' : 'text-slate-400'}`} />
                <div>
                  <div className="text-sm font-extrabold text-[#4c1130]">Background Music</div>
                  <div className="text-xs text-slate-500">Cheerful candy melody</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChange({ musicEnabled: !settings.musicEnabled })}
                className={`candy-btn rounded-xl px-4 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                  settings.musicEnabled
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {settings.musicEnabled ? 'On' : 'Off'}
              </button>
            </div>
            {settings.musicEnabled && (
              <div className="mt-3 flex items-center gap-3">
                <span className="text-xs font-bold text-slate-500">Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) => onChange({ musicVolume: Number(e.target.value) })}
                  className="h-2 flex-1 accent-pink-500"
                />
                <span className="w-9 text-right text-xs font-bold tabular-nums text-rose-800">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
            <div>
              <div className="text-sm font-extrabold text-[#4c1130]">Reduced Motion</div>
              <div className="text-xs text-slate-500">Calmer bursts & no screen shake</div>
            </div>
            <button
              type="button"
              onClick={() => onChange({ reducedMotion: !settings.reducedMotion })}
              className={`candy-btn rounded-xl px-4 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                settings.reducedMotion
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {settings.reducedMotion ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
            <div>
              <div className="text-sm font-extrabold text-[#4c1130]">Install Offline App</div>
              <div className="text-xs text-slate-500">Play from your home screen</div>
            </div>
            <PWAInstallButton compact />
          </div>

          <div className="pt-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full rounded-xl py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-100/70"
              >
                Reset Saved Progress
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-rose-100 p-3">
                <span className="text-xs font-bold text-rose-900">Clear all stars & coins?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetProgress();
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface DailyRewardsModalProps {
  save: SaveData;
  onClaim: () => void;
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({
  save,
  onClaim,
  onClose,
}) => {
  const claimable = canClaimDailyReward(save);
  const currentIdx = save.dailyReward.streakDay % DAILY_REWARDS.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2d1022]/55 p-4 backdrop-blur-xs">
      <div className="animate-pop-in w-full max-w-md rounded-[28px] bg-gradient-to-b from-white to-amber-50 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="h-6 w-6 text-amber-500" />
            <h2 className="font-display text-2xl font-bold text-[#4c1130]">
              Daily Rewards
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily rewards"
            className="candy-btn flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-xs font-semibold text-slate-600">
          Come back every day for bonus coins and free boosters.
        </p>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {DAILY_REWARDS.map((tier, idx) => {
            const isPast = idx < currentIdx;
            const isToday = idx === currentIdx;
            const isBig = idx === 6;
            return (
              <div
                key={tier.day}
                className={`relative flex flex-col items-center justify-center rounded-2xl p-2.5 text-center shadow-sm ${
                  isBig ? 'col-span-2 flex-row gap-3' : ''
                } ${
                  isToday && claimable
                    ? 'bg-gradient-to-b from-amber-300 to-orange-400 text-[#4c1130] ring-2 ring-amber-500'
                    : isPast
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-white text-slate-700'
                }`}
              >
                <div className="text-[11px] font-extrabold opacity-80">
                  {tier.label}
                </div>
                <div className="mt-1 flex items-center gap-1 font-display text-base font-bold tabular-nums">
                  <Coins className="h-4 w-4 text-amber-600" />
                  {tier.coins}
                </div>
                {tier.booster && (
                  <div className="mt-0.5 flex items-center gap-1 text-[10px] font-extrabold text-pink-700">
                    {tier.booster === 'hammer' && <Hammer className="h-3 w-3" />}
                    {tier.booster === 'colorSplash' && <Sparkles className="h-3 w-3" />}
                    {tier.booster === 'extraMoves' && <Plus className="h-3 w-3" />}
                    +{tier.boosterCount}
                  </div>
                )}
                {isPast && (
                  <div className="absolute right-1.5 top-1.5 rounded-full bg-emerald-500 p-0.5 text-white">
                    <Check className="h-2.5 w-2.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!claimable}
          onClick={onClaim}
          className={`candy-btn mt-5 w-full rounded-2xl py-3.5 font-display text-lg font-bold text-white shadow-lg ${
            claimable
              ? 'bg-gradient-to-b from-pink-500 to-rose-600 shadow-rose-900/20'
              : 'cursor-not-allowed bg-slate-300 text-slate-500 shadow-none'
          }`}
        >
          {claimable
            ? `Claim Day ${DAILY_REWARDS[currentIdx].day} Reward`
            : 'Already Claimed Today'}
        </button>
      </div>
    </div>
  );
};

interface LevelCompleteModalProps {
  level: LevelConfig;
  snapshot: GameStatsSnapshot;
  isLastLevel: boolean;
  onNext: () => void;
  onReplay: () => void;
  onLevels: () => void;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  level,
  snapshot,
  isLastLevel,
  onNext,
  onReplay,
  onLevels,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2d1022]/60 p-4 backdrop-blur-xs">
    <div className="animate-pop-in w-full max-w-sm rounded-[32px] bg-gradient-to-b from-white via-rose-50 to-amber-50 p-7 text-center shadow-2xl">
      <div className="text-xs font-extrabold uppercase tracking-wider text-rose-500">
        Level {level.id} · {level.title}
      </div>
      <h2 className="font-display mt-1 text-3xl font-bold text-[#4c1130]">
        {isLastLevel ? 'World Champion!' : 'Sweet Victory!'}
      </h2>

      {/* 3-Star display */}
      <div className="mt-5 flex items-center justify-center gap-3">
        {[1, 2, 3].map((n) => {
          const earned = n <= snapshot.starsEarned;
          return (
            <Star
              key={n}
              className={`${n === 2 ? 'h-14 w-14 -translate-y-2' : 'h-11 w-11'} ${
                earned
                  ? 'animate-star-pop fill-amber-400 text-amber-500 drop-shadow-md'
                  : 'fill-slate-200 text-slate-300'
              }`}
              style={{ animationDelay: `${n * 110}ms` }}
            />
          );
        })}
      </div>

      {/* Score & Coin Rewards */}
      <div className="mt-6 flex items-center justify-around rounded-2xl bg-white px-4 py-3.5 shadow-sm">
        <div>
          <div className="text-[11px] font-bold text-slate-500">Score</div>
          <div className="font-display text-2xl font-bold tabular-nums text-[#4c1130]">
            {snapshot.score.toLocaleString()}
          </div>
        </div>
        <div className="h-9 w-px bg-rose-100" />
        <div>
          <div className="text-[11px] font-bold text-slate-500">Coins Earned</div>
          <div className="font-display flex items-center justify-center gap-1 text-2xl font-bold tabular-nums text-amber-600">
            <Coins className="h-5 w-5" />
            +{snapshot.coinsEarned}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {!isLastLevel && (
          <button
            type="button"
            onClick={onNext}
            className="candy-btn shine-sheen flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 py-3.5 font-display text-lg font-bold text-white shadow-lg shadow-emerald-900/20"
          >
            <Play className="h-5 w-5 fill-current" />
            Next Level
          </button>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="candy-btn flex items-center justify-center gap-1.5 rounded-2xl bg-amber-400 py-3 font-display text-sm font-bold text-[#4c1130] shadow-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Replay
          </button>
          <button
            type="button"
            onClick={onLevels}
            className="candy-btn flex items-center justify-center gap-1.5 rounded-2xl bg-white py-3 font-display text-sm font-bold text-[#4c1130] shadow-sm"
          >
            <Map className="h-4 w-4 text-pink-600" />
            Levels
          </button>
        </div>
      </div>
    </div>
  </div>
);

interface GameOverModalProps {
  level: LevelConfig;
  snapshot: GameStatsSnapshot;
  coins: number;
  onRescueMoves: () => void;
  onRestart: () => void;
  onLevels: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  level,
  snapshot,
  coins,
  onRescueMoves,
  onRestart,
  onLevels,
}) => {
  const canAffordRescue = coins >= RESCUE_MOVES_COST;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2d1022]/60 p-4 backdrop-blur-xs">
      <div className="animate-pop-in w-full max-w-sm rounded-[32px] bg-gradient-to-b from-white to-rose-50 p-7 text-center shadow-2xl">
        <div className="text-xs font-extrabold uppercase tracking-wider text-rose-500">
          Level {level.id} · {level.title}
        </div>
        <h2 className="font-display mt-1 text-3xl font-bold text-[#4c1130]">
          Out of Moves
        </h2>
        <div className="mt-1 font-display text-lg font-bold tabular-nums text-slate-600">
          Score: {snapshot.score.toLocaleString()}
        </div>

        {/* Remaining objectives recap */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm">
          {snapshot.objectives.map((op, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <ObjectiveIcon kind={op.objective.kind} color={op.objective.color} size={24} />
              <span
                className={`text-sm font-extrabold tabular-nums ${
                  op.done ? 'text-emerald-600' : 'text-[#4c1130]'
                }`}
              >
                {op.done ? 'Done' : `${op.current}/${op.objective.target}`}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={!canAffordRescue}
            onClick={onRescueMoves}
            className={`candy-btn flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-display text-base font-bold text-white shadow-lg ${
              canAffordRescue
                ? 'bg-gradient-to-b from-amber-400 to-orange-500'
                : 'cursor-not-allowed bg-slate-300 text-slate-500 shadow-none'
            }`}
          >
            <Plus className="h-5 w-5" />
            <span>+5 Moves</span>
            <span className="ml-1 inline-flex items-center gap-1 text-sm">
              (<Coins className="h-3.5 w-3.5" /> {RESCUE_MOVES_COST})
            </span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="candy-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-pink-500 to-rose-600 py-3 font-display text-base font-bold text-white shadow-md"
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>

          <button
            type="button"
            onClick={onLevels}
            className="candy-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-2.5 font-display text-sm font-bold text-[#4c1130] shadow-sm"
          >
            <Map className="h-4 w-4 text-sky-600" />
            Back to Levels
          </button>
        </div>
      </div>
    </div>
  );
};
