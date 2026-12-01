// VOIDLANTERN — tuning and layout constants.
// One screen, 1280 x 480. The player lantern-ship holds the left side;
// the void sends its shapes in from the right, round after round.

export const W = 1280;
export const H = 480;

export const PLAYER = {
  x: 150,
  y: 240,
  radius: 16,
  speed: 360,
  minX: 36,
  maxX: 560,
  minY: 34,
  maxY: 446,
  fireInterval: 0.13,
  bulletSpeed: 760,
  invulnerableSeconds: 2.0,
  startLives: 3,
};

export const BULLET = {
  radius: 5,
  speed: 760,
  damage: 1,
};

export const ENEMY = {
  mote:    { radius: 13, hp: 1, speed: 95,  score: 100, color: '#ff5d8f' },
  weaver:  { radius: 15, hp: 2, speed: 80,  score: 150, color: '#ffb02e' },
  dasher:  { radius: 11, hp: 1, speed: 150, score: 200, color: '#7ef0ff' },
  bulwark: { radius: 24, hp: 5, speed: 42,  score: 300, color: '#b78cff' },
  maw:     { radius: 64, hp: 60, speed: 26,  score: 2000, color: '#ff3d5e' },
};

export const PICKUP = {
  shardScore: 25,
  dropChance: 0.14,
  powerChance: 0.10,
  magnetRadius: 130,
  collectRadius: 26,
};

export const POWER = {
  spreadSeconds: 12,
  rapidSeconds: 10,
  shieldSeconds: 20,
};

export const ROUND = {
  baseCount: 6,
  perRound: 3,
  spawnIntervalStart: 1.15,
  spawnIntervalMin: 0.42,
  clearBonus: 250,
  breatherSeconds: 2.6,
  bossEvery: 4,
};

export const COLORS = {
  bg0: '#05060f',
  bg1: '#0b1030',
  hud: '#eaf6ff',
  hudDim: '#8fa8c8',
  accent: '#ffd23e',
  danger: '#ff3d5e',
  ok: '#59ffa0',
};

export const SHOTS = ['start', 'play', 'boss', 'over'];
