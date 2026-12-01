// VOIDLANTERN — the world: player, enemies, bullets, pickups, particles,
// rounds and scoring. Rendering lives in render.js; this file only moves
// numbers around, so the same state can be stepped headlessly.

import { W, H, PLAYER, BULLET, ENEMY, PICKUP, POWER, ROUND } from './config.js';
import { mulberry32, range, pick, shuffle } from './random.js';

export function createWorld() {
  return {
    phase: 'title', // title | playing | breather | over
    time: 0,
    score: 0,
    best: loadBest(),
    lives: PLAYER.startLives,
    credits: 1,
    round: 1,
    player: freshPlayer(),
    bullets: [],
    enemies: [],
    ebullets: [],
    pickups: [],
    particles: [],
    floats: [],
    spawnQueue: [],
    spawnTimer: 0,
    spawnInterval: ROUND.spawnIntervalStart,
    breatherTimer: 0,
    shake: 0,
    kills: 0,
    bossWarned: false,
  };
}

function loadBest() {
  try {
    return Number(window.localStorage.getItem('voidlantern.best') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('voidlantern.best', String(score));
  } catch {
    // Private mode or headless: best score just lives for the session.
  }
}

function freshPlayer() {
  return {
    x: PLAYER.x,
    y: PLAYER.y,
    fireTimer: 0,
    invuln: 0,
    spread: 0,
    rapid: 0,
    shield: 0,
  };
}

export function startGame(w) {
  w.phase = 'playing';
  w.time = 0;
  w.score = 0;
  w.lives = PLAYER.startLives;
  w.round = 1;
  w.player = freshPlayer();
  w.bullets = [];
  w.enemies = [];
  w.ebullets = [];
  w.pickups = [];
  w.particles = [];
  w.floats = [];
  w.kills = 0;
  w.bossWarned = false;
  buildRound(w, 1);
}

// ---- rounds ---------------------------------------------------------------

function roundIsBoss(n) {
  return n % ROUND.bossEvery === 0;
}

function buildRound(w, n) {
  const rng = mulberry32(0x9e3779b9 ^ (n * 2654435761));
  const count = ROUND.baseCount + ROUND.perRound * (n - 1);
  const queue = [];
  if (roundIsBoss(n)) {
    queue.push('maw');
    for (let i = 0; i < Math.min(4 + n, 10); i++) queue.push('mote');
  } else {
    for (let i = 0; i < count; i++) {
      const roll = rng();
      if (n >= 3 && roll < 0.16) queue.push('bulwark');
      else if (n >= 2 && roll < 0.38) queue.push('weaver');
      else if (n >= 2 && roll < 0.55) queue.push('dasher');
      else queue.push('mote');
    }
  }
  w.spawnQueue = shuffle(rng, queue);
  w.spawnInterval = Math.max(
    ROUND.spawnIntervalMin,
    ROUND.spawnIntervalStart - (n - 1) * 0.09,
  );
  w.spawnTimer = 0.4;
}

function nextRound(w, sfx) {
  w.round += 1;
  w.phase = 'breather';
  w.breatherTimer = ROUND.breatherSeconds;
  w.score += ROUND.clearBonus;
  addFloat(w, W / 2, H / 2 - 60, `ROUND BONUS +${ROUND.clearBonus}`, '#ffd23e');
  if (sfx) sfx.roundClear();
}

// ---- spawning ---------------------------------------------------------------

function spawnEnemy(w, type) {
  const def = ENEMY[type];
  const hpBonus = type === 'maw' ? Math.floor(w.round / ROUND.bossEvery) * 10 : 0;
  const e = {
    type,
    x: W + 40,
    y: 50 + Math.random() * (H - 100),
    r: def.radius,
    hp: def.hp + hpBonus,
    maxHp: def.hp + hpBonus,
    speed: def.speed * (1 + (w.round - 1) * 0.03),
    score: def.score,
    color: def.color,
    t: 0,
    baseY: 0,
    fireTimer: 1.5 + Math.random(),
    dashState: 0,
    dashTimer: 0,
    entered: false,
  };
  e.baseY = e.y;
  if (type === 'maw') {
    e.x = W + 90;
    e.y = H / 2;
    e.baseY = H / 2;
  }
  w.enemies.push(e);
  return e;
}

function firePlayer(w, sfx) {
  const p = w.player;
  const interval = p.rapid > 0 ? PLAYER.fireInterval * 0.55 : PLAYER.fireInterval;
  if (p.fireTimer > 0) return;
  p.fireTimer = interval;
  const shots = p.spread > 0 ? [-0.16, 0, 0.16] : [0];
  for (const a of shots) {
    w.bullets.push({
      x: p.x + 18,
      y: p.y,
      vx: Math.cos(a) * BULLET.speed,
      vy: Math.sin(a) * BULLET.speed,
      r: BULLET.radius,
      damage: BULLET.damage,
    });
  }
  if (sfx) sfx.shoot();
}

function fireAimed(w, from, speed, spread = 0) {
  const p = w.player;
  const dx = p.x - from.x;
  const dy = p.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  const base = Math.atan2(dy, dx) + spread;
  w.ebullets.push({
    x: from.x,
    y: from.y,
    vx: Math.cos(base) * speed,
    vy: Math.sin(base) * speed,
    r: 6,
  });
}

function fireRadial(w, from, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + w.time * 0.3;
    w.ebullets.push({
      x: from.x,
      y: from.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: 6,
    });
  }
}

function explode(w, x, y, color, n, speed = 180) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    const life = 0.5 + Math.random() * 0.5;
    w.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life,
      maxLife: life,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

function addFloat(w, x, y, text, color) {
  w.floats.push({ x, y, text, color, life: 1.1 });
}

function dropPickup(w, x, y, rng) {
  const roll = rng();
  if (roll < PICKUP.powerChance) {
    const kind = pick(rng, ['spread', 'rapid', 'shield']);
    w.pickups.push({ kind, x, y, vx: -70, vy: 0, r: 13, t: 0 });
  } else if (roll < PICKUP.powerChance + PICKUP.dropChance) {
    w.pickups.push({ kind: 'shard', x, y, vx: -60, vy: 0, r: 9, t: 0 });
  }
}

function killEnemy(w, e, sfx) {
  w.score += e.score;
  w.kills += 1;
  addFloat(w, e.x, e.y, `+${e.score}`, e.color);
  explode(w, e.x, e.y, e.color, e.type === 'maw' ? 60 : 16, e.type === 'maw' ? 260 : 180);
  dropPickup(w, e.x, e.y, Math.random);
  if (sfx) sfx.enemyDie();
  if (e.type === 'maw') w.shake = 14;
}

function hurtPlayer(w, sfx) {
  const p = w.player;
  if (p.invuln > 0 || w.phase !== 'playing') return;
  if (p.shield > 0) {
    p.shield = 0;
    p.invuln = 1.2;
    explode(w, p.x, p.y, '#59ffa0', 18, 220);
    if (sfx) sfx.playerHit();
    return;
  }
  w.lives -= 1;
  w.shake = 12;
  explode(w, p.x, p.y, '#eaf6ff', 34, 260);
  if (sfx) sfx.playerHit();
  if (w.lives <= 0) {
    w.phase = 'over';
    if (w.score > w.best) {
      w.best = w.score;
      saveBest(w.best);
    }
    if (sfx) sfx.gameOver();
  } else {
    p.invuln = PLAYER.invulnerableSeconds;
  }
}

// ---- update ---------------------------------------------------------------

export function update(w, dt, input, sfx) {
  w.time += dt;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 26);

  updateParticles(w, dt);
  updateFloats(w, dt);

  if (w.phase === 'title' || w.phase === 'over') {
    updatePickupsDrift(w, dt);
    return;
  }

  // Breather: let the field settle, then open the next round.
  if (w.phase === 'breather') {
    updatePlayer(w, dt, input, sfx, true);
    updateBullets(w, dt);
    updatePickups(w, dt, sfx);
    w.breatherTimer -= dt;
    if (w.breatherTimer <= 0) {
      buildRound(w, w.round);
      w.phase = 'playing';
    }
    return;
  }

  // Playing.
  updatePlayer(w, dt, input, sfx, false);
  updateSpawns(w, dt);
  updateEnemies(w, dt, sfx);
  updateBullets(w, dt);
  updateEBullets(w, dt, sfx);
  updatePickups(w, dt, sfx);
  checkCollisions(w, sfx);

  if (w.phase === 'playing' && w.spawnQueue.length === 0 && w.enemies.length === 0) {
    nextRound(w, sfx);
  }
}

function updatePlayer(w, dt, input, sfx, peaceful) {
  const p = w.player;
  const a = input.axis();
  p.x += a.x * PLAYER.speed * dt;
  p.y += a.y * PLAYER.speed * dt;
  if (input.mouseSeen && !peaceful) {
    // Mouse steers the ship toward the pointer when the pointer moves;
    // keys always win while held, so both controls stay live.
    const dx = input.mouseX - p.x;
    const dy = input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 4 && a.x === 0 && a.y === 0) {
      const pull = Math.min(1, d / 60) * PLAYER.speed * 1.15 * dt;
      p.x += (dx / d) * pull;
      p.y += (dy / d) * pull;
    }
  }
  p.x = Math.max(PLAYER.minX, Math.min(PLAYER.maxX, p.x));
  p.y = Math.max(PLAYER.minY, Math.min(PLAYER.maxY, p.y));
  p.fireTimer = Math.max(0, p.fireTimer - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.spread = Math.max(0, p.spread - dt);
  p.rapid = Math.max(0, p.rapid - dt);
  p.shield = Math.max(0, p.shield - dt);
  if (!peaceful && input.firing()) firePlayer(w, sfx);
}

function updateSpawns(w, dt) {
  if (w.spawnQueue.length === 0) return;
  w.spawnTimer -= dt;
  if (w.spawnTimer > 0) return;
  w.spawnTimer = w.spawnInterval * (0.75 + Math.random() * 0.5);
  const type = w.spawnQueue.shift();
  const e = spawnEnemy(w, type);
  if (type === 'maw' && !w.bossWarned) {
    w.bossWarned = true;
    addFloat(w, W / 2, 90, 'WARNING — VOID MAW', '#ff3d5e');
  }
}

function updateEnemies(w, dt, sfx) {
  const p = w.player;
  for (const e of w.enemies) {
    e.t += dt;
    if (e.type === 'mote') {
      e.x -= e.speed * dt;
      e.y = e.baseY + Math.sin(e.t * 2.2) * 26;
    } else if (e.type === 'weaver') {
      e.x -= e.speed * dt;
      e.y = e.baseY + Math.sin(e.t * 3.4) * 70;
    } else if (e.type === 'dasher') {
      if (e.dashState === 0) {
        e.x -= e.speed * 0.6 * dt;
        e.dashTimer += dt;
        if (e.dashTimer > 1.1 && e.x < W - 120) {
          e.dashState = 1;
          e.dashTimer = 0;
        }
      } else if (e.dashState === 1) {
        e.dashTimer += dt;
        if (e.dashTimer > 0.45) {
          e.dashState = 2;
          e.dashTimer = 0;
        }
      } else {
        e.x -= 520 * dt;
        e.y += (p.y - e.y) * 0.9 * dt;
      }
    } else if (e.type === 'bulwark') {
      if (!e.entered) {
        e.x -= e.speed * dt;
        if (e.x < 880) e.entered = true;
      } else {
        e.y = e.baseY + Math.sin(e.t * 1.1) * 46;
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 2.1;
          fireAimed(w, e, 190);
        }
      }
    } else if (e.type === 'maw') {
      if (!e.entered) {
        e.x -= e.speed * dt;
        if (e.x < 1020) e.entered = true;
      } else {
        e.y = e.baseY + Math.sin(e.t * 0.8) * 90;
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 2.3;
          fireRadial(w, e, 10, 150);
          fireAimed(w, e, 230, 0.12);
          fireAimed(w, e, 230, -0.12);
          if (sfx) sfx.bossWarn();
        }
      }
    }
    if (e.y < 24) e.y = 24;
    if (e.y > H - 24) e.y = H - 24;
  }
  w.enemies = w.enemies.filter((e) => e.x > -90);
}

function updateBullets(w, dt) {
  for (const b of w.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  w.bullets = w.bullets.filter((b) => b.x < W + 30 && b.y > -20 && b.y < H + 20);
}

function updateEBullets(w, dt, sfx) {
  for (const b of w.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  w.ebullets = w.ebullets.filter((b) => b.x > -30 && b.x < W + 30 && b.y > -30 && b.y < H + 30);
}

function updatePickupsDrift(w, dt) {
  for (const pk of w.pickups) {
    pk.x += pk.vx * dt;
    pk.t += dt;
  }
  w.pickups = w.pickups.filter((pk) => pk.x > -30);
}

function updatePickups(w, dt, sfx) {
  const p = w.player;
  for (const pk of w.pickups) {
    pk.t += dt;
    const dx = p.x - pk.x;
    const dy = p.y - pk.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < PICKUP.magnetRadius) {
      const pull = 340 * dt * (1 - d / (PICKUP.magnetRadius + 40));
      pk.x += (dx / d) * pull;
      pk.y += (dy / d) * pull;
    } else {
      pk.x += pk.vx * dt;
    }
    if (d < PICKUP.collectRadius) {
      pk.taken = true;
      if (pk.kind === 'shard') {
        w.score += PICKUP.shardScore;
        addFloat(w, pk.x, pk.y, `+${PICKUP.shardScore}`, '#ffd23e');
        if (sfx) sfx.shard();
      } else if (pk.kind === 'spread') {
        p.spread = POWER.spreadSeconds;
        addFloat(w, pk.x, pk.y, 'SPREAD SHOT', '#7ef0ff');
        if (sfx) sfx.powerup();
      } else if (pk.kind === 'rapid') {
        p.rapid = POWER.rapidSeconds;
        addFloat(w, pk.x, pk.y, 'RAPID FIRE', '#ffb02e');
        if (sfx) sfx.powerup();
      } else if (pk.kind === 'shield') {
        p.shield = POWER.shieldSeconds;
        addFloat(w, pk.x, pk.y, 'SHIELD UP', '#59ffa0');
        if (sfx) sfx.powerup();
      }
    }
  }
  w.pickups = w.pickups.filter((pk) => !pk.taken && pk.x > -30);
}

function updateParticles(w, dt) {
  for (const pt of w.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.985;
    pt.vy *= 0.985;
    pt.life -= dt;
  }
  w.particles = w.particles.filter((pt) => pt.life > 0);
  if (w.particles.length > 420) w.particles.splice(0, w.particles.length - 420);
}

function updateFloats(w, dt) {
  for (const f of w.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  w.floats = w.floats.filter((f) => f.life > 0);
}

function checkCollisions(w, sfx) {
  const p = w.player;
  // Player bullets vs enemies.
  for (const b of w.bullets) {
    for (const e of w.enemies) {
      if (e.hp <= 0) continue;
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      const rr = b.r + e.r;
      if (dx * dx + dy * dy < rr * rr) {
        b.dead = true;
        e.hp -= b.damage;
        explode(w, b.x, b.y, '#ffffff', 3, 90);
        if (e.hp <= 0) killEnemy(w, e, sfx);
        break;
      }
    }
  }
  w.bullets = w.bullets.filter((b) => !b.dead);
  w.enemies = w.enemies.filter((e) => e.hp > 0);

  // Enemy bullets vs player.
  if (p.invuln <= 0) {
    for (const b of w.ebullets) {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const rr = b.r + PLAYER.radius - 4;
      if (dx * dx + dy * dy < rr * rr) {
        b.dead = true;
        hurtPlayer(w, sfx);
        break;
      }
    }
    w.ebullets = w.ebullets.filter((b) => !b.dead);
  }

  // Enemies vs player.
  if (p.invuln <= 0) {
    for (const e of w.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const rr = e.r + PLAYER.radius - 4;
      if (dx * dx + dy * dy < rr * rr) {
        e.hp = 0;
        killEnemy(w, e, null);
        hurtPlayer(w, sfx);
        break;
      }
    }
    w.enemies = w.enemies.filter((e) => e.hp > 0);
  }
}
