// sound.js — tiny WebAudio beeps, no audio files.
// A single lazily-created context; every effect is one short oscillator
// blip so the game stays fully offline and asset-free.

let ctx = null;

function audioContext() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Play one tone. frequency in Hz, seconds long, quiet triangle wave.
export function beep(frequency = 660, seconds = 0.09, type = 'triangle') {
  try {
    const ac = audioContext();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds);
  } catch {
    // Sound is decoration only; a blocked context must never break play.
  }
}

export const sfx = {
  plant: () => beep(420, 0.08),
  water: () => { beep(300, 0.07); setTimeout(() => beep(520, 0.09), 60); },
  harvest: () => { beep(740, 0.07); setTimeout(() => beep(980, 0.1), 70); },
  coin: () => beep(1180, 0.12, 'square'),
  night: () => beep(196, 0.25, 'sine'),
  error: () => beep(160, 0.12, 'sawtooth'),
};
