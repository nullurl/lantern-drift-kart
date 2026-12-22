// Tiny WebAudio synth: engine hum, pickup chime, boost whoosh, spin wobble.
// Everything is generated; no audio files, no network.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      engine.connect(filter).connect(engineGain).connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  function blip(freqA, freqB, seconds, type = 'sine', volume = 0.16) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }
  return {
    unlock: ensure,
    engine(speedRatio, boosting) {
      if (!ctx || !engine) return;
      engine.frequency.value = 62 + speedRatio * 190 + (boosting ? 46 : 0);
      engineGain.gain.value = 0.018 + speedRatio * 0.03;
    },
    pickup() { blip(880, 1560, 0.16, 'triangle', 0.2); },
    boost() { blip(240, 980, 0.34, 'sawtooth', 0.1); },
    spin() { blip(720, 140, 0.5, 'square', 0.09); },
    count(final) { blip(final ? 1046 : 523, final ? 1046 : 523, final ? 0.5 : 0.18, 'triangle', 0.22); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, f, 0.34, 'triangle', 0.2), i * 130)); },
  };
}
