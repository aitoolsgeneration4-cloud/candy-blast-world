import {
  BeamEffect,
  BoosterType,
  Candy,
  CandyColor,
  Cell,
  Coord,
  FloatingText,
  GRID_SIZE,
  Particle,
} from './types';

export const CANDY_PALETTE: Record<
  CandyColor,
  { main: string; light: string; dark: string; rim: string; glow: string }
> = {
  red: {
    main: '#ef233c',
    light: '#ff8fa3',
    dark: '#9b0b22',
    rim: '#ffd6e0',
    glow: 'rgba(239,35,60,0.55)',
  },
  blue: {
    main: '#0284c7',
    light: '#7dd3fc',
    dark: '#075985',
    rim: '#e0f2fe',
    glow: 'rgba(2,132,199,0.55)',
  },
  green: {
    main: '#16a34a',
    light: '#86efac',
    dark: '#14532d',
    rim: '#dcfce7',
    glow: 'rgba(22,163,74,0.55)',
  },
  yellow: {
    main: '#f59e0b',
    light: '#fef08a',
    dark: '#b45309',
    rim: '#fef9c3',
    glow: 'rgba(245,158,11,0.55)',
  },
  purple: {
    main: '#9333ea',
    light: '#d8b4fe',
    dark: '#581c87',
    rim: '#f3e8ff',
    glow: 'rgba(147,51,234,0.55)',
  },
  orange: {
    main: '#f97316',
    light: '#fdba74',
    dark: '#9a3412',
    rim: '#ffedd5',
    glow: 'rgba(249,115,22,0.55)',
  },
};

const RAINBOW_DOTS = ['#ff4d6d', '#ffd166', '#06d6a0', '#38bdf8', '#a855f7', '#fb923c'];

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCandyShape(
  ctx: CanvasRenderingContext2D,
  color: CandyColor,
  r: number
) {
  ctx.beginPath();
  switch (color) {
    case 'red': {
      // Plump heart-berry candy
      ctx.moveTo(0, r * 0.86);
      ctx.bezierCurveTo(-r * 1.08, r * 0.28, -r * 1.05, -r * 0.72, -r * 0.42, -r * 0.72);
      ctx.bezierCurveTo(-r * 0.14, -r * 0.72, 0, -r * 0.42, 0, -r * 0.32);
      ctx.bezierCurveTo(0, -r * 0.42, r * 0.14, -r * 0.72, r * 0.42, -r * 0.72);
      ctx.bezierCurveTo(r * 1.05, -r * 0.72, r * 1.08, r * 0.28, 0, r * 0.86);
      ctx.closePath();
      break;
    }
    case 'blue': {
      // Glossy plump raindrop gem
      ctx.moveTo(0, -r * 0.92);
      ctx.bezierCurveTo(r * 0.65, -r * 0.2, r * 0.88, r * 0.2, r * 0.78, r * 0.52);
      ctx.bezierCurveTo(r * 0.64, r * 0.95, -r * 0.64, r * 0.95, -r * 0.78, r * 0.52);
      ctx.bezierCurveTo(-r * 0.88, r * 0.2, -r * 0.65, -r * 0.2, 0, -r * 0.92);
      ctx.closePath();
      break;
    }
    case 'green': {
      // Rounded mint square cushion
      const s = r * 0.82;
      roundRect(ctx, -s, -s, s * 2, s * 2, r * 0.46);
      break;
    }
    case 'yellow': {
      // Plump rounded 5-point candy star
      const spikes = 5;
      const outer = r * 0.94;
      const inner = r * 0.54;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const ang = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.lineJoin = 'round';
      break;
    }
    case 'purple': {
      // Faceted plump diamond jewel
      const w = r * 0.86;
      const h = r * 0.9;
      ctx.moveTo(0, -h);
      ctx.quadraticCurveTo(w * 0.7, -h * 0.42, w, 0);
      ctx.quadraticCurveTo(w * 0.7, h * 0.42, 0, h);
      ctx.quadraticCurveTo(-w * 0.7, h * 0.42, -w, 0);
      ctx.quadraticCurveTo(-w * 0.7, -h * 0.42, 0, -h);
      ctx.closePath();
      break;
    }
    case 'orange': {
      // Glossy rounded tangerine hexagon
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(ang) * r * 0.88;
        const py = Math.sin(ang) * r * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.lineJoin = 'round';
      break;
    }
  }
}

export function drawCandy(
  ctx: CanvasRenderingContext2D,
  candy: Candy,
  cx: number,
  cy: number,
  cellSize: number,
  time: number,
  reducedMotion: boolean
) {
  const baseR = cellSize * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = Math.max(0, Math.min(1, candy.alpha));

  // Subtle idle breathing pulse for special candies
  let extraScale = 1;
  if (!reducedMotion && candy.special !== 'none') {
    extraScale = 1 + Math.sin(time * 5 + candy.phase) * 0.045;
  }
  ctx.scale(candy.scale * extraScale, candy.scale * extraScale);

  // Soft contact drop shadow
  ctx.save();
  ctx.translate(0, cellSize * 0.065);
  ctx.fillStyle = 'rgba(45, 16, 34, 0.28)';
  if (candy.special === 'rainbow') {
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawCandyShape(ctx, candy.color, baseR * 0.96);
    ctx.fill();
  }
  ctx.restore();

  if (candy.special === 'rainbow') {
    // Rotating prismatic aura behind color bomb
    ctx.save();
    if (!reducedMotion) ctx.rotate(time * 1.1 + candy.phase);
    const aura = ctx.createRadialGradient(0, 0, baseR * 0.35, 0, 0, baseR * 1.12);
    aura.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    aura.addColorStop(0.65, 'rgba(236, 72, 153, 0.35)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rich glossy chocolate truffle core
    const grad = ctx.createRadialGradient(
      -baseR * 0.3,
      -baseR * 0.35,
      baseR * 0.08,
      0,
      0,
      baseR * 0.96
    );
    grad.addColorStop(0, '#8d5524');
    grad.addColorStop(0.45, '#4b2511');
    grad.addColorStop(1, '#261108');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, cellSize * 0.035);
    ctx.strokeStyle = '#fde68a';
    ctx.stroke();

    // Vibrant rainbow nonpareil sprinkles
    const spin = reducedMotion ? 0 : time * 1.4 + candy.phase;
    for (let i = 0; i < 6; i++) {
      const a = spin + (i * Math.PI) / 3;
      const sx = Math.cos(a) * baseR * 0.5;
      const sy = Math.sin(a) * baseR * 0.5;
      ctx.fillStyle = RAINBOW_DOTS[i];
      ctx.beginPath();
      ctx.arc(sx, sy, baseR * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(sx - baseR * 0.05, sy - baseR * 0.05, baseR * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    // Center white pearl
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.21, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const pal = CANDY_PALETTE[candy.color];

  // Bomb (wrapped) golden foil backing wings
  if (candy.special === 'bomb') {
    const pulse = reducedMotion ? 1 : 0.92 + Math.sin(time * 8 + candy.phase) * 0.12;
    ctx.save();
    ctx.fillStyle = `rgba(253, 224, 71, ${0.42 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Crisp wrapped candy container border
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = Math.max(2, cellSize * 0.05);
    roundRect(ctx, -baseR * 0.98, -baseR * 0.98, baseR * 1.96, baseR * 1.96, baseR * 0.36);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Main glossy 3D gradient fill
  drawCandyShape(ctx, candy.color, baseR);
  const bodyGrad = ctx.createRadialGradient(
    -baseR * 0.32,
    -baseR * 0.38,
    baseR * 0.08,
    0,
    baseR * 0.08,
    baseR * 1.12
  );
  bodyGrad.addColorStop(0, pal.light);
  bodyGrad.addColorStop(0.45, pal.main);
  bodyGrad.addColorStop(1, pal.dark);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Crisp glossy outer rim
  ctx.lineWidth = Math.max(1.5, cellSize * 0.036);
  ctx.strokeStyle = candy.special === 'bomb' ? '#fef08a' : pal.rim;
  ctx.stroke();

  // Clip interior for stripes & specular sheen
  ctx.save();
  drawCandyShape(ctx, candy.color, baseR * 0.95);
  ctx.clip();

  // Subtle lower bounce reflection
  const bounceGrad = ctx.createLinearGradient(0, baseR * 0.15, 0, baseR * 0.95);
  bounceGrad.addColorStop(0, 'rgba(255,255,255,0)');
  bounceGrad.addColorStop(1, 'rgba(255,255,255,0.28)');
  ctx.fillStyle = bounceGrad;
  ctx.fillRect(-baseR, 0, baseR * 2, baseR);

  // Striped candy frosting bands
  if (candy.special === 'striped-h' || candy.special === 'striped-v') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    if (candy.special === 'striped-h') {
      for (const offset of [-0.46, 0, 0.46]) {
        ctx.fillRect(-baseR * 1.1, baseR * offset - baseR * 0.11, baseR * 2.2, baseR * 0.22);
      }
    } else {
      for (const offset of [-0.46, 0, 0.46]) {
        ctx.fillRect(baseR * offset - baseR * 0.11, -baseR * 1.1, baseR * 0.22, baseR * 2.2);
      }
    }
  }

  // Primary glossy curved specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.beginPath();
  ctx.ellipse(-baseR * 0.28, -baseR * 0.36, baseR * 0.34, baseR * 0.16, -0.58, 0, Math.PI * 2);
  ctx.fill();

  // Small crisp glint dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(baseR * 0.18, -baseR * 0.52, baseR * 0.085, 0, Math.PI * 2);
  ctx.fill();

  // Moving gleam every few seconds for candy shine
  if (!reducedMotion) {
    const cycle = (time * 0.75 + candy.phase) % 4.5;
    if (cycle < 0.7) {
      const p = cycle / 0.7;
      ctx.fillStyle = `rgba(255, 255, 255, ${(1 - Math.abs(p * 2 - 1)) * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(
        -baseR + p * baseR * 2.2,
        -baseR * 0.1,
        baseR * 0.22,
        baseR * 1.3,
        0.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // Flash overlay on match/shuffle
  if (candy.flash > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${candy.flash})`;
    ctx.fillRect(-baseR, -baseR, baseR * 2, baseR * 2);
  }
  ctx.restore();

  // Tiny arrow chevron indicator for striped candies so direction is unmistakable
  if (candy.special === 'striped-h' || candy.special === 'striped-v') {
    ctx.fillStyle = pal.dark;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, cellSize * 0.03);
    const d = baseR * 0.86;
    const s = baseR * 0.19;
    const drawTri = (x: number, y: number, ang: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(s, 0);
      ctx.lineTo(-s * 0.7, -s * 0.8);
      ctx.lineTo(-s * 0.7, s * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    if (candy.special === 'striped-h') {
      drawTri(d, 0, 0);
      drawTri(-d, 0, Math.PI);
    } else {
      drawTri(0, d, Math.PI / 2);
      drawTri(0, -d, -Math.PI / 2);
    }
  }

  ctx.restore();
}

function drawJellyCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  level: number
) {
  const pad = size * 0.05;
  const w = size - pad * 2;
  const r = size * 0.2;

  // Outer translucent candy-frosted cushion
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  if (level >= 2) {
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
    grad.addColorStop(0.5, 'rgba(14, 165, 233, 0.86)');
    grad.addColorStop(1, 'rgba(3, 105, 161, 0.92)');
  } else {
    grad.addColorStop(0, 'rgba(244, 114, 182, 0.62)');
    grad.addColorStop(1, 'rgba(219, 39, 119, 0.56)');
  }
  ctx.fillStyle = grad;
  roundRect(ctx, x + pad, y + pad, w, w, r);
  ctx.fill();

  ctx.lineWidth = Math.max(1.5, size * 0.04);
  ctx.strokeStyle = level >= 2 ? '#e0f2fe' : '#fce7f3';
  ctx.stroke();

  // Inner frosted rim for double-layer clarity
  if (level >= 2) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = Math.max(1.2, size * 0.03);
    roundRect(ctx, x + pad + 4, y + pad + 4, w - 8, w - 8, r * 0.72);
    ctx.stroke();
  }

  // Gloss corner highlight
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  roundRect(ctx, x + pad + 5, y + pad + 4, w * 0.45, w * 0.16, r * 0.5);
  ctx.fill();
}

function drawChocolateBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  const pad = size * 0.06;
  const w = size - pad * 2;
  const bx = x + pad;
  const by = y + pad;

  // Base cocoa shadow
  ctx.fillStyle = '#3b1c0e';
  roundRect(ctx, bx, by + 2, w, w, size * 0.18);
  ctx.fill();

  // Glossy milk-chocolate tile
  const grad = ctx.createLinearGradient(bx, by, bx + w, by + w);
  grad.addColorStop(0, '#854d27');
  grad.addColorStop(0.5, '#603217');
  grad.addColorStop(1, '#43200d');
  ctx.fillStyle = grad;
  roundRect(ctx, bx, by, w, w * 0.96, size * 0.18);
  ctx.fill();

  // Classic embossed chocolate bar square
  const inset = w * 0.17;
  ctx.fillStyle = '#754120';
  roundRect(ctx, bx + inset, by + inset, w - inset * 2, w * 0.96 - inset * 2, size * 0.08);
  ctx.fill();
  ctx.strokeStyle = '#a06035';
  ctx.lineWidth = Math.max(1.2, size * 0.03);
  ctx.stroke();

  // Specular highlight across top edge
  ctx.fillStyle = 'rgba(255, 228, 196, 0.28)';
  roundRect(ctx, bx + inset, by + inset * 0.7, w - inset * 2, w * 0.12, size * 0.06);
  ctx.fill();
}

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  grid: Cell[][];
  selected: Coord | null;
  hintPair: [Coord, Coord] | null;
  hoverCell: Coord | null;
  activeBooster: BoosterType | null;
  particles: Particle[];
  beams: BeamEffect[];
  floatingTexts: FloatingText[];
  time: number;
  shakeX: number;
  shakeY: number;
  reducedMotion: boolean;
}

export function renderGameBoard(rc: RenderContext): {
  boardX: number;
  boardY: number;
  boardSize: number;
  cellSize: number;
} {
  const { ctx, width, height, grid, selected, hintPair, hoverCell, activeBooster, time } = rc;
  ctx.clearRect(0, 0, width, height);

  const margin = Math.max(8, Math.min(width, height) * 0.02);
  const boardSize = Math.min(width - margin * 2, height - margin * 2);
  const cellSize = boardSize / GRID_SIZE;
  const boardX = (width - boardSize) / 2;
  const boardY = (height - boardSize) / 2;

  ctx.save();
  ctx.translate(rc.shakeX, rc.shakeY);

  // Outer tray shadow & soft frosted frame
  ctx.save();
  ctx.shadowColor = 'rgba(76, 17, 48, 0.26)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  const framePad = Math.max(6, cellSize * 0.14);
  const frameGrad = ctx.createLinearGradient(boardX, boardY, boardX, boardY + boardSize);
  frameGrad.addColorStop(0, '#fff7fa');
  frameGrad.addColorStop(1, '#fce7f0');
  ctx.fillStyle = frameGrad;
  roundRect(
    ctx,
    boardX - framePad,
    boardY - framePad,
    boardSize + framePad * 2,
    boardSize + framePad * 2,
    Math.max(16, cellSize * 0.34)
  );
  ctx.fill();
  ctx.restore();

  // Inner tray border
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.48)';
  ctx.lineWidth = 3;
  roundRect(
    ctx,
    boardX - framePad,
    boardY - framePad,
    boardSize + framePad * 2,
    boardSize + framePad * 2,
    Math.max(16, cellSize * 0.34)
  );
  ctx.stroke();

  // Clip board interior for falling candies entering from top
  ctx.save();
  roundRect(ctx, boardX, boardY, boardSize, boardSize, Math.max(12, cellSize * 0.22));
  ctx.clip();

  // Checkerboard cell backgrounds
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cx = boardX + c * cellSize;
      const cy = boardY + r * cellSize;
      const isAlt = (r + c) % 2 === 0;
      ctx.fillStyle = isAlt ? 'rgba(131, 24, 67, 0.085)' : 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(cx, cy, cellSize, cellSize);

      // Hover / booster highlight
      if (hoverCell && hoverCell.row === r && hoverCell.col === c) {
        ctx.fillStyle = activeBooster
          ? 'rgba(245, 158, 11, 0.28)'
          : 'rgba(236, 72, 153, 0.14)';
        ctx.fillRect(cx, cy, cellSize, cellSize);
      }

      // Jelly overlay beneath candy
      if (grid[r][c].jelly > 0) {
        drawJellyCell(ctx, cx, cy, cellSize, grid[r][c].jelly);
      }
    }
  }

  // Hint pulse ring
  if (hintPair && !rc.reducedMotion) {
    const pulse = 0.55 + Math.sin(time * 7) * 0.4;
    for (const pt of hintPair) {
      const x = boardX + pt.col * cellSize;
      const y = boardY + pt.row * cellSize;
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.lineWidth = Math.max(3, cellSize * 0.08);
      ctx.fillStyle = `rgba(254, 240, 138, ${pulse * 0.25})`;
      roundRect(ctx, x + 3, y + 3, cellSize - 6, cellSize - 6, cellSize * 0.2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Selected cell highlight
  if (selected) {
    const x = boardX + selected.col * cellSize;
    const y = boardY + selected.row * cellSize;
    ctx.save();
    ctx.strokeStyle = '#db2777';
    ctx.lineWidth = Math.max(3, cellSize * 0.075);
    ctx.fillStyle = 'rgba(236, 72, 153, 0.22)';
    roundRect(ctx, x + 2, y + 2, cellSize - 4, cellSize - 4, cellSize * 0.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Chocolate blocks & glossy candies
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = grid[r][c];
      if (cell.chocolate) {
        drawChocolateBlock(
          ctx,
          boardX + c * cellSize,
          boardY + r * cellSize,
          cellSize
        );
      } else if (cell.candy) {
        const px = boardX + (cell.candy.vx + 0.5) * cellSize;
        const py = boardY + (cell.candy.vy + 0.5) * cellSize;
        drawCandy(ctx, cell.candy, px, py, cellSize, time, rc.reducedMotion);
      }
    }
  }

  ctx.restore(); // End board clip

  // Active beams (striped lasers / rainbow lightning / bomb shockwaves)
  for (const b of rc.beams) {
    const t = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = t;
    if (b.kind === 'wave') {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * t;
      ctx.beginPath();
      ctx.arc(b.x1, b.y1, (1 - t) * b.x2 + 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (b.kind === 'stripe') {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * t;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * t * 0.42;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    } else {
      // Zigzag rainbow lightning arc
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * (0.6 + t * 0.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      const steps = 6;
      for (let i = 1; i < steps; i++) {
        const f = i / steps;
        const mx = b.x1 + (b.x2 - b.x1) * f + (Math.random() - 0.5) * 18;
        const my = b.y1 + (b.y2 - b.y1) * f + (Math.random() - 0.5) * 18;
        ctx.lineTo(mx, my);
      }
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Explosion particles
  for (const p of rc.particles) {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = t * p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    if (p.shape === 'circle') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (0.45 + 0.55 * t), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(-p.size * 0.2, -p.size * 0.2, p.size * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'star') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? p.size * 1.2 : p.size * 0.45;
        const ang = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'shard') {
      ctx.fillStyle = p.color;
      roundRect(ctx, -p.size * 0.7, -p.size * 0.45, p.size * 1.4, p.size * 0.9, 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.5, p.size * 0.2 * t);
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (1.8 - t), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Floating score & combo popups
  for (const ft of rc.floatingTexts) {
    const t = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.5);
    ctx.translate(ft.x, ft.y);
    ctx.scale(ft.scale, ft.scale);
    ctx.font = `700 ${Math.max(15, Math.round(cellSize * 0.4))}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(45, 16, 34, 0.85)';
    ctx.strokeText(ft.text, 0, 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, 0, 0);
    if (ft.subText) {
      ctx.font = `700 ${Math.max(11, Math.round(cellSize * 0.25))}px Nunito, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeText(ft.subText, 0, cellSize * 0.32);
      ctx.fillStyle = '#fff9c4';
      ctx.fillText(ft.subText, 0, cellSize * 0.32);
    }
    ctx.restore();
  }

  ctx.restore(); // End shake

  return { boardX, boardY, boardSize, cellSize };
}
