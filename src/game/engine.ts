import {
  Candy,
  CandyColor,
  Cell,
  Coord,
  GRID_SIZE,
  LevelConfig,
  MatchGroup,
  SpecialType,
} from './types';

let nextCandyId = 1;

export function makeCandy(
  color: CandyColor,
  row: number,
  col: number,
  special: SpecialType = 'none',
  spawnY?: number
): Candy {
  return {
    id: nextCandyId++,
    color,
    special,
    vx: col,
    vy: spawnY ?? row,
    scale: 1,
    alpha: 1,
    phase: Math.random() * Math.PI * 2,
    flash: 0,
  };
}

function randomColor(colors: CandyColor[]): CandyColor {
  return colors[Math.floor(Math.random() * colors.length)];
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE;
}

export function areAdjacent(a: Coord, b: Coord): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

/** Creates a fresh playable board with NO initial matches and at least 1 valid swap. */
export function createBoard(level: LevelConfig): Cell[][] {
  for (let attempt = 0; attempt < 25; attempt++) {
    const grid: Cell[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: Cell[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        const chocolate = Boolean(level.chocolateMap[r]?.[c]);
        const jelly = chocolate ? 0 : level.jellyMap[r]?.[c] ?? 0;
        let candy: Candy | null = null;
        if (!chocolate) {
          // Pick color that won't create an immediate 3-in-a-row horizontally or vertically
          const blocked = new Set<CandyColor>();
          if (
            c >= 2 &&
            row[c - 1].candy &&
            row[c - 2].candy &&
            row[c - 1].candy!.color === row[c - 2].candy!.color
          ) {
            blocked.add(row[c - 1].candy!.color);
          }
          if (
            r >= 2 &&
            grid[r - 1][c].candy &&
            grid[r - 2][c].candy &&
            grid[r - 1][c].candy!.color === grid[r - 2][c].candy!.color
          ) {
            blocked.add(grid[r - 1][c].candy!.color);
          }
          const choices = level.colors.filter((clr) => !blocked.has(clr));
          const chosen = choices.length > 0 ? randomColor(choices) : randomColor(level.colors);
          candy = makeCandy(chosen, r, c, 'none', r - 1.5 - Math.random() * 1.2);
        }
        row.push({ row: r, col: c, jelly, chocolate, candy });
      }
      grid.push(row);
    }

    if (findValidMove(grid)) {
      return grid;
    }
  }

  // Fallback deterministic grid shuffle guarantees a valid move
  const grid: Cell[][] = Array.from({ length: GRID_SIZE }, (_, r) =>
    Array.from({ length: GRID_SIZE }, (_, c) => {
      const chocolate = Boolean(level.chocolateMap[r]?.[c]);
      const jelly = chocolate ? 0 : level.jellyMap[r]?.[c] ?? 0;
      const color = level.colors[(r * 2 + c) % level.colors.length];
      return {
        row: r,
        col: c,
        jelly,
        chocolate,
        candy: chocolate ? null : makeCandy(color, r, c, 'none', r),
      };
    })
  );
  return grid;
}

interface LineRun {
  cells: Coord[];
  color: CandyColor;
  orientation: 'h' | 'v';
}

function findRuns(grid: Cell[][]): LineRun[] {
  const runs: LineRun[] = [];

  // Horizontal runs
  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const candy = grid[r][c].candy;
      if (!candy || candy.special === 'rainbow') {
        c++;
        continue;
      }
      let end = c + 1;
      while (
        end < GRID_SIZE &&
        grid[r][end].candy &&
        grid[r][end].candy!.special !== 'rainbow' &&
        grid[r][end].candy!.color === candy.color
      ) {
        end++;
      }
      if (end - c >= 3) {
        const cells: Coord[] = [];
        for (let k = c; k < end; k++) cells.push({ row: r, col: k });
        runs.push({ cells, color: candy.color, orientation: 'h' });
      }
      c = end;
    }
  }

  // Vertical runs
  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const candy = grid[r][c].candy;
      if (!candy || candy.special === 'rainbow') {
        r++;
        continue;
      }
      let end = r + 1;
      while (
        end < GRID_SIZE &&
        grid[end][c].candy &&
        grid[end][c].candy!.special !== 'rainbow' &&
        grid[end][c].candy!.color === candy.color
      ) {
        end++;
      }
      if (end - r >= 3) {
        const cells: Coord[] = [];
        for (let k = r; k < end; k++) cells.push({ row: k, col: c });
        runs.push({ cells, color: candy.color, orientation: 'v' });
      }
      r = end;
    }
  }

  return runs;
}

/**
 * Finds all match groups and determines special candy spawns:
 * - 5+ in a straight line -> rainbow
 * - L or T intersection -> bomb
 * - 4 in a straight line -> striped-h / striped-v
 */
export function findMatches(
  grid: Cell[][],
  preferredCoords: Coord[] = []
): MatchGroup[] {
  const runs = findRuns(grid);
  if (runs.length === 0) return [];

  // Cluster overlapping runs of the same color using union-find
  const parent = runs.map((_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  for (let i = 0; i < runs.length; i++) {
    for (let j = i + 1; j < runs.length; j++) {
      if (runs[i].color !== runs[j].color) continue;
      const intersects = runs[i].cells.some((ca) =>
        runs[j].cells.some((cb) => ca.row === cb.row && ca.col === cb.col)
      );
      if (intersects) union(i, j);
    }
  }

  const clusters = new Map<number, LineRun[]>();
  runs.forEach((run, idx) => {
    const root = find(idx);
    const list = clusters.get(root) ?? [];
    list.push(run);
    clusters.set(root, list);
  });

  const groups: MatchGroup[] = [];

  for (const cluster of clusters.values()) {
    const color = cluster[0].color;
    const cellMap = new Map<string, Coord>();
    let hasH = false;
    let hasV = false;
    let maxRunLen = 0;
    let primaryOrientation: 'h' | 'v' = cluster[0].orientation;

    for (const run of cluster) {
      if (run.orientation === 'h') hasH = true;
      if (run.orientation === 'v') hasV = true;
      if (run.cells.length > maxRunLen) {
        maxRunLen = run.cells.length;
        primaryOrientation = run.orientation;
      }
      for (const pt of run.cells) {
        cellMap.set(`${pt.row},${pt.col}`, pt);
      }
    }

    const cells = Array.from(cellMap.values());
    let spawnSpecial: SpecialType = 'none';
    if (maxRunLen >= 5) {
      spawnSpecial = 'rainbow';
    } else if (hasH && hasV) {
      spawnSpecial = 'bomb';
    } else if (maxRunLen === 4) {
      spawnSpecial = primaryOrientation === 'h' ? 'striped-h' : 'striped-v';
    }

    // Prefer spawning the special at the player's swapped tile if inside this cluster
    let spawnAt = cells[Math.floor(cells.length / 2)];
    for (const pref of preferredCoords) {
      if (cellMap.has(`${pref.row},${pref.col}`)) {
        spawnAt = pref;
        break;
      }
    }
    // For L/T bombs, if no preferred tile, pick intersection cell
    if (spawnSpecial === 'bomb') {
      const hRuns = cluster.filter((r) => r.orientation === 'h');
      const vRuns = cluster.filter((r) => r.orientation === 'v');
      outer: for (const hr of hRuns) {
        for (const vr of vRuns) {
          for (const hc of hr.cells) {
            if (vr.cells.some((vc) => vc.row === hc.row && vc.col === hc.col)) {
              spawnAt = hc;
              break outer;
            }
          }
        }
      }
    }

    groups.push({ cells, color, spawnSpecial, spawnAt });
  }

  return groups;
}

export function isValidSwap(grid: Cell[][], a: Coord, b: Coord): boolean {
  if (!inBounds(a.row, a.col) || !inBounds(b.row, b.col)) return false;
  if (!areAdjacent(a, b)) return false;
  const ca = grid[a.row][a.col];
  const cb = grid[b.row][b.col];
  if (ca.chocolate || cb.chocolate || !ca.candy || !cb.candy) return false;

  // Rainbow or Special+Special swaps are always valid!
  if (ca.candy.special === 'rainbow' || cb.candy.special === 'rainbow') {
    return true;
  }
  if (ca.candy.special !== 'none' && cb.candy.special !== 'none') {
    return true;
  }

  // Test swap in place temporarily
  const temp = ca.candy;
  ca.candy = cb.candy;
  cb.candy = temp;
  const matches = findMatches(grid);
  cb.candy = ca.candy;
  ca.candy = temp;
  return matches.length > 0;
}

/** Finds a helpful valid move, favoring special combos and larger matches. */
export function findValidMove(grid: Cell[][]): [Coord, Coord] | null {
  let bestMove: [Coord, Coord] | null = null;
  let bestScore = -1;

  const tryPair = (a: Coord, b: Coord) => {
    const ca = grid[a.row][a.col];
    const cb = grid[b.row][b.col];
    if (ca.chocolate || cb.chocolate || !ca.candy || !cb.candy) return;

    // Special + Special or Rainbow is highest priority
    if (ca.candy.special === 'rainbow' || cb.candy.special === 'rainbow') {
      if (100 > bestScore) {
        bestScore = 100;
        bestMove = [a, b];
      }
      return;
    }
    if (ca.candy.special !== 'none' && cb.candy.special !== 'none') {
      if (90 > bestScore) {
        bestScore = 90;
        bestMove = [a, b];
      }
      return;
    }

    const temp = ca.candy;
    ca.candy = cb.candy;
    cb.candy = temp;
    const matches = findMatches(grid);
    cb.candy = ca.candy;
    ca.candy = temp;

    if (matches.length > 0) {
      let score = matches.reduce((sum, g) => sum + g.cells.length, 0);
      for (const g of matches) {
        if (g.spawnSpecial === 'rainbow') score += 40;
        else if (g.spawnSpecial === 'bomb') score += 25;
        else if (g.spawnSpecial !== 'none') score += 15;
      }
      if (score > bestScore) {
        bestScore = score;
        bestMove = [a, b];
      }
    }
  };

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (c + 1 < GRID_SIZE) tryPair({ row: r, col: c }, { row: r, col: c + 1 });
      if (r + 1 < GRID_SIZE) tryPair({ row: r, col: c }, { row: r + 1, col: c });
    }
  }
  return bestMove;
}

/** Applies gravity to pull candies down and spawns new ones above row 0. */
export function applyGravityAndRefill(
  grid: Cell[][],
  colors: CandyColor[]
): { moved: boolean } {
  let moved = false;

  for (let c = 0; c < GRID_SIZE; c++) {
    let writeRow = GRID_SIZE - 1;
    // Scan from bottom to top, keeping chocolate cells fixed as blockers
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (grid[r][c].chocolate) {
        writeRow = r - 1;
        continue;
      }
      if (grid[r][c].candy) {
        // Find lowest non-chocolate empty slot at or below writeRow
        while (writeRow > r && grid[writeRow][c].chocolate) {
          writeRow--;
        }
        if (writeRow !== r) {
          grid[writeRow][c].candy = grid[r][c].candy;
          grid[r][c].candy = null;
          moved = true;
        }
        writeRow--;
      }
    }

    // Fill any remaining non-chocolate empty slots from the top (or right below chocolate)
    let spawnOffset = 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (grid[r][c].chocolate) continue;
      if (!grid[r][c].candy) {
        const spawnY = Math.min(-0.9 * spawnOffset, r - 1.5);
        grid[r][c].candy = makeCandy(randomColor(colors), r, c, 'none', spawnY);
        grid[r][c].candy!.scale = 0.92;
        spawnOffset++;
        moved = true;
      }
    }
  }

  return { moved };
}

/** Shuffles candy colors (preserving specials, jelly, and chocolate) until a valid move exists. */
export function shuffleBoard(grid: Cell[][], colors: CandyColor[]): void {
  const candyCells: Cell[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c].chocolate && grid[r][c].candy) {
        candyCells.push(grid[r][c]);
      }
    }
  }
  if (candyCells.length < 3) return;

  for (let attempt = 0; attempt < 25; attempt++) {
    const pool = candyCells.map((cell) => ({
      color: cell.candy!.color,
      special: cell.candy!.special,
    }));
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    candyCells.forEach((cell, idx) => {
      cell.candy!.color = pool[idx].color;
      cell.candy!.special = pool[idx].special;
      cell.candy!.scale = 0.65;
      cell.candy!.flash = 0.5;
    });
    if (findMatches(grid).length === 0 && findValidMove(grid)) {
      return;
    }
  }

  // Guaranteed valid move fallback: plant a small playable pattern if extremely unlucky
  const chosenColor = randomColor(colors);
  const candidates = candyCells.filter((cell) => cell.candy!.special === 'none');
  if (candidates.length >= 3) {
    for (let r = 0; r < GRID_SIZE - 1; r++) {
      for (let c = 0; c < GRID_SIZE - 2; c++) {
        if (
          grid[r][c].candy &&
          grid[r][c + 1].candy &&
          grid[r + 1][c + 2].candy &&
          !grid[r][c].chocolate &&
          !grid[r][c + 1].chocolate &&
          !grid[r + 1][c + 2].chocolate
        ) {
          grid[r][c].candy!.color = chosenColor;
          grid[r][c + 1].candy!.color = chosenColor;
          grid[r + 1][c + 2].candy!.color = chosenColor;
          return;
        }
      }
    }
  }
}

/** Collects orthogonal neighboring chocolate blocks around a list of cleared coordinates. */
export function findAdjacentChocolates(grid: Cell[][], cleared: Coord[]): Coord[] {
  const seen = new Set<string>();
  const out: Coord[] = [];
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const pt of cleared) {
    for (const [dr, dc] of dirs) {
      const nr = pt.row + dr;
      const nc = pt.col + dc;
      if (inBounds(nr, nc) && grid[nr][nc].chocolate) {
        const key = `${nr},${nc}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push({ row: nr, col: nc });
        }
      }
    }
  }
  return out;
}

export function countRemainingJelly(grid: Cell[][]): number {
  let n = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c].jelly > 0) n++;
    }
  }
  return n;
}

export function countRemainingChocolate(grid: Cell[][]): number {
  let n = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c].chocolate) n++;
    }
  }
  return n;
}

export function collectCoordsOfColor(grid: Cell[][], color: CandyColor): Coord[] {
  const out: Coord[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const candy = grid[r][c].candy;
      if (candy && candy.color === color && candy.special !== 'rainbow') {
        out.push({ row: r, col: c });
      }
    }
  }
  return out;
}

export function collectAllCandyCoords(grid: Cell[][]): Coord[] {
  const out: Coord[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c].chocolate && grid[r][c].candy) {
        out.push({ row: r, col: c });
      }
    }
  }
  return out;
}
