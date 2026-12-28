export const GRID_SIZE = 9;

export type CandyColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';

export const ALL_COLORS: CandyColor[] = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
];

export type SpecialType = 'none' | 'striped-h' | 'striped-v' | 'bomb' | 'rainbow';

export interface Candy {
  id: number;
  color: CandyColor;
  special: SpecialType;
  /** Visual grid row (animated smoothly toward logical row) */
  vy: number;
  /** Visual grid col (animated smoothly toward logical col) */
  vx: number;
  /** Scale for pop/spawn/pulse */
  scale: number;
  /** Opacity for fade out */
  alpha: number;
  /** Subtle wobble phase offset */
  phase: number;
  /** Flash intensity (0..1) */
  flash: number;
}

export interface Cell {
  row: number;
  col: number;
  /** 0 = normal, 1 = thin jelly, 2 = thick double jelly */
  jelly: number;
  /** True if blocked by destructible chocolate */
  chocolate: boolean;
  /** Current candy (null when empty or chocolate) */
  candy: Candy | null;
}

export interface Coord {
  row: number;
  col: number;
}

export type ObjectiveKind =
  | 'color'
  | 'jelly'
  | 'chocolate'
  | 'special'
  | 'score';

export interface LevelObjective {
  kind: ObjectiveKind;
  color?: CandyColor;
  target: number;
  label: string;
}

export interface WorldInfo {
  id: number;
  name: string;
  range: [number, number];
  accent: string;
  bgTint: string;
  subtitle: string;
}

export interface LevelConfig {
  id: number;
  worldId: number;
  title: string;
  moves: number;
  colors: CandyColor[];
  starThresholds: [number, number, number];
  objectives: LevelObjective[];
  jellyMap: number[][];
  chocolateMap: boolean[][];
  coinReward: number;
}

export type BoosterType = 'hammer' | 'colorSplash' | 'extraMoves';

export interface BoosterInventory {
  hammer: number;
  colorSplash: number;
  extraMoves: number;
}

export interface LevelProgress {
  stars: number;
  highScore: number;
  completed: boolean;
}

export interface SettingsState {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  reducedMotion: boolean;
}

export interface DailyRewardState {
  lastClaimDate: string | null;
  streakDay: number; // 0..6 index
}

export interface SaveData {
  version: number;
  unlockedLevel: number; // 1..50
  coins: number;
  totalScore: number;
  bestScore: number;
  boosters: BoosterInventory;
  levels: Record<number, LevelProgress>;
  settings: SettingsState;
  dailyReward: DailyRewardState;
}

export type ScreenName =
  | 'loading'
  | 'home'
  | 'levels'
  | 'playing';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: 'circle' | 'star' | 'shard' | 'ring';
  rotation: number;
  vRot: number;
}

export interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
  kind: 'stripe' | 'lightning' | 'wave';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface MatchGroup {
  cells: Coord[];
  color: CandyColor;
  spawnSpecial: SpecialType;
  spawnAt: Coord;
}

export interface ObjectiveProgress {
  objective: LevelObjective;
  current: number;
  done: boolean;
}

export interface GameStatsSnapshot {
  levelId: number;
  score: number;
  movesLeft: number;
  combo: number;
  maxCombo: number;
  starsEarned: number;
  objectives: ObjectiveProgress[];
  status: 'playing' | 'won' | 'lost';
  coinsEarned: number;
  activeBooster: BoosterType | null;
  bonusMovesAdded: number;
}
