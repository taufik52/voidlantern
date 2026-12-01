// VOIDLANTERN — synthesized sound effects. No audio files, no network:
// every blip is an oscillator or a short noise burst through WebAudio.
// The context is created lazily on the first player gesture so the game
// also runs silently in a headless screenshot run.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqA, freqB, seconds, type, volume, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + seconds);
    g.gain.setValueAtTime(volume, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass = 1200) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    shoot() {
      tone(920, 420, 0.07, 'square', 0.16);
    },
    enemyDie() {
      noise(0.18, 0.30, 900);
      tone(320, 60, 0.18, 'triangle', 0.25);
    },
    playerHit() {
      noise(0.35, 0.4, 700);
      tone(220, 40, 0.4, 'sawtooth', 0.3);
    },
    shard() {
      tone(1320, 1760, 0.06, 'sine', 0.14);
    },
    powerup() {
      tone(523, 523, 0.09, 'sine', 0.2);
      tone(659, 659, 0.09, 'sine', 0.2, 0.08);
      tone(784, 784, 0.14, 'sine', 0.22, 0.16);
    },
    roundClear() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.18, i * 0.09));
    },
    bossWarn() {
      tone(98, 98, 0.3, 'sawtooth', 0.25);
      tone(98, 98, 0.3, 'sawtooth', 0.25, 0.35);
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.28, 'triangle', 0.22, i * 0.22));
    },
  };
}
