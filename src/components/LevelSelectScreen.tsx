import React, { useMemo, useState } from 'react';
import { ArrowLeft, Coins, Lock, Star } from 'lucide-react';
import mapBg from '../assets/images/candy_map_bg_1798469398042.jpg';
import { LEVELS, WORLDS } from '../game/levels';
import { getTotalStars } from '../game/storage';
import { SaveData } from '../game/types';
import { ObjectiveIcon } from './CandyIcon';

interface LevelSelectScreenProps {
  save: SaveData;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export const LevelSelectScreen: React.FC<LevelSelectScreenProps> = ({
  save,
  onSelectLevel,
  onBack,
}) => {
  const initialWorld = Math.min(5, Math.max(1, Math.ceil(save.unlockedLevel / 10)));
  const [activeWorld, setActiveWorld] = useState<number>(initialWorld);
  const totalStars = useMemo(() => getTotalStars(save), [save]);
  const completedCount = useMemo(
    () => Object.values(save.levels).filter((l) => l?.completed).length,
    [save]
  );

  const worldInfo = WORLDS.find((w) => w.id === activeWorld) ?? WORLDS[0];
  const worldLevels = useMemo(
    () => LEVELS.filter((l) => l.worldId === activeWorld),
    [activeWorld]
  );

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      {/* Generated Candy World Map Panorama Background */}
      <img
        src={mapBg}
        alt="Candy Blast World map landscape"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2d1022]/55 via-[#fff5f7]/65 to-[#fff5f7]/88 backdrop-blur-[1.5px]" />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="candy-btn flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 text-[#4c1130] shadow-md"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-2xl font-bold text-white drop-shadow-sm sm:text-3xl">
            Levels
          </h1>
        </div>

        <div className="flex items-center gap-4 rounded-2xl bg-white/92 px-4 py-2 text-sm font-extrabold text-[#4c1130] shadow-md">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
            {totalStars}/150
          </span>
          <span aria-hidden="true" className="text-rose-200">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Coins className="h-4 w-4 text-amber-500" />
            {save.coins}
          </span>
        </div>
      </header>

      {/* World Selector Segmented Tabs */}
      <div className="relative z-10 px-4 sm:px-6">
        <div className="candy-scroll mx-auto flex max-w-4xl items-center gap-2 overflow-x-auto pb-2">
          {WORLDS.map((w) => {
            const selected = w.id === activeWorld;
            const worldStars = LEVELS.filter((l) => l.worldId === w.id).reduce(
              (acc, l) => acc + (save.levels[l.id]?.stars ?? 0),
              0
            );
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setActiveWorld(w.id)}
                className={`candy-btn flex shrink-0 flex-col items-start rounded-2xl px-4 py-2 text-left whitespace-nowrap shadow-sm ${
                  selected
                    ? 'bg-gradient-to-b from-pink-500 to-rose-600 text-white shadow-md'
                    : 'bg-white/90 text-[#4c1130] hover:bg-white'
                }`}
              >
                <span className="font-display text-sm font-bold leading-tight">
                  {w.name}
                </span>
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    selected ? 'text-pink-100' : 'text-slate-500'
                  }`}
                >
                  Levels {w.range[0]}–{w.range[1]} · {worldStars}/30 ★
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active World Grid */}
      <main className="candy-scroll relative z-10 flex-1 overflow-y-auto px-4 pb-8 pt-3 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 text-[#4c1130]">
            <div>
              <h2 className="font-display text-xl font-bold sm:text-2xl">
                {worldInfo.name}
              </h2>
              <p className="text-xs font-semibold text-rose-900/75 sm:text-sm">
                {worldInfo.subtitle}
              </p>
            </div>
            <div className="text-xs font-bold tabular-nums text-rose-900/80">
              {completedCount} of 50 levels completed
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {worldLevels.map((lvl) => {
              const prog = save.levels[lvl.id];
              const unlocked = lvl.id <= save.unlockedLevel;
              const stars = prog?.stars ?? 0;
              const isCurrent = lvl.id === save.unlockedLevel && !prog?.completed;
              const mainObj = lvl.objectives[0];

              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectLevel(lvl.id)}
                  className={`candy-btn relative flex min-h-[132px] flex-col items-center justify-between rounded-3xl p-3.5 text-center shadow-md ${
                    unlocked
                      ? isCurrent
                        ? 'bg-gradient-to-b from-amber-300 via-amber-200 to-white ring-3 ring-pink-500'
                        : 'bg-white/95 hover:bg-white'
                      : 'cursor-not-allowed bg-white/55 opacity-75'
                  }`}
                >
                  {/* Number & Icon */}
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`font-display text-lg font-bold tabular-nums ${
                        unlocked ? 'text-[#4c1130]' : 'text-slate-500'
                      }`}
                    >
                      {lvl.id}
                    </span>
                    {unlocked ? (
                      <ObjectiveIcon
                        kind={mainObj.kind}
                        color={mainObj.color}
                        size={22}
                      />
                    ) : (
                      <Lock className="h-4 w-4 text-slate-400" />
                    )}
                  </div>

                  {/* Level Title */}
                  <div className="my-1 w-full truncate text-xs font-bold text-rose-900/85">
                    {lvl.title}
                  </div>

                  {/* Stars Row */}
                  <div className="flex items-center justify-center gap-0.5">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className={`h-4 w-4 ${
                          n <= stars
                            ? 'fill-amber-400 text-amber-500'
                            : 'fill-slate-200 text-slate-300'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Best Score or Locked hint */}
                  <div className="mt-1 text-[10px] font-bold tabular-nums text-slate-500">
                    {prog?.highScore
                      ? `Best ${prog.highScore.toLocaleString()}`
                      : unlocked
                      ? `${lvl.moves} moves`
                      : `Clear Lv ${lvl.id - 1}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};
