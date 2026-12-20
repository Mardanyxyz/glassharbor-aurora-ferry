// All sound is synthesised with WebAudio: twin-prop engine, wind, chimes and thuds.
// Nothing is loaded from disk or network, and audio only starts after a user gesture.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function ensureContext() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 700;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    wind.connect(windFilter).connect(windGain).connect(ctx.destination);
    wind.start();
    return true;
  }

  function tone(freq, seconds, type = "sine", volume = 0.16, slideTo = null) {
    if (!ensureContext() || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    updateEngine(throttle, speed, flying) {
      if (!ctx || muted) return;
      const target = flying ? 0.028 + throttle * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + throttle * 68, ctx.currentTime, 0.12);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.05, speed / 3400) : 0, ctx.currentTime, 0.2);
    },
    ringChime(combo) { tone(880 + combo * 90, 0.32, "sine", 0.18); tone(1320 + combo * 90, 0.4, "sine", 0.1); },
    chargeTick() { tone(1560, 0.09, "triangle", 0.05); },
    lighthouseChord() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.8, "sine", 0.14), i * 90)); },
    warningBeep() { tone(1180, 0.12, "square", 0.05); },
    touchdown() { tone(96, 0.35, "sine", 0.3, 48); tone(220, 0.18, "triangle", 0.12, 140); },
    crash() { tone(70, 0.7, "sawtooth", 0.28, 34); },
    click() { tone(660, 0.07, "triangle", 0.1); },
  };
}
