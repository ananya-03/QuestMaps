let audioContext = null;
let musicInterval = null;
let masterGain = null;
let compressor = null;

function getContext() {
  if (typeof window === 'undefined') {
    return null;
  }

  if (!audioContext) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    audioContext = AudioCtx ? new AudioCtx() : null;
  }

  return audioContext;
}

function getOutput() {
  const ctx = getContext();
  if (!ctx) {
    return null;
  }

  if (!masterGain) {
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.18;
  }

  if (!compressor) {
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 18;
    compressor.ratio.value = 10;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);
  }

  return masterGain;
}

function beep({ frequency, duration, type = 'square', delay = 0, gain = 0.03 }) {
  const ctx = getContext();
  const output = getOutput();
  if (!ctx || !output) {
    return;
  }

  const now = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const volume = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  volume.gain.setValueAtTime(0.0001, now);
  volume.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  oscillator.connect(volume);
  volume.connect(output);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.02);
}

export function primeAudio() {
  const ctx = getContext();
  if (ctx?.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function playUnlockSound() {
  primeAudio();
  beep({ frequency: 523.25, duration: 0.16, gain: 0.14 });
  beep({ frequency: 659.25, duration: 0.18, delay: 0.08, gain: 0.12 });
  beep({ frequency: 783.99, duration: 0.22, delay: 0.16, gain: 0.1 });
}

export function playTravelStartSound() {
  primeAudio();
  beep({ frequency: 220, duration: 0.12, type: 'sawtooth', gain: 0.12 });
  beep({ frequency: 330, duration: 0.16, delay: 0.08, type: 'sawtooth', gain: 0.1 });
  beep({ frequency: 440, duration: 0.24, delay: 0.17, type: 'triangle', gain: 0.09 });
}

export function playArrivalSound() {
  primeAudio();
  beep({ frequency: 880, duration: 0.12, gain: 0.1 });
  beep({ frequency: 1174.66, duration: 0.16, delay: 0.06, gain: 0.09 });
}

export function playUiClickSound() {
  primeAudio();
  beep({ frequency: 460, duration: 0.06, gain: 0.07 });
}

export function playTargetCycleSound() {
  primeAudio();
  beep({ frequency: 540, duration: 0.05, gain: 0.06 });
}

export function playFoodRecoverySound() {
  primeAudio();
  beep({ frequency: 523.25, duration: 0.08, gain: 0.09 });
  beep({ frequency: 659.25, duration: 0.1, delay: 0.05, gain: 0.08 });
  beep({ frequency: 783.99, duration: 0.14, delay: 0.1, gain: 0.07 });
}

export function playLowLifeWarning() {
  primeAudio();
  beep({ frequency: 180, duration: 0.12, type: 'sawtooth', gain: 0.08 });
  beep({ frequency: 140, duration: 0.14, delay: 0.08, type: 'sawtooth', gain: 0.08 });
}

export function playHungerWarningSound() {
  primeAudio();
  beep({ frequency: 220, duration: 0.09, type: 'square', gain: 0.09 });
  beep({ frequency: 220, duration: 0.09, delay: 0.14, type: 'square', gain: 0.09 });
  beep({ frequency: 164.81, duration: 0.18, delay: 0.28, type: 'sawtooth', gain: 0.08 });
}

export function playMascotDeathSound() {
  primeAudio();
  beep({ frequency: 392, duration: 0.1, type: 'square', gain: 0.12 });
  beep({ frequency: 311.13, duration: 0.14, delay: 0.1, type: 'square', gain: 0.12 });
  beep({ frequency: 246.94, duration: 0.16, delay: 0.22, type: 'sawtooth', gain: 0.12 });
  beep({ frequency: 196, duration: 0.24, delay: 0.36, type: 'sawtooth', gain: 0.11 });
  beep({ frequency: 146.83, duration: 0.42, delay: 0.54, type: 'triangle', gain: 0.1 });
  beep({ frequency: 110, duration: 0.7, delay: 0.82, type: 'triangle', gain: 0.095 });
}

export function startGameMusic() {
  primeAudio();
  stopGameMusic();

  const notes = [261.63, 329.63, 392, 523.25, 587.33, 523.25, 392, 329.63];
  let step = 0;

  musicInterval = window.setInterval(() => {
    const lead = notes[step % notes.length];
    const harmony = notes[(step + 2) % notes.length];
    const bass = notes[(step + 4) % notes.length] / 2;
    beep({ frequency: lead, duration: 0.18, type: 'triangle', gain: 0.055 });
    beep({ frequency: harmony, duration: 0.12, delay: 0.03, type: 'square', gain: 0.035 });
    beep({ frequency: bass, duration: 0.22, delay: 0.05, type: 'sawtooth', gain: 0.04 });
    step += 1;
  }, 260);
}

export function stopGameMusic() {
  if (musicInterval) {
    window.clearInterval(musicInterval);
    musicInterval = null;
  }
}
