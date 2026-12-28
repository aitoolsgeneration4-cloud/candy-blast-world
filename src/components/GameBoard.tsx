import React, { useCallback, useEffect, useRef } from 'react';
import { sound } from '../game/audio';
import {
  applyGravityAndRefill,
  areAdjacent,
  collectAllCandyCoords,
  collectCoordsOfColor,
  countRemainingChocolate,
  countRemainingJelly,
  createBoard,
  findAdjacentChocolates,
  findMatches,
  findValidMove,
  inBounds,
  makeCandy,
  shuffleBoard,
} from '../game/engine';
import { CANDY_PALETTE, renderGameBoard } from '../game/renderer';
import {
  BeamEffect,
  BoosterType,
  CandyColor,
  Coord,
  FloatingText,
  GRID_SIZE,
  GameStatsSnapshot,
  LevelConfig,
  ObjectiveProgress,
  Particle,
  SpecialType,
} from '../game/types';

export interface GameBoardHandle {
  triggerHint: () => void;
  triggerShuffle: () => void;
  addBonusMoves: (count: number) => void;
  restart: () => void;
}

interface GameBoardProps {
  level: LevelConfig;
  paused: boolean;
  activeBooster: BoosterType | null;
  onBoosterUsed: (type: BoosterType) => void;
  onSnapshot: (snap: GameStatsSnapshot) => void;
  reducedMotion: boolean;
  boardRef: React.MutableRefObject<GameBoardHandle | null>;
}

const COMBO_WORDS = ['', '', 'Sweet!', 'Tasty!', 'Delicious!', 'Divine!', 'Candy Blast!'];

function computeStars(score: number, thresholds: [number, number, number]): number {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  level,
  paused,
  activeBooster,
  onBoosterUsed,
  onSnapshot,
  reducedMotion,
  boardRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Mutable simulation state kept out of React re-render loop for crisp 60fps
  const stateRef = useRef({
    grid: createBoard(level),
    score: 0,
    movesLeft: level.moves,
    combo: 0,
    maxCombo: 0,
    status: 'playing' as 'playing' | 'won' | 'lost',
    coinsEarned: 0,
    bonusMovesAdded: 0,
    colorCounts: {
      red: 0,
      blue: 0,
      green: 0,
      yellow: 0,
      purple: 0,
      orange: 0,
    } as Record<CandyColor, number>,
    specialsTriggered: 0,
    initialJelly: 0,
    initialChoc: 0,
    busy: false,
    selected: null as Coord | null,
    hintPair: null as [Coord, Coord] | null,
    hoverCell: null as Coord | null,
    idleTime: 0,
    particles: [] as Particle[],
    beams: [] as BeamEffect[],
    floatingTexts: [] as FloatingText[],
    shakePower: 0,
    time: 0,
    layout: { boardX: 0, boardY: 0, boardSize: 400, cellSize: 44 },
    dragStart: null as { coord: Coord; x: number; y: number } | null,
    disposed: false,
    runToken: 0,
  });

  const activeBoosterRef = useRef<BoosterType | null>(activeBooster);
  activeBoosterRef.current = activeBooster;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const levelRef = useRef(level);
  levelRef.current = level;
  const onSnapshotRef = useRef(onSnapshot);
  onSnapshotRef.current = onSnapshot;
  const onBoosterUsedRef = useRef(onBoosterUsed);
  onBoosterUsedRef.current = onBoosterUsed;

  const cellCenter = (r: number, c: number) => {
    const { boardX, boardY, cellSize } = stateRef.current.layout;
    return {
      x: boardX + (c + 0.5) * cellSize,
      y: boardY + (r + 0.5) * cellSize,
    };
  };

  const buildObjectives = useCallback((): ObjectiveProgress[] => {
    const st = stateRef.current;
    const lvl = levelRef.current;
    return lvl.objectives.map((obj) => {
      let current = 0;
      if (obj.kind === 'color' && obj.color) {
        current = st.colorCounts[obj.color] ?? 0;
      } else if (obj.kind === 'jelly') {
        current = Math.max(0, st.initialJelly - countRemainingJelly(st.grid));
      } else if (obj.kind === 'chocolate') {
        current = Math.max(0, st.initialChoc - countRemainingChocolate(st.grid));
      } else if (obj.kind === 'special') {
        current = st.specialsTriggered;
      } else if (obj.kind === 'score') {
        current = st.score;
      }
      const clamped = Math.min(obj.target, current);
      return {
        objective: obj,
        current: clamped,
        done: current >= obj.target,
      };
    });
  }, []);

  const emitSnapshot = useCallback(() => {
    const st = stateRef.current;
    const lvl = levelRef.current;
    const objectives = buildObjectives();
    const starsEarned =
      st.status === 'won'
        ? Math.max(1, computeStars(st.score, lvl.starThresholds))
        : computeStars(st.score, lvl.starThresholds);
    onSnapshotRef.current({
      levelId: lvl.id,
      score: st.score,
      movesLeft: st.movesLeft,
      combo: st.combo,
      maxCombo: st.maxCombo,
      starsEarned,
      objectives,
      status: st.status,
      coinsEarned: st.coinsEarned,
      activeBooster: activeBoosterRef.current,
      bonusMovesAdded: st.bonusMovesAdded,
    });
  }, [buildObjectives]);

  const spawnBurst = (
    r: number,
    c: number,
    color: string,
    count = 10,
    power = 1
  ) => {
    if (reducedMotionRef.current) count = Math.min(count, 4);
    const { x, y } = cellCenter(r, c);
    const cellSize = stateRef.current.layout.cellSize;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const spd = (65 + Math.random() * 145) * power * (cellSize / 52);
      stateRef.current.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: (3.5 + Math.random() * 4.5) * (cellSize / 52),
        color,
        alpha: 1,
        life: 0.42 + Math.random() * 0.25,
        maxLife: 0.65,
        gravity: 320,
        shape: i % 3 === 0 ? 'star' : i % 2 === 0 ? 'circle' : 'shard',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
      });
    }
    stateRef.current.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: cellSize * 0.34 * power,
      color: '#ffffff',
      alpha: 0.75,
      life: 0.26,
      maxLife: 0.26,
      gravity: 0,
      shape: 'ring',
      rotation: 0,
      vRot: 0,
    });
  };

  const spawnFloatText = (
    r: number,
    c: number,
    text: string,
    color = '#ffffff',
    subText?: string,
    scale = 1
  ) => {
    const { x, y } = cellCenter(r, c);
    stateRef.current.floatingTexts.push({
      x,
      y,
      text,
      subText,
      color,
      life: 0.92,
      maxLife: 0.92,
      scale,
    });
  };

  const spawnStripeBeam = (r: number, c: number, horiz: boolean, color: string) => {
    const { boardX, boardY, boardSize, cellSize } = stateRef.current.layout;
    if (horiz) {
      const y = boardY + (r + 0.5) * cellSize;
      stateRef.current.beams.push({
        x1: boardX,
        y1: y,
        x2: boardX + boardSize,
        y2: y,
        color,
        width: cellSize * 0.42,
        life: 0.28,
        maxLife: 0.28,
        kind: 'stripe',
      });
    } else {
      const x = boardX + (c + 0.5) * cellSize;
      stateRef.current.beams.push({
        x1: x,
        y1: boardY,
        x2: x,
        y2: boardY + boardSize,
        color,
        width: cellSize * 0.42,
        life: 0.28,
        maxLife: 0.28,
        kind: 'stripe',
      });
    }
  };

  const spawnShockwave = (r: number, c: number, radiusCells: number, color: string) => {
    const { x, y } = cellCenter(r, c);
    const cellSize = stateRef.current.layout.cellSize;
    stateRef.current.beams.push({
      x1: x,
      y1: y,
      x2: radiusCells * cellSize,
      y2: 0,
      color,
      width: 10,
      life: 0.34,
      maxLife: 0.34,
      kind: 'wave',
    });
  };

  const spawnLightning = (from: Coord, to: Coord, color: string) => {
    const a = cellCenter(from.row, from.col);
    const b = cellCenter(to.row, to.col);
    stateRef.current.beams.push({
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      color,
      width: 4,
      life: 0.34,
      maxLife: 0.34,
      kind: 'lightning',
    });
  };

  const sleep = (ms: number, token: number) =>
    new Promise<boolean>((resolve) => {
      window.setTimeout(() => {
        resolve(!stateRef.current.disposed && stateRef.current.runToken === token);
      }, ms);
    });

  /** Clears a set of coordinates, recursively expanding any special candies triggered inside. */
  const clearCoordsWithChains = (
    initialCoords: Coord[],
    spawns: Array<{ coord: Coord; color: CandyColor; special: SpecialType }>,
    combo: number
  ): number => {
    const st = stateRef.current;
    const grid = st.grid;
    const toClear = new Set<string>();
    const triggeredSpecials = new Set<string>();
    const queue: Coord[] = [];

    const addCoord = (r: number, c: number) => {
      if (!inBounds(r, c)) return;
      const key = `${r},${c}`;
      if (!toClear.has(key)) {
        toClear.add(key);
        queue.push({ row: r, col: c });
      }
    };

    initialCoords.forEach((pt) => addCoord(pt.row, pt.col));

    let anySpecial = false;

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const cell = grid[curr.row][curr.col];
      const candy = cell.candy;
      if (!candy) continue;
      const key = `${curr.row},${curr.col}`;
      if (candy.special === 'none' || triggeredSpecials.has(key)) continue;

      triggeredSpecials.add(key);
      anySpecial = true;
      st.specialsTriggered++;
      const palColor = CANDY_PALETTE[candy.color].main;

      if (candy.special === 'striped-h') {
        spawnStripeBeam(curr.row, curr.col, true, palColor);
        st.shakePower = Math.max(st.shakePower, 4.5);
        for (let c = 0; c < GRID_SIZE; c++) addCoord(curr.row, c);
      } else if (candy.special === 'striped-v') {
        spawnStripeBeam(curr.row, curr.col, false, palColor);
        st.shakePower = Math.max(st.shakePower, 4.5);
        for (let r = 0; r < GRID_SIZE; r++) addCoord(r, curr.col);
      } else if (candy.special === 'bomb') {
        spawnShockwave(curr.row, curr.col, 1.9, '#fde047');
        st.shakePower = Math.max(st.shakePower, 7);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            addCoord(curr.row + dr, curr.col + dc);
          }
        }
      } else if (candy.special === 'rainbow') {
        const targetColor = candy.color;
        spawnShockwave(curr.row, curr.col, 3.2, '#f472b6');
        st.shakePower = Math.max(st.shakePower, 8);
        for (const pt of collectCoordsOfColor(grid, targetColor)) {
          spawnLightning(curr, pt, CANDY_PALETTE[targetColor].light);
          addCoord(pt.row, pt.col);
        }
      }
    }

    if (anySpecial) {
      sound.playSpecialPower();
      sound.playExplosion();
    } else if (toClear.size >= 4) {
      sound.playExplosion();
    }

    const clearedList: Coord[] = [];
    let pts = 0;
    let sumR = 0;
    let sumC = 0;

    // Damage / clear cells
    const spawnMap = new Map<string, { color: CandyColor; special: SpecialType }>();
    for (const sp of spawns) {
      spawnMap.set(`${sp.coord.row},${sp.coord.col}`, {
        color: sp.color,
        special: sp.special,
      });
    }

    toClear.forEach((key) => {
      const [rs, cs] = key.split(',');
      const r = Number(rs);
      const c = Number(cs);
      const cell = grid[r][c];
      const spawnInfo = spawnMap.get(key);

      if (cell.chocolate) {
        cell.chocolate = false;
        spawnBurst(r, c, '#7c4320', 10, 1);
        pts += 120;
        clearedList.push({ row: r, col: c });
        return;
      }

      if (cell.candy) {
        const clr = cell.candy.color;
        st.colorCounts[clr] = (st.colorCounts[clr] ?? 0) + 1;
        spawnBurst(r, c, CANDY_PALETTE[clr].main, anySpecial ? 8 : 7, anySpecial ? 1.15 : 0.9);
        pts += 50;
        sumR += r;
        sumC += c;
        clearedList.push({ row: r, col: c });

        if (cell.jelly > 0) {
          cell.jelly = Math.max(0, cell.jelly - 1);
          spawnBurst(r, c, cell.jelly > 0 ? '#38bdf8' : '#f472b6', 6, 0.85);
          pts += 100;
        }

        if (spawnInfo) {
          const fresh = makeCandy(spawnInfo.color, r, c, spawnInfo.special, r);
          fresh.scale = 1.32;
          fresh.flash = 0.85;
          cell.candy = fresh;
        } else {
          cell.candy = null;
        }
      }
    });

    // Clear orthogonally adjacent chocolate blocks
    const adjChoc = findAdjacentChocolates(grid, clearedList);
    for (const cp of adjChoc) {
      if (grid[cp.row][cp.col].chocolate) {
        grid[cp.row][cp.col].chocolate = false;
        spawnBurst(cp.row, cp.col, '#603217', 12, 1.05);
        pts += 150;
      }
    }

    const mult = 1 + (combo - 1) * 0.45;
    const gained = Math.round((pts * mult) / 10) * 10;
    st.score += gained;

    if (clearedList.length > 0) {
      const avgR = sumR / Math.max(1, clearedList.length);
      const avgC = sumC / Math.max(1, clearedList.length);
      const word = COMBO_WORDS[Math.min(COMBO_WORDS.length - 1, combo)] || undefined;
      spawnFloatText(
        avgR,
        avgC,
        `+${gained}`,
        combo >= 3 ? '#fde047' : '#ffffff',
        word,
        Math.min(1.38, 0.96 + combo * 0.08)
      );
    }

    return gained;
  };

  const checkOutcome = useCallback(async (token: number) => {
    const st = stateRef.current;
    const lvl = levelRef.current;
    if (st.status !== 'playing') return;

    const objectives = buildObjectives();
    const allDone = objectives.every((o) => o.done);

    if (allDone) {
      // Award remaining moves bonus points!
      if (st.movesLeft > 0) {
        const moveBonus = st.movesLeft * 250;
        st.score += moveBonus;
        spawnFloatText(4, 4, `+${moveBonus}`, '#fde047', `${st.movesLeft} Moves Bonus`, 1.25);
        st.movesLeft = 0;
        await sleep(320, token);
      }
      const stars = Math.max(1, computeStars(st.score, lvl.starThresholds));
      st.coinsEarned = lvl.coinReward + (stars - 1) * 20;
      st.status = 'won';
      sound.playLevelWin();
      // Celebratory confetti burst across board
      const confettiColors = ['#ef233c', '#38bdf8', '#22c55e', '#fbbf24', '#a855f7', '#fb923c'];
      for (let i = 0; i < 6; i++) {
        spawnBurst(
          1 + Math.random() * 7,
          1 + Math.random() * 7,
          confettiColors[i % confettiColors.length],
          12,
          1.35
        );
      }
      emitSnapshot();
      return;
    }

    if (st.movesLeft <= 0) {
      st.status = 'lost';
      sound.playGameOver();
      emitSnapshot();
      return;
    }

    // Check for deadlock & auto-shuffle cleanly
    if (!findValidMove(st.grid)) {
      spawnFloatText(4, 4, 'Shuffling!', '#fde047', 'No moves left', 1.15);
      await sleep(360, token);
      shuffleBoard(st.grid, lvl.colors);
      sound.playSpecialPower();
    }

    emitSnapshot();
  }, [buildObjectives, emitSnapshot]);

  const resolveCascades = useCallback(
    async (preferredCoords: Coord[], token: number) => {
      const st = stateRef.current;
      const lvl = levelRef.current;

      let safety = 0;
      while (safety < 24) {
        safety++;
        const matches = findMatches(st.grid, safety === 1 ? preferredCoords : []);
        if (matches.length === 0) break;

        st.combo++;
        st.maxCombo = Math.max(st.maxCombo, st.combo);
        sound.playMatch(st.combo);

        const coords: Coord[] = [];
        const spawns: Array<{ coord: Coord; color: CandyColor; special: SpecialType }> = [];
        for (const group of matches) {
          coords.push(...group.cells);
          if (group.spawnSpecial !== 'none') {
            spawns.push({
              coord: group.spawnAt,
              color: group.color,
              special: group.spawnSpecial,
            });
          }
        }

        clearCoordsWithChains(coords, spawns, st.combo);
        emitSnapshot();

        if (!(await sleep(170, token))) return;
        applyGravityAndRefill(st.grid, lvl.colors);
        if (!(await sleep(230, token))) return;
      }

      st.busy = false;
      st.idleTime = 0;
      await checkOutcome(token);
    },
    [checkOutcome, emitSnapshot]
  );

  const performSpecialComboSwap = useCallback(
    async (a: Coord, b: Coord, token: number) => {
      const st = stateRef.current;
      const lvl = levelRef.current;
      const cellA = st.grid[a.row][a.col];
      const cellB = st.grid[b.row][b.col];
      const ca = cellA.candy!;
      const cb = cellB.candy!;

      st.combo = 1;
      st.maxCombo = Math.max(st.maxCombo, 1);
      st.specialsTriggered++;
      sound.playSpecialPower();
      sound.playExplosion();
      st.shakePower = 9;

      const sA = ca.special;
      const sB = cb.special;
      const coords: Coord[] = [a, b];

      if (sA === 'rainbow' && sB === 'rainbow') {
        // MEGA BOARD CLEAR!
        spawnShockwave(a.row, a.col, 6, '#f472b6');
        spawnShockwave(b.row, b.col, 6, '#38bdf8');
        spawnFloatText(4, 4, 'SUPER BLAST!', '#fde047', 'Rainbow ×2', 1.35);
        coords.push(...collectAllCandyCoords(st.grid));
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (st.grid[r][c].chocolate) coords.push({ row: r, col: c });
          }
        }
      } else if (sA === 'rainbow' || sB === 'rainbow') {
        const rainbowCoord = sA === 'rainbow' ? a : b;
        const other = sA === 'rainbow' ? cb : ca;
        const targetColor = other.color;
        const matchesOfColor = collectCoordsOfColor(st.grid, targetColor);
        const palColor = CANDY_PALETTE[targetColor].light;

        if (other.special === 'striped-h' || other.special === 'striped-v') {
          spawnFloatText(b.row, b.col, 'Color Stripes!', '#fde047', '', 1.2);
          matchesOfColor.forEach((pt, idx) => {
            const cObj = st.grid[pt.row][pt.col].candy;
            if (cObj) cObj.special = idx % 2 === 0 ? 'striped-h' : 'striped-v';
            spawnLightning(rainbowCoord, pt, palColor);
            coords.push(pt);
          });
        } else if (other.special === 'bomb') {
          spawnFloatText(b.row, b.col, 'Mega Bombs!', '#fde047', '', 1.2);
          matchesOfColor.forEach((pt) => {
            const cObj = st.grid[pt.row][pt.col].candy;
            if (cObj) cObj.special = 'bomb';
            spawnLightning(rainbowCoord, pt, '#fde047');
            coords.push(pt);
          });
        } else {
          spawnFloatText(b.row, b.col, 'Color Blast!', '#fde047', '', 1.2);
          matchesOfColor.forEach((pt) => {
            spawnLightning(rainbowCoord, pt, palColor);
            coords.push(pt);
          });
        }
      } else if (
        (sA === 'striped-h' || sA === 'striped-v') &&
        (sB === 'striped-h' || sB === 'striped-v')
      ) {
        // Cross blast!
        spawnStripeBeam(b.row, b.col, true, '#ffffff');
        spawnStripeBeam(b.row, b.col, false, '#fde047');
        for (let i = 0; i < GRID_SIZE; i++) {
          coords.push({ row: b.row, col: i }, { row: i, col: b.col });
        }
      } else if (sA === 'bomb' && sB === 'bomb') {
        // Huge 5x5 blast!
        spawnShockwave(b.row, b.col, 3.1, '#fb923c');
        spawnFloatText(b.row, b.col, 'BOOM!', '#fde047', '5×5 Blast', 1.3);
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            if (inBounds(b.row + dr, b.col + dc)) {
              coords.push({ row: b.row + dr, col: b.col + dc });
            }
          }
        }
      } else {
        // Striped + Bomb => 3 rows + 3 cols GIANT cross!
        spawnFloatText(b.row, b.col, 'MEGA CROSS!', '#fde047', '', 1.25);
        for (let d = -1; d <= 1; d++) {
          if (inBounds(b.row + d, b.col)) {
            spawnStripeBeam(b.row + d, b.col, true, '#fde047');
            for (let c = 0; c < GRID_SIZE; c++) coords.push({ row: b.row + d, col: c });
          }
          if (inBounds(b.row, b.col + d)) {
            spawnStripeBeam(b.row, b.col + d, false, '#f472b6');
            for (let r = 0; r < GRID_SIZE; r++) coords.push({ row: r, col: b.col + d });
          }
        }
      }

      // Disarm rainbow before generic chain recursion so it uses our exact combo targets
      ca.special = 'none';
      cb.special = 'none';

      clearCoordsWithChains(coords, [], 2);
      emitSnapshot();

      if (!(await sleep(220, token))) return;
      applyGravityAndRefill(st.grid, lvl.colors);
      if (!(await sleep(240, token))) return;
      await resolveCascades([], token);
    },
    [emitSnapshot, resolveCascades]
  );

  const attemptSwap = useCallback(
    async (a: Coord, b: Coord) => {
      const st = stateRef.current;
      if (pausedRef.current || st.busy || st.status !== 'playing') return;
      if (!areAdjacent(a, b) || !inBounds(a.row, a.col) || !inBounds(b.row, b.col)) return;
      const cellA = st.grid[a.row][a.col];
      const cellB = st.grid[b.row][b.col];
      if (cellA.chocolate || cellB.chocolate || !cellA.candy || !cellB.candy) return;

      st.selected = null;
      st.hintPair = null;
      st.idleTime = 0;
      st.busy = true;
      const token = st.runToken;

      sound.playSwap();

      // Swap candies visually first
      const temp = cellA.candy;
      cellA.candy = cellB.candy;
      cellB.candy = temp;

      if (!(await sleep(165, token))) return;

      const sA = cellA.candy!.special;
      const sB = cellB.candy!.special;
      const isSpecialCombo =
        sA === 'rainbow' ||
        sB === 'rainbow' ||
        (sA !== 'none' && sB !== 'none');

      if (isSpecialCombo) {
        st.movesLeft = Math.max(0, st.movesLeft - 1);
        emitSnapshot();
        await performSpecialComboSwap(a, b, token);
        return;
      }

      if (findMatches(st.grid).length > 0) {
        st.movesLeft = Math.max(0, st.movesLeft - 1);
        st.combo = 0;
        emitSnapshot();
        await resolveCascades([a, b], token);
      } else {
        // Revert invalid swap with playful wiggle
        sound.playInvalidSwap();
        const revert = cellA.candy;
        cellA.candy = cellB.candy;
        cellB.candy = revert;
        if (!(await sleep(180, token))) return;
        st.busy = false;
      }
    },
    [emitSnapshot, performSpecialComboSwap, resolveCascades]
  );

  const applyBoosterAt = useCallback(
    async (coord: Coord, booster: BoosterType) => {
      const st = stateRef.current;
      const lvl = levelRef.current;
      if (st.busy || st.status !== 'playing') return;
      const cell = st.grid[coord.row][coord.col];

      if (booster === 'hammer') {
        if (!cell.chocolate && !cell.candy) return;
        st.busy = true;
        st.hintPair = null;
        st.idleTime = 0;
        const token = st.runToken;
        sound.playBooster();
        sound.playExplosion();
        st.shakePower = 6;
        clearCoordsWithChains([coord], [], 1);
        onBoosterUsedRef.current('hammer');
        emitSnapshot();
        if (!(await sleep(180, token))) return;
        applyGravityAndRefill(st.grid, lvl.colors);
        if (!(await sleep(230, token))) return;
        await resolveCascades([], token);
      } else if (booster === 'colorSplash') {
        if (!cell.candy || cell.chocolate) return;
        st.busy = true;
        st.hintPair = null;
        st.idleTime = 0;
        const token = st.runToken;
        const color = cell.candy.color;
        sound.playBooster();
        sound.playSpecialPower();
        st.shakePower = 7.5;
        const targets = collectCoordsOfColor(st.grid, color);
        targets.forEach((pt) => {
          if (pt.row !== coord.row || pt.col !== coord.col) {
            spawnLightning(coord, pt, CANDY_PALETTE[color].light);
          }
        });
        spawnFloatText(coord.row, coord.col, 'Color Splash!', CANDY_PALETTE[color].light, '', 1.2);
        clearCoordsWithChains(targets, [], 2);
        onBoosterUsedRef.current('colorSplash');
        emitSnapshot();
        if (!(await sleep(210, token))) return;
        applyGravityAndRefill(st.grid, lvl.colors);
        if (!(await sleep(240, token))) return;
        await resolveCascades([], token);
      }
    },
    [emitSnapshot, resolveCascades]
  );

  const resetBoard = useCallback(() => {
    const lvl = levelRef.current;
    const grid = createBoard(lvl);
    const st = stateRef.current;
    st.runToken++;
    st.grid = grid;
    st.score = 0;
    st.movesLeft = lvl.moves;
    st.combo = 0;
    st.maxCombo = 0;
    st.status = 'playing';
    st.coinsEarned = 0;
    st.bonusMovesAdded = 0;
    st.colorCounts = { red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0 };
    st.specialsTriggered = 0;
    st.initialJelly = countRemainingJelly(grid);
    st.initialChoc = countRemainingChocolate(grid);
    st.busy = false;
    st.selected = null;
    st.hintPair = null;
    st.idleTime = 0;
    st.particles = [];
    st.beams = [];
    st.floatingTexts = [];
    st.shakePower = 0;
    emitSnapshot();
  }, [emitSnapshot]);

  // Reset board when level changes
  useEffect(() => {
    levelRef.current = level;
    resetBoard();
  }, [level.id, resetBoard]);

  // Expose imperative actions to HUD buttons
  useEffect(() => {
    boardRef.current = {
      triggerHint: () => {
        const st = stateRef.current;
        if (st.busy || st.status !== 'playing') return;
        const mv = findValidMove(st.grid);
        if (mv) {
          st.hintPair = mv;
          sound.playClick();
        }
      },
      triggerShuffle: () => {
        const st = stateRef.current;
        if (st.busy || st.status !== 'playing') return;
        shuffleBoard(st.grid, levelRef.current.colors);
        st.hintPair = null;
        st.selected = null;
        sound.playSpecialPower();
        spawnFloatText(4, 4, 'Shuffled!', '#fde047', '', 1.15);
      },
      addBonusMoves: (count: number) => {
        const st = stateRef.current;
        st.movesLeft += count;
        st.bonusMovesAdded += count;
        if (st.status === 'lost') {
          st.status = 'playing';
        }
        sound.playBooster();
        spawnFloatText(4, 4, `+${count} Moves!`, '#86efac', 'Keep going!', 1.2);
        emitSnapshot();
      },
      restart: () => {
        resetBoard();
      },
    };
  }, [boardRef, emitSnapshot, resetBoard]);

  // Pointer helpers mapping client coordinates to grid cell
  const pointerToCell = (clientX: number, clientY: number): Coord | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { boardX, boardY, boardSize, cellSize } = stateRef.current.layout;
    if (x < boardX || y < boardY || x >= boardX + boardSize || y >= boardY + boardSize) {
      return null;
    }
    const col = Math.floor((x - boardX) / cellSize);
    const row = Math.floor((y - boardY) / cellSize);
    return inBounds(row, col) ? { row, col } : null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    sound.unlock();
    if (pausedRef.current || stateRef.current.status !== 'playing') return;
    const cell = pointerToCell(e.clientX, e.clientY);
    if (!cell) {
      stateRef.current.selected = null;
      return;
    }

    // Active targeting booster (Hammer / Color Splash)
    const booster = activeBoosterRef.current;
    if (booster === 'hammer' || booster === 'colorSplash') {
      applyBoosterAt(cell, booster);
      return;
    }

    if (stateRef.current.busy) return;
    const gridCell = stateRef.current.grid[cell.row][cell.col];
    if (gridCell.chocolate || !gridCell.candy) return;

    stateRef.current.dragStart = { coord: cell, x: e.clientX, y: e.clientY };

    const prev = stateRef.current.selected;
    if (prev && prev.row === cell.row && prev.col === cell.col) {
      stateRef.current.selected = null;
      return;
    }
    if (prev && areAdjacent(prev, cell)) {
      stateRef.current.dragStart = null;
      attemptSwap(prev, cell);
      return;
    }
    stateRef.current.selected = cell;
    sound.playClick();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const hover = pointerToCell(e.clientX, e.clientY);
    stateRef.current.hoverCell = hover;

    const drag = stateRef.current.dragStart;
    if (!drag || pausedRef.current || stateRef.current.busy) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const threshold = Math.max(16, stateRef.current.layout.cellSize * 0.34);

    if (Math.hypot(dx, dy) >= threshold) {
      stateRef.current.dragStart = null;
      let target: Coord;
      if (Math.abs(dx) > Math.abs(dy)) {
        target = { row: drag.coord.row, col: drag.coord.col + (dx > 0 ? 1 : -1) };
      } else {
        target = { row: drag.coord.row + (dy > 0 ? 1 : -1), col: drag.coord.col };
      }
      if (inBounds(target.row, target.col)) {
        attemptSwap(drag.coord, target);
      }
    }
  };

  const handlePointerUp = () => {
    stateRef.current.dragStart = null;
  };

  // Main 60fps animation loop & high-DPI ResizeObserver
  useEffect(() => {
    stateRef.current.disposed = false;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = container.clientWidth || 480;
    let cssH = container.clientHeight || 480;

    const resize = () => {
      if (!container || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = Math.max(240, container.clientWidth);
      cssH = Math.max(240, container.clientHeight);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const st = stateRef.current;

      if (!pausedRef.current) {
        st.time += dt;

        // Smooth candy interpolation toward logical grid coordinates
        const speed = Math.min(1, dt * 14);
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const candy = st.grid[r][c].candy;
            if (!candy) continue;
            candy.vx += (c - candy.vx) * speed;
            candy.vy += (r - candy.vy) * speed;
            if (Math.abs(c - candy.vx) < 0.005) candy.vx = c;
            if (Math.abs(r - candy.vy) < 0.005) candy.vy = r;
            candy.scale += (1 - candy.scale) * Math.min(1, dt * 12);
            candy.flash = Math.max(0, candy.flash - dt * 3.5);
          }
        }

        // Auto hint after 5.5s idle
        if (!st.busy && st.status === 'playing' && !st.hintPair) {
          st.idleTime += dt;
          if (st.idleTime > 5.5) {
            st.hintPair = findValidMove(st.grid);
          }
        }

        // Update particles
        for (let i = st.particles.length - 1; i >= 0; i--) {
          const p = st.particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            st.particles.splice(i, 1);
            continue;
          }
          p.vy += p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rotation += p.vRot * dt;
        }

        // Update beams
        for (let i = st.beams.length - 1; i >= 0; i--) {
          st.beams[i].life -= dt;
          if (st.beams[i].life <= 0) st.beams.splice(i, 1);
        }

        // Update floating text
        for (let i = st.floatingTexts.length - 1; i >= 0; i--) {
          const ft = st.floatingTexts[i];
          ft.life -= dt;
          ft.y -= dt * 42;
          if (ft.life <= 0) st.floatingTexts.splice(i, 1);
        }

        // Screen shake decay
        st.shakePower = Math.max(0, st.shakePower - dt * 26);
      }

      const sx =
        reducedMotionRef.current || st.shakePower <= 0.1
          ? 0
          : (Math.random() - 0.5) * st.shakePower * 1.8;
      const sy =
        reducedMotionRef.current || st.shakePower <= 0.1
          ? 0
          : (Math.random() - 0.5) * st.shakePower * 1.8;

      st.layout = renderGameBoard({
        ctx,
        width: cssW,
        height: cssH,
        grid: st.grid,
        selected: st.selected,
        hintPair: st.hintPair,
        hoverCell: st.hoverCell,
        activeBooster: activeBoosterRef.current,
        particles: st.particles,
        beams: st.beams,
        floatingTexts: st.floatingTexts,
        time: st.time,
        shakeX: sx,
        shakeY: sy,
        reducedMotion: reducedMotionRef.current,
      });

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      stateRef.current.disposed = true;
      stateRef.current.runToken++;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const cursorClass = activeBooster ? 'cursor-crosshair' : 'cursor-pointer';

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          stateRef.current.hoverCell = null;
          stateRef.current.dragStart = null;
        }}
        style={{ touchAction: 'none' }}
        className={`block select-none ${cursorClass}`}
        aria-label="9 by 9 candy match-3 puzzle board"
      />
    </div>
  );
};
