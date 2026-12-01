// VOIDLANTERN — deterministic screenshot scenes. Each shot builds a fixed
// world state from a seed, renders exactly one frame and stops: the same
// shot always produces the same picture, which is what the screenshots
// in screenshots/ are. Real gameplay never takes this path.

import { W, H, PLAYER, ENEMY } from './config.js';
import { mulberry32, range } from './random.js';
import { createWorld, startGame } from './world.js';

function baseWorld(seed, round, score, lives) {
  const w = createWorld();
  startGame(w);
  w.round = round;
  w.score = score;
  w.lives = lives;
  w.spawnQueue = [];
  return w;
}

function addEnemy(w, type, x, y, rng) {
  const def = ENEMY[type];
  const e = {
    type,
    x, y,
    r: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed,
    score: def.score,
    color: def.color,
    t: range(rng, 0, 3),
    baseY: y,
    fireTimer: 1.5,
    dashState: 0,
    dashTimer: 0,
    entered: true,
  };
  w.enemies.push(e);
  return e;
}

function addBullet(w, x, y, vy = 0) {
  w.bullets.push({ x, y, vx: 760, vy, r: 5, damage: 1 });
}

function burst(w, x, y, color, n, rng) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const v = 60 + rng() * 160;
    const life = 0.4 + rng() * 0.5;
    w.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life,
      maxLife: life,
      size: 2 + rng() * 3,
      color,
    });
  }
}

function placeShard(w, x, y) {
  w.pickups.push({ kind: 'shard', x, y, vx: -60, vy: 0, r: 9, t: 0.4 });
}

export const Shots = {
  // Title screen: the lantern-ship idles over the starfield.
  start(w) {
    w.phase = 'title';
    w.best = 7320;
    w.player.x = 300;
    w.player.y = 240;
    const rng = mulberry32(11);
    addEnemy(w, 'mote', 980, 150, rng);
    addEnemy(w, 'weaver', 1080, 330, rng);
    addEnemy(w, 'mote', 880, 390, rng);
  },

  // Mid-action, round 2: bullets out, three enemy types in, shards to grab.
  play(w) {
    w.phase = 'playing';
    const rng = mulberry32(22);
    w.round = 2;
    w.score = 1250;
    w.lives = 3;
    w.kills = 8;
    w.player.x = 210;
    w.player.y = 240;
    w.player.spread = 6;
    addBullet(w, 320, 232);
    addBullet(w, 360, 240);
    addBullet(w, 400, 248);
    addBullet(w, 330, 210, -40);
    addEnemy(w, 'mote', 700, 150, rng);
    addEnemy(w, 'weaver', 820, 300, rng);
    addEnemy(w, 'dasher', 900, 200, rng);
    addEnemy(w, 'bulwark', 1020, 380, rng);
    addEnemy(w, 'mote', 760, 420, rng);
    addEnemy(w, 'weaver', 1120, 120, rng);
    burst(w, 640, 190, '#ff5d8f', 14, rng);
    burst(w, 980, 330, '#ffb02e', 10, rng);
    placeShard(w, 620, 300);
    placeShard(w, 560, 350);
    w.floats.push({ x: 640, y: 170, text: '+100', color: '#ff5d8f', life: 0.9 });
    w.ebullets.push({ x: 900, y: 330, vx: -190, vy: 30, r: 6 });
  },

  // Boss round: the Void Maw holds the right side, radial fire everywhere.
  boss(w) {
    w.phase = 'playing';
    const rng = mulberry32(33);
    w.round = 4;
    w.score = 4860;
    w.lives = 2;
    w.kills = 12;
    w.player.x = 190;
    w.player.y = 300;
    w.player.shield = 8;
    const maw = addEnemy(w, 'maw', 1020, 240, rng);
    maw.hp = 34;
    addEnemy(w, 'mote', 820, 130, rng);
    addEnemy(w, 'weaver', 860, 390, rng);
    addBullet(w, 300, 292);
    addBullet(w, 340, 300);
    addBullet(w, 380, 308);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      w.ebullets.push({
        x: 1020 + Math.cos(a) * 80,
        y: 240 + Math.sin(a) * 80,
        vx: Math.cos(a) * 150,
        vy: Math.sin(a) * 150,
        r: 6,
      });
    }
    burst(w, 700, 240, '#ff3d5e', 18, rng);
    w.floats.push({ x: 640, y: 90, text: 'WARNING — VOID MAW', color: '#ff3d5e', life: 1.0 });
  },

  // Game over: final score on the dark overlay, wreckage still glowing.
  over(w) {
    w.phase = 'over';
    const rng = mulberry32(44);
    w.round = 5;
    w.score = 4860;
    w.best = 7320;
    w.lives = 0;
    w.player.x = 210;
    w.player.y = 240;
    burst(w, 210, 240, '#eaf6ff', 30, rng);
    burst(w, 260, 200, '#ff9d2e', 16, rng);
    addEnemy(w, 'mote', 900, 160, rng);
    addEnemy(w, 'weaver', 1040, 340, rng);
  },
};

// Build the world for one named shot. Returns the world, ready to render.
export function buildShot(name, seed = 1) {
  const w = baseWorld(seed, 1, 0, 3);
  const shot = Shots[name];
  if (!shot) throw new Error(`unknown shot: ${name}`);
  shot(w);
  return w;
}

export { W, H, PLAYER };
