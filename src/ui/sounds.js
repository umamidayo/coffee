'use strict';
// Reminder sounds, made on the spot: [note in Hz, start, length, loudness].
(() => {
  const SOUNDS = {
    none: [],
    chime: [[659, 0, 1.4, 0.18], [880, 0.16, 1.5, 0.18], [1319, 0.32, 1.9, 0.13]],
    bell: [[784, 0, 2.2, 0.19], [1570, 0, 1.3, 0.07], [2350, 0, 0.7, 0.04], [784, 0.75, 2.2, 0.17], [1570, 0.75, 1.3, 0.06]],
    soft: [[392, 0, 0.9, 0.18], [523, 0.28, 1.3, 0.18]],
  };
  let ctx = null;
  window.playSound = (name) => {
    const notes = SOUNDS[name] || [];
    if (!notes.length) return;
    if (!ctx) ctx = new AudioContext();
    ctx.resume();
    for (const [hz, start, length, loud] of notes) {
      const tone = ctx.createOscillator();
      const level = ctx.createGain();
      const t = ctx.currentTime + 0.03 + start;
      tone.frequency.value = hz;
      level.gain.setValueAtTime(0, t);
      level.gain.linearRampToValueAtTime(loud, t + 0.012);
      level.gain.exponentialRampToValueAtTime(0.0001, t + length);
      tone.connect(level).connect(ctx.destination);
      tone.start(t);
      tone.stop(t + length);
    }
  };
})();
