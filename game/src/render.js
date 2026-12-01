// VOIDLANTERN — everything the eye sees: starfield, nebula, ship,
// enemies, bullets, particles, HUD and the title / pause / game-over
// overlays. All drawing is plain Canvas 2D, no images, no network.

import { W, H, PLAYER, COLORS, POWER } from './config.js';

// Power durations, kept beside the HUD that draws them.
const POWER_SPREAD_MAX = POWER.spreadSeconds;
const POWER_RAPID_MAX = POWER.rapidSeconds;
const POWER_SHIELD_MAX = POWER.shieldSeconds;

// ---- pre-rendered background -------------------------------------------------

let nebulaCanvas = null;

function buildNebula() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, COLORS.bg1);
  grad.addColorStop(1, COLORS.bg0);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  const blobs = [
    [220, 120, 260, 'rgba(64, 80, 220, 0.20)'],
    [640, 380, 300, 'rgba(160, 60, 200, 0.14)'],
    [1080, 110, 240, 'rgba(30, 160, 190, 0.16)'],
    [880, 260, 190, 'rgba(255, 90, 120, 0.07)'],
    [420, 420, 200, 'rgba(255, 176, 46, 0.06)'],
  ];
  for (const [x, y, r, color] of blobs) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Vignette: dark corners pull the eye to the playfield.
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  return c;
}

// ---- sprites, drawn once to offscreen canvases ------------------------------

function glowSprite(draw, size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  draw(g);
  return c;
}

function shipSprite() {
  return glowSprite((g) => {
    g.shadowColor = '#59d8ff';
    g.shadowBlur = 14;
    g.fillStyle = '#bff1ff';
    g.beginPath();
    g.moveTo(20, 0);
    g.lineTo(-12, -11);
    g.lineTo(-7, 0);
    g.lineTo(-12, 11);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#ffd23e';
    g.beginPath();
    g.arc(2, 0, 4.5, 0, Math.PI * 2);
    g.fill();
    // Engine flame.
    g.fillStyle = '#ff9d2e';
    g.beginPath();
    g.moveTo(-12, -5);
    g.lineTo(-24, 0);
    g.lineTo(-12, 5);
    g.closePath();
    g.fill();
  }, 56);
}

function enemySprite(type, color) {
  const size = type === 'maw' ? 150 : 64;
  return glowSprite((g) => {
    g.shadowColor = color;
    g.shadowBlur = 12;
    g.fillStyle = color;
    g.strokeStyle = color;
    g.lineWidth = 2;
    if (type === 'mote') {
      g.beginPath();
      g.moveTo(-13, 0);
      g.lineTo(10, -10);
      g.lineTo(10, 10);
      g.closePath();
      g.fill();
    } else if (type === 'weaver') {
      g.beginPath();
      g.moveTo(0, -14);
      g.lineTo(12, 0);
      g.lineTo(0, 14);
      g.lineTo(-12, 0);
      g.closePath();
      g.fill();
      g.fillStyle = '#0b1030';
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
    } else if (type === 'dasher') {
      g.beginPath();
      g.moveTo(14, 0);
      g.lineTo(-8, -9);
      g.lineTo(-4, 0);
      g.lineTo(-8, 9);
      g.closePath();
      g.fill();
    } else if (type === 'bulwark') {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * 20;
        const y = Math.sin(a) * 20;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, 8, 0, Math.PI * 2);
      g.stroke();
    } else {
      // maw: a ringed void with a hungry eye.
      g.lineWidth = 5;
      g.beginPath();
      g.arc(0, 0, 58, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = 'rgba(255, 61, 94, 0.25)';
      g.beginPath();
      g.arc(0, 0, 58, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(0, 0, 20, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ff3d5e';
      g.beginPath();
      g.arc(0, 0, 11, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.fillStyle = color;
        g.beginPath();
        g.arc(Math.cos(a) * 40, Math.sin(a) * 40, 5, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, size);
}

const sprites = {};
function spriteFor(type, color) {
  const key = `${type}:${color}`;
  if (!sprites[key]) sprites[key] = enemySprite(type, color);
  return sprites[key];
}
let ship = null;
function shipImage() {
  if (!ship) ship = shipSprite();
  return ship;
}

// ---- starfield -----------------------------------------------------------------

export function createStars() {
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = [60, 45, 30][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.6 + layer * 0.5 + Math.random() * 0.7,
        tw: Math.random() * Math.PI * 2,
      });
    }
    layers.push({ stars, speed: [14, 34, 70][layer] });
  }
  return layers;
}

function drawStars(ctx, layers, dt, time) {
  ctx.save();
  for (const layer of layers) {
    for (const s of layer.stars) {
      s.x -= layer.speed * dt;
      if (s.x < -2) {
        s.x = W + 2;
        s.y = Math.random() * H;
      }
      const a = 0.45 + 0.4 * Math.sin(time * 2 + s.tw);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfeaff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- world drawing ---------------------------------------------------------------

export function drawWorld(ctx, w, layers, dt) {
  if (!nebulaCanvas) nebulaCanvas = buildNebula();
  ctx.save();
  if (w.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  ctx.drawImage(nebulaCanvas, 0, 0);
  drawStars(ctx, layers, dt, w.time);

  // Pickups.
  for (const pk of w.pickups) {
    const pulse = 1 + 0.18 * Math.sin(pk.t * 6);
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.scale(pulse, pulse);
    if (pk.kind === 'shard') {
      ctx.shadowColor = '#ffd23e';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
    } else {
      const colors = { spread: '#7ef0ff', rapid: '#ffb02e', shield: '#59ffa0' };
      const letters = { spread: 'S', rapid: 'R', shield: 'H' };
      ctx.shadowColor = colors[pk.kind];
      ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(5, 8, 20, 0.85)';
      ctx.strokeStyle = colors[pk.kind];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = colors[pk.kind];
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letters[pk.kind], 0, 1);
    }
    ctx.restore();
  }

  // Enemies.
  for (const e of w.enemies) {
    const img = spriteFor(e.type, e.color);
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.type === 'dasher' && e.dashState === 1) {
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(w.time * 24);
    }
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
    if (e.maxHp > 2) {
      const bw = e.r * 2;
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(e.x - bw / 2, e.y - e.r - 10, bw, 4);
      ctx.fillStyle = e.color;
      ctx.fillRect(e.x - bw / 2, e.y - e.r - 10, bw * (e.hp / e.maxHp), 4);
    }
  }

  // Enemy bullets.
  for (const b of w.ebullets) {
    ctx.save();
    ctx.shadowColor = '#ff3d5e';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff6b85';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Player bullets.
  for (const b of w.bullets) {
    ctx.save();
    ctx.shadowColor = '#59d8ff';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#cfeeff';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Player ship (blink while invulnerable).
  if (w.phase !== 'over') {
    const p = w.player;
    const blink = p.invuln > 0 && Math.floor(w.time * 14) % 2 === 0;
    if (!blink) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.shield > 0) {
        ctx.strokeStyle = 'rgba(89, 255, 160, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 28 + Math.sin(w.time * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.drawImage(shipImage(), -28, -28);
      ctx.restore();
    }
  }

  // Particles.
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score text.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of w.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ---- HUD -------------------------------------------------------------------------

function pad(n, len = 6) {
  return String(Math.max(0, Math.floor(n))).padStart(len, '0');
}

export function drawHUD(ctx, w) {
  const p = w.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // Score, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('SCORE', 18, 22);
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(pad(w.score), 18, 48);

  // Lives as little ships, under the score.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('LIVES', 18, 74);
  for (let i = 0; i < Math.max(0, w.lives); i++) {
    ctx.save();
    ctx.translate(66 + i * 26, 70);
    ctx.scale(0.55, 0.55);
    ctx.drawImage(shipImage(), -28, -28);
    ctx.restore();
  }

  // Round, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('ROUND', W - 18, 22);
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(pad(w.round, 2), W - 18, 48);
  // Wave progress: how much of the round is left.
  const remaining = w.spawnQueue.length + w.enemies.length;
  const total = remaining + w.kills;
  if (w.phase === 'playing' && total > 0) {
    const frac = w.kills / total;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(W - 168, 60, 150, 5);
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(W - 168, 60, 150 * frac, 5);
  }

  // Active power-ups, top-center.
  const powers = [];
  if (p.spread > 0) powers.push(['SPREAD', p.spread, POWER_SPREAD_MAX]);
  if (p.rapid > 0) powers.push(['RAPID', p.rapid, POWER_RAPID_MAX]);
  if (p.shield > 0) powers.push(['SHIELD', p.shield, POWER_SHIELD_MAX]);
  ctx.textAlign = 'center';
  powers.forEach(([name, left, max], i) => {
    const x = W / 2 + (i - (powers.length - 1) / 2) * 120;
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(name, x, 22);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x - 45, 30, 90, 5);
    ctx.fillStyle = COLORS.ok;
    ctx.fillRect(x - 45, 30, 90 * (left / max), 5);
  });

  // Bottom-left: best score. Bottom-right: credits.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`BEST  ${pad(w.best)}`, 18, H - 16);
  ctx.textAlign = 'right';
  ctx.fillText(`CREDIT  ${pad(w.credits, 2)}`, W - 18, H - 16);

  // Round banner during the breather.
  if (w.phase === 'breather') {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.accent;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.shadowColor = COLORS.accent;
    ctx.shadowBlur = 22;
    ctx.fillText(`ROUND ${w.round}`, W / 2, H / 2 - 10);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.hud;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('GET READY', W / 2, H / 2 + 24);
  }
  ctx.restore();
}

// ---- overlays ----------------------------------------------------------------------

export function drawTitle(ctx, w) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = '#59d8ff';
  ctx.shadowBlur = 30;
  ctx.fillText('VOIDLANTERN', W / 2, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('A NEON ARCADE SHOOTER — HOLD THE LIGHT, BURN THE VOID', W / 2, 186);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('ARROWS / WASD or MOUSE to fly  •  SPACE or CLICK to fire', W / 2, 250);
  ctx.fillText('P pause  •  M mute  •  C insert coin  •  R restart', W / 2, 276);
  const blink = Math.floor(w.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO START', W / 2, 340);
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`BEST  ${pad(w.best)}`, W / 2, 400);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 14, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, H / 2 - 6);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press P to keep flying', W / 2, H / 2 + 26);
  ctx.restore();
}

export function drawGameOver(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 14, 0.68)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', W / 2, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', W / 2, 205);
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(pad(w.score), W / 2, 252);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`BEST  ${pad(w.best)}    •    ROUNDS CLEARED  ${Math.max(0, w.round - 1)}`, W / 2, 292);
  const blink = Math.floor(w.time * 1.6) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', W / 2, 350);
  }
  ctx.restore();
}
