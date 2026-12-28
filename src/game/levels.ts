import {
  ALL_COLORS,
  CandyColor,
  GRID_SIZE,
  LevelConfig,
  LevelObjective,
  WorldInfo,
} from './types';

export const WORLDS: WorldInfo[] = [
  {
    id: 1,
    name: 'Sugar Meadow',
    range: [1, 10],
    accent: '#16a34a',
    bgTint: 'from-emerald-100/90 to-lime-50/90',
    subtitle: 'Sweet beginnings & sunny matches',
  },
  {
    id: 2,
    name: 'Berry Bay',
    range: [11, 20],
    accent: '#0284c7',
    bgTint: 'from-sky-100/90 to-cyan-50/90',
    subtitle: 'Jelly ripples & crisp chocolate bars',
  },
  {
    id: 3,
    name: 'Lemon Peaks',
    range: [21, 30],
    accent: '#d97706',
    bgTint: 'from-amber-100/90 to-yellow-50/90',
    subtitle: 'Double jelly & high-combo climbs',
  },
  {
    id: 4,
    name: 'Cocoa Caverns',
    range: [31, 40],
    accent: '#92400e',
    bgTint: 'from-orange-100/90 to-amber-50/90',
    subtitle: 'Rich truffle blocks & bold targets',
  },
  {
    id: 5,
    name: 'Rainbow Citadel',
    range: [41, 50],
    accent: '#db2777',
    bgTint: 'from-pink-100/90 to-fuchsia-50/90',
    subtitle: 'Grand royal candy challenges',
  },
];

function emptyJelly(): number[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
}

function emptyChoc(): boolean[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
}

function countJellyCells(map: number[][]): number {
  let total = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (map[r][c] > 0) total++;
    }
  }
  return total;
}

function countChocCells(map: boolean[][]): number {
  let total = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (map[r][c]) total++;
    }
  }
  return total;
}

function applyJellyPattern(pattern: number, layer: 1 | 2): number[][] {
  const m = emptyJelly();
  const put = (r: number, c: number, val = layer) => {
    if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
      m[r][c] = Math.max(m[r][c], val);
    }
  };

  switch (pattern % 10) {
    case 0: // Center 3x3 patch
      for (let r = 3; r <= 5; r++)
        for (let c = 3; c <= 5; c++) put(r, c, layer);
      break;
    case 1: // Cross stripe
      for (let i = 2; i <= 6; i++) {
        put(4, i, layer);
        put(i, 4, layer);
      }
      break;
    case 2: // Checkerboard center 5x5
      for (let r = 2; r <= 6; r++)
        for (let c = 2; c <= 6; c++)
          if ((r + c) % 2 === 0) put(r, c, layer);
      break;
    case 3: // Four corner diamonds
      for (const [br, bc] of [
        [2, 2],
        [2, 6],
        [6, 2],
        [6, 6],
      ]) {
        put(br, bc, layer);
        put(br - 1, bc, 1);
        put(br + 1, bc, 1);
        put(br, bc - 1, 1);
        put(br, bc + 1, 1);
      }
      break;
    case 4: // Twin horizontal rows
      for (let c = 1; c <= 7; c++) {
        put(3, c, layer);
        put(5, c, layer);
      }
      break;
    case 5: // Heart-ish frosted ring
      for (let r = 2; r <= 6; r++) {
        for (let c = 2; c <= 6; c++) {
          if (r === 2 || r === 6 || c === 2 || c === 6) put(r, c, layer);
        }
      }
      break;
    case 6: // Diagonal ribbons
      for (let i = 1; i <= 7; i++) {
        put(i, i, layer);
        put(i, 8 - i, layer);
      }
      break;
    case 7: // Twin vertical towers
      for (let r = 1; r <= 7; r++) {
        put(r, 2, layer);
        put(r, 6, layer);
      }
      break;
    case 8: // Diamond core with double center
      for (let r = 1; r <= 7; r++) {
        for (let c = 1; c <= 7; c++) {
          const d = Math.abs(r - 4) + Math.abs(c - 4);
          if (d <= 3) put(r, c, d <= 1 ? 2 : 1);
        }
      }
      break;
    case 9: // Royal frame
      for (let r = 1; r <= 7; r++) {
        for (let c = 1; c <= 7; c++) {
          if (r === 1 || r === 7 || c === 1 || c === 7 || (r === 4 && c === 4)) {
            put(r, c, layer);
          }
        }
      }
      break;
  }
  return m;
}

function applyChocPattern(pattern: number, density: 1 | 2 | 3): boolean[][] {
  const m = emptyChoc();
  const put = (r: number, c: number) => {
    if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
      m[r][c] = true;
    }
  };

  switch (pattern % 8) {
    case 0: // Two small side bars
      put(4, 1);
      put(4, 7);
      if (density >= 2) {
        put(3, 1);
        put(5, 7);
      }
      if (density >= 3) {
        put(5, 1);
        put(3, 7);
      }
      break;
    case 1: // Bottom shelf
      for (let c = 2; c <= 6; c += density === 1 ? 2 : 1) put(7, c);
      if (density >= 3) {
        put(6, 3);
        put(6, 5);
      }
      break;
    case 2: // Four corner blocks
      put(1, 1);
      put(1, 7);
      put(7, 1);
      put(7, 7);
      if (density >= 2) {
        put(1, 2);
        put(7, 6);
      }
      if (density >= 3) {
        put(2, 1);
        put(6, 7);
      }
      break;
    case 3: // Center pillars
      put(3, 2);
      put(5, 2);
      put(3, 6);
      put(5, 6);
      if (density >= 2) {
        put(4, 2);
        put(4, 6);
      }
      if (density >= 3) {
        put(2, 4);
        put(6, 4);
      }
      break;
    case 4: // Diagonal steps
      put(2, 2);
      put(3, 3);
      put(5, 5);
      put(6, 6);
      if (density >= 2) {
        put(2, 6);
        put(6, 2);
      }
      if (density >= 3) {
        put(3, 5);
        put(5, 3);
      }
      break;
    case 5: // Mid gates
      for (let c = 0; c <= 2; c++) put(4, c);
      for (let c = 6; c <= 8; c++) put(4, c);
      if (density >= 2) {
        put(2, 4);
        put(6, 4);
      }
      if (density >= 3) {
        put(3, 4);
        put(5, 4);
      }
      break;
    case 6: // Twin truffle squares
      for (let r = 1; r <= 2; r++)
        for (let c = 1; c <= 2; c++) put(r, c);
      if (density >= 2) {
        for (let r = 6; r <= 7; r++)
          for (let c = 6; c <= 7; c++) put(r, c);
      }
      if (density >= 3) {
        put(1, 7);
        put(7, 1);
      }
      break;
    case 7: // Royal perimeter chunks
      put(0, 3);
      put(0, 5);
      put(8, 3);
      put(8, 5);
      if (density >= 2) {
        put(3, 0);
        put(5, 0);
        put(3, 8);
        put(5, 8);
      }
      if (density >= 3) {
        put(4, 3);
        put(4, 5);
      }
      break;
  }
  return m;
}

const COLOR_LABEL: Record<CandyColor, string> = {
  red: 'Red',
  blue: 'Blue',
  green: 'Green',
  yellow: 'Yellow',
  purple: 'Purple',
  orange: 'Orange',
};

const LEVEL_TITLES: string[] = [
  'First Taste', 'Berry Pop', 'Minty Breeze', 'Frosted Square', 'Golden Swirl',
  'Ribbon Row', 'Sunny Patch', 'Sugar Rush', 'Sparkle Cross', 'Meadow Crown',
  'Splash Pier', 'Blueberry Reef', 'Jelly Cove', 'Cocoa Drift', 'Tidal Match',
  'Starlight Bay', 'Lagoon Twist', 'Sweet Anchor', 'Caramel Tide', 'Bay Champion',
  'Citrus Climb', 'Tart Summit', 'Double Frost', 'Sunbeam Ridge', 'Zesty Cascade',
  'Crystal Crest', 'Honey Slope', 'Prism Pass', 'Fizzing Trail', 'Peak Master',
  'Truffle Gate', 'Fudge Hollow', 'Mousse Vault', 'Ganache Arch', 'Toffee Bridge',
  'Nutmeg Keep', 'Roasted Spire', 'Bittersweet Ring', 'Cocoa Fortress', 'Cavern Lord',
  'Prism Entry', 'Spectrum Lane', 'Opal Courtyard', 'Aurora Hall', 'Candy Spire',
  'Starlit Gallery', 'Royal Mosaic', 'Sugar Throne', 'Rainbow Vault', 'Grand Finale',
];

function buildLevel(id: number): LevelConfig {
  const worldId = Math.ceil(id / 10);
  // First 6 levels use 5 colors so matches feel super breezy & rewarding; after that 6 colors!
  const colors: CandyColor[] = id <= 6 ? ALL_COLORS.slice(0, 5) : ALL_COLORS.slice(0, 6);
  const title = LEVEL_TITLES[id - 1] ?? `Level ${id}`;

  let jellyMap = emptyJelly();
  let chocolateMap = emptyChoc();
  const objectives: LevelObjective[] = [];
  let moves = 26;

  // Curated iconic opening levels (1..6) for immediate fun & clarity
  if (id === 1) {
    moves = 22;
    objectives.push({
      kind: 'color',
      color: 'red',
      target: 30,
      label: 'Red',
    });
  } else if (id === 2) {
    moves = 22;
    objectives.push({
      kind: 'score',
      target: 4500,
      label: 'Score',
    });
  } else if (id === 3) {
    moves = 24;
    jellyMap = applyJellyPattern(0, 1);
    objectives.push({
      kind: 'jelly',
      target: countJellyCells(jellyMap),
      label: 'Jelly',
    });
  } else if (id === 4) {
    moves = 24;
    objectives.push({
      kind: 'color',
      color: 'blue',
      target: 28,
      label: 'Blue',
    });
    objectives.push({
      kind: 'color',
      color: 'yellow',
      target: 24,
      label: 'Yellow',
    });
  } else if (id === 5) {
    moves = 25;
    objectives.push({
      kind: 'special',
      target: 2,
      label: 'Specials',
    });
    objectives.push({
      kind: 'score',
      target: 6500,
      label: 'Score',
    });
  } else if (id === 6) {
    moves = 26;
    chocolateMap = applyChocPattern(0, 1);
    // Make sure no chocolate overlaps nothing — standalone clean blocks
    objectives.push({
      kind: 'chocolate',
      target: countChocCells(chocolateMap),
      label: 'Chocolate',
    });
    objectives.push({
      kind: 'color',
      color: 'green',
      target: 26,
      label: 'Green',
    });
  } else {
    // Rich algorithmic progression for Levels 7..50
    const tier = Math.floor((id - 1) / 10); // 0..4
    const archetype = id % 5;
    const primaryColor = colors[(id * 2) % colors.length];
    const secondaryColor = colors[(id * 2 + 3) % colors.length];
    const baseMoves = Math.max(18, 28 - Math.floor(id / 12) + (id % 3 === 0 ? 2 : 0));

    if (archetype === 1) {
      // Color Collector + optional score / special
      const cTarget = 26 + tier * 6 + (id % 4) * 2;
      objectives.push({
        kind: 'color',
        color: primaryColor,
        target: cTarget,
        label: COLOR_LABEL[primaryColor],
      });
      if (id >= 16) {
        const sTarget = 18 + tier * 5;
        objectives.push({
          kind: 'color',
          color: secondaryColor,
          target: sTarget,
          label: COLOR_LABEL[secondaryColor],
        });
      }
      moves = baseMoves + (objectives.length === 2 ? 2 : 0);
    } else if (archetype === 2) {
      // Jelly Crusher
      const layer: 1 | 2 = id >= 21 ? 2 : 1;
      jellyMap = applyJellyPattern(id, layer);
      objectives.push({
        kind: 'jelly',
        target: countJellyCells(jellyMap),
        label: 'Jelly',
      });
      if (id >= 32) {
        objectives.push({
          kind: 'special',
          target: 2 + Math.floor((id - 30) / 10),
          label: 'Specials',
        });
      }
      moves = baseMoves + (layer === 2 ? 5 : 2);
    } else if (archetype === 3) {
      // Chocolate Breaker
      const density: 1 | 2 | 3 = id < 18 ? 1 : id < 34 ? 2 : 3;
      chocolateMap = applyChocPattern(id, density);
      objectives.push({
        kind: 'chocolate',
        target: countChocCells(chocolateMap),
        label: 'Chocolate',
      });
      objectives.push({
        kind: 'color',
        color: primaryColor,
        target: 22 + tier * 5,
        label: COLOR_LABEL[primaryColor],
      });
      moves = baseMoves + density * 2;
    } else if (archetype === 4) {
      // Special Master + Score
      const specialsNeeded = Math.min(6, 2 + Math.floor(id / 12));
      objectives.push({
        kind: 'special',
        target: specialsNeeded,
        label: 'Specials',
      });
      objectives.push({
        kind: 'score',
        target: 7000 + id * 320,
        label: 'Score',
      });
      moves = baseMoves + 2;
    } else {
      // Milestone Mix (every 5th / 10th level!)
      const isBoss = id % 10 === 0;
      const layer: 1 | 2 = id >= 20 ? 2 : 1;
      jellyMap = applyJellyPattern(id + 3, layer);
      chocolateMap = applyChocPattern(id + 1, isBoss ? 3 : 2);
      // Ensure chocolate cells never sit on jelly cells
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (chocolateMap[r][c]) jellyMap[r][c] = 0;
        }
      }
      const jCount = countJellyCells(jellyMap);
      const cCount = countChocCells(chocolateMap);
      if (jCount > 0) {
        objectives.push({ kind: 'jelly', target: jCount, label: 'Jelly' });
      }
      if (cCount > 0) {
        objectives.push({
          kind: 'chocolate',
          target: cCount,
          label: 'Chocolate',
        });
      }
      if (isBoss) {
        objectives.push({
          kind: 'special',
          target: Math.min(5, 2 + tier),
          label: 'Specials',
        });
      }
      moves = baseMoves + (isBoss ? 8 : 5);
    }

    // Special polish for Grand Finale Level 50
    if (id === 50) {
      jellyMap = applyJellyPattern(8, 2);
      chocolateMap = applyChocPattern(7, 2);
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (chocolateMap[r][c]) jellyMap[r][c] = 0;
        }
      }
      objectives.length = 0;
      objectives.push(
        { kind: 'jelly', target: countJellyCells(jellyMap), label: 'Jelly' },
        {
          kind: 'chocolate',
          target: countChocCells(chocolateMap),
          label: 'Chocolate',
        },
        { kind: 'special', target: 5, label: 'Specials' }
      );
      moves = 34;
    }
  }

  // Calibrate star score thresholds cleanly around the target & moves
  const baseScoreGoal = Math.max(
    4000,
    Math.round((2800 + id * 320 + moves * 140) / 100) * 100
  );
  const scoreObj = objectives.find((o) => o.kind === 'score');
  const s1 = scoreObj ? scoreObj.target : baseScoreGoal;
  const s2 = Math.round((s1 * 1.45) / 100) * 100;
  const s3 = Math.round((s1 * 2.0) / 100) * 100;

  return {
    id,
    worldId,
    title,
    moves,
    colors,
    starThresholds: [s1, s2, s3],
    objectives,
    jellyMap,
    chocolateMap,
    coinReward: 40 + worldId * 15 + (id % 10 === 0 ? 60 : id % 5 === 0 ? 25 : 0),
  };
}

export const LEVELS: LevelConfig[] = Array.from({ length: 50 }, (_, idx) =>
  buildLevel(idx + 1)
);

export function getLevelConfig(id: number): LevelConfig {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, id - 1))];
}

export function getWorldForLevel(id: number): WorldInfo {
  const worldId = Math.ceil(id / 10);
  return WORLDS[Math.max(0, Math.min(WORLDS.length - 1, worldId - 1))];
}
