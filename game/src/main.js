// VOIDLANTERN — bootstrap and game loop. Owns the canvas, the state
// machine (title -> playing -> breather -> over, plus pause) and the
// screenshot path (?shot=name&seed=n renders one frozen frame).

import { W, H } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, update } from './world.js';
import { createStars, drawWorld, drawHUD, drawTitle, drawPaused, drawGameOver } from './render.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const sfx = createAudio();
const stars = createStars();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 1) || 1;

let world = createWorld();
let paused = false;
let last = performance.now();

function renderFrame(dt) {
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, world, stars, dt);
  if (world.phase === 'title') {
    drawTitle(ctx, world);
  } else {
    drawHUD(ctx, world);
    if (world.phase === 'over') drawGameOver(ctx, world);
    if (paused) drawPaused(ctx);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // Global keys, available in every phase.
  if (input.consume('KeyM')) {
    const muted = sfx.toggleMute();
    void muted;
  }
  if (input.consume('KeyC')) {
    world.credits = Math.min(9, world.credits + 1);
  }

  if (world.phase === 'title') {
    if (input.consume('Enter') || input.consume('Pointer') || input.consume('Space')) {
      sfx.unlock();
      startGame(world);
    }
  } else if (world.phase === 'over') {
    if (input.consume('KeyR') || input.consume('Pointer') || input.consume('Enter')) {
      sfx.unlock();
      startGame(world);
    }
  } else if (input.consume('KeyP') || input.consume('Escape')) {
    paused = !paused;
  }

  if (!paused && world.phase !== 'title') {
    update(world, dt, input, sfx);
  } else if (world.phase === 'title') {
    // Title screen stays alive: starfield drifts behind the logo.
    world.time += dt;
  }

  renderFrame(dt);
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: build the frozen scene, draw it once, stop.
  world = buildShot(shotName, shotSeed);
  // Blink prompts (title / game over) read world.time: 0.3 keeps them lit.
  world.time = 0.3;
  renderFrame(0);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}

// Debug handle: the screenshot scenes and the loop share this object.
window.Voidlantern = {
  world: () => world,
  start: () => startGame(world),
};
