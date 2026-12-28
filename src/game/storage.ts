import { BoosterInventory, SaveData, SettingsState } from './types';

const STORAGE_KEY = 'candy_blast_world_save_v1';

export interface DailyRewardTier {
  day: number;
  label: string;
  coins: number;
  booster?: keyof BoosterInventory;
  boosterCount?: number;
}

export const DAILY_REWARDS: DailyRewardTier[] = [
  { day: 1, label: 'Day 1', coins: 60 },
  { day: 2, label: 'Day 2', coins: 80, booster: 'hammer', boosterCount: 1 },
  { day: 3, label: 'Day 3', coins: 110 },
  { day: 4, label: 'Day 4', coins: 130, booster: 'colorSplash', boosterCount: 1 },
  { day: 5, label: 'Day 5', coins: 160, booster: 'extraMoves', boosterCount: 1 },
  { day: 6, label: 'Day 6', coins: 200, booster: 'hammer', boosterCount: 2 },
  { day: 7, label: 'Day 7', coins: 350, booster: 'colorSplash', boosterCount: 2 },
];

export const BOOSTER_COSTS: Record<keyof BoosterInventory, number> = {
  hammer: 80,
  colorSplash: 120,
  extraMoves: 100,
};

export const RESCUE_MOVES_COST = 120;

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    unlockedLevel: 1,
    coins: 200,
    totalScore: 0,
    bestScore: 0,
    boosters: {
      hammer: 2,
      colorSplash: 1,
      extraMoves: 1,
    },
    levels: {},
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      musicVolume: 0.35,
      reducedMotion: false,
    },
    dailyReward: {
      lastClaimDate: null,
      streakDay: 0,
    },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      version: 1,
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number'
          ? Math.max(1, Math.min(50, parsed.unlockedLevel))
          : 1,
      coins: typeof parsed.coins === 'number' ? Math.max(0, parsed.coins) : defaults.coins,
      totalScore: typeof parsed.totalScore === 'number' ? Math.max(0, parsed.totalScore) : 0,
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, parsed.bestScore) : 0,
      boosters: {
        hammer: parsed.boosters?.hammer ?? defaults.boosters.hammer,
        colorSplash: parsed.boosters?.colorSplash ?? defaults.boosters.colorSplash,
        extraMoves: parsed.boosters?.extraMoves ?? defaults.boosters.extraMoves,
      },
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      settings: {
        sfxEnabled: parsed.settings?.sfxEnabled ?? true,
        musicEnabled: parsed.settings?.musicEnabled ?? true,
        musicVolume:
          typeof parsed.settings?.musicVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.settings.musicVolume))
            : 0.35,
        reducedMotion: parsed.settings?.reducedMotion ?? false,
      },
      dailyReward: {
        lastClaimDate: parsed.dailyReward?.lastClaimDate ?? null,
        streakDay:
          typeof parsed.dailyReward?.streakDay === 'number'
            ? Math.max(0, Math.min(6, parsed.dailyReward.streakDay))
            : 0,
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canClaimDailyReward(save: SaveData): boolean {
  return save.dailyReward.lastClaimDate !== getTodayKey();
}

export function claimDailyReward(save: SaveData): { next: SaveData; reward: DailyRewardTier } {
  const today = getTodayKey();
  const idx = save.dailyReward.streakDay % DAILY_REWARDS.length;
  const reward = DAILY_REWARDS[idx];
  const nextBoosters: BoosterInventory = { ...save.boosters };
  if (reward.booster && reward.boosterCount) {
    nextBoosters[reward.booster] = (nextBoosters[reward.booster] ?? 0) + reward.boosterCount;
  }
  const next: SaveData = {
    ...save,
    coins: save.coins + reward.coins,
    boosters: nextBoosters,
    dailyReward: {
      lastClaimDate: today,
      streakDay: (idx + 1) % DAILY_REWARDS.length,
    },
  };
  persistSave(next);
  return { next, reward };
}

export function recordLevelCompletion(
  save: SaveData,
  levelId: number,
  score: number,
  stars: number,
  coinsEarned: number
): SaveData {
  const prev = save.levels[levelId] ?? { stars: 0, highScore: 0, completed: false };
  const updatedLevel = {
    stars: Math.max(prev.stars, stars),
    highScore: Math.max(prev.highScore, score),
    completed: true,
  };
  const next: SaveData = {
    ...save,
    unlockedLevel: Math.max(save.unlockedLevel, Math.min(50, levelId + 1)),
    coins: save.coins + coinsEarned,
    totalScore: save.totalScore + Math.max(0, score - prev.highScore),
    bestScore: Math.max(save.bestScore, score),
    levels: {
      ...save.levels,
      [levelId]: updatedLevel,
    },
  };
  persistSave(next);
  return next;
}

export function updateSettings(save: SaveData, patch: Partial<SettingsState>): SaveData {
  const next: SaveData = {
    ...save,
    settings: { ...save.settings, ...patch },
  };
  persistSave(next);
  return next;
}

export function getTotalStars(save: SaveData): number {
  return Object.values(save.levels).reduce((acc, lvl) => acc + (lvl?.stars ?? 0), 0);
}
