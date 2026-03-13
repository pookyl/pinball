let audioCtx = null;

function ensureContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'sine', volume = 0.15) {
  const ctx = ensureContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

function playNoise(duration, volume = 0.08) {
  const ctx = ensureContext();
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
  }

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

const Audio = {
  init() {
    ensureContext();
  },

  bumperHit(scoreValue) {
    const baseFreq = scoreValue >= 500 ? 880 : scoreValue >= 300 ? 660 : 520;
    playTone(baseFreq, 0.12, 'sine', 0.12);
    playTone(baseFreq * 1.5, 0.08, 'sine', 0.06);
  },

  flipperUp() {
    playTone(200, 0.04, 'square', 0.06);
  },

  flipperDown() {
    playTone(150, 0.03, 'square', 0.04);
  },

  launch() {
    playNoise(0.25, 0.1);
    playTone(200, 0.15, 'sawtooth', 0.06);
    setTimeout(() => playTone(400, 0.1, 'sine', 0.05), 80);
  },

  drain() {
    const ctx = ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(500, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.5);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  },

  targetHit() {
    playTone(1000, 0.06, 'sine', 0.08);
    setTimeout(() => playTone(1200, 0.06, 'sine', 0.06), 50);
  },

  slingshotHit() {
    playTone(350, 0.08, 'triangle', 0.08);
  },

  milestone() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.15, 'sine', 0.08), i * 80);
    });
  },

  multiballActivate() {
    const notes = [440, 554, 659, 880, 1047, 1319];
    notes.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.18, 'sine', 0.1), i * 60);
    });
    setTimeout(() => playNoise(0.15, 0.06), 350);
    setTimeout(() => playTone(1319, 0.3, 'triangle', 0.08), 380);
  },

  rampComplete() {
    playNoise(0.08, 0.04);
    const notes = [660, 880, 1100, 1320, 1760];
    notes.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.12, 'sine', 0.09), i * 50);
    });
    setTimeout(() => playTone(1760, 0.25, 'triangle', 0.06), 280);
  },

  spinnerTick() {
    playTone(2400, 0.025, 'sine', 0.04);
  },

  kickbackFire() {
    playNoise(0.12, 0.1);
    playTone(300, 0.08, 'sawtooth', 0.08);
    setTimeout(() => playTone(600, 0.1, 'sine', 0.06), 40);
    setTimeout(() => playTone(900, 0.08, 'sine', 0.05), 80);
  },

  loopComplete() {
    const notes = [523, 659, 784, 1047, 1319, 1568];
    notes.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.2, 'sine', 0.12), i * 55);
    });
    setTimeout(() => {
      playTone(1568, 0.4, 'triangle', 0.08);
      playTone(2093, 0.35, 'sine', 0.06);
    }, 340);
    setTimeout(() => playNoise(0.2, 0.06), 380);
  },

  gameOver() {
    const notes = [400, 350, 300, 200];
    notes.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.3, 'sine', 0.1), i * 150);
    });
  },
};

export default Audio;
