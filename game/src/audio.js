// Taman Embun — all sound is synthesised in WebAudio, no audio files.
// One job: short effects for every action, plus a quiet garden melody.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  const MELODY = [523, 659, 784, 659, 880, 784, 659, 587];
  let noteIndex = 0;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    const g = ac.createGain();
    src.buffer = buf;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(g).connect(ac.destination);
    src.start(t0);
  }

  function startMusic() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const freq = MELODY[noteIndex % MELODY.length];
      noteIndex += 1;
      tone(freq, 0.5, 'sine', 0.05);
      if (noteIndex % 4 === 0) tone(freq / 2, 0.9, 'triangle', 0.04);
    }, 620);
  }

  return {
    unlock() { ensure(); startMusic(); },
    setMuted(next) { muted = next; },
    isMuted() { return muted; },
    click() { tone(700, 0.06, 'square', 0.05); },
    plant() { tone(420, 0.12, 'sine', 0.12, 0, 620); },
    water() { noise(0.25, 0.12); tone(900, 0.2, 'sine', 0.05, 0, 500); },
    harvest() { tone(660, 0.1, 'triangle', 0.12); tone(880, 0.14, 'triangle', 0.12, 0.09); },
    coin() { tone(1320, 0.1, 'sine', 0.1); tone(1760, 0.16, 'sine', 0.1, 0.08); },
    weed() { tone(180, 0.15, 'sawtooth', 0.07, 0, 120); },
    buy() { tone(520, 0.08, 'square', 0.06); tone(780, 0.1, 'square', 0.06, 0.07); },
    deny() { tone(160, 0.18, 'sawtooth', 0.08, 0, 110); },
    dayEnd() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, i * 0.11)); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, i * 0.13)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, i * 0.16)); },
  };
}
