/* ═══════════════════════════════════════════════
   sound.js  –  Web Audio API sound engine
   All sounds synthesised – no external files needed.
═══════════════════════════════════════════════ */

const Sound = (() => {
  let ctx = null;
  let enabled = true;

  function getCtx() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) { /* unavailable */ }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, type, startTime, duration, peakGain, fadeStart) {
    const c = getCtx();
    if (!c || !enabled) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.setValueAtTime(peakGain, startTime + fadeStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  /* Short tap when placing a photo */
  function playPlace(isP1) {
    const c = getCtx();
    if (!c || !enabled) return;
    const t = c.currentTime;
    tone(isP1 ? 660 : 440, 'sine',     t,       0.15, 0.3, 0.05);
    tone(isP1 ? 880 : 554, 'triangle', t + 0.06, 0.1, 0.2, 0.04);
  }

  /* Glass-shatter-like noise burst */
  function playShatter() {
    const c = getCtx();
    if (!c || !enabled) return;
    // White noise burst
    const bufferSize = c.sampleRate * 0.6;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.15));
    const src = c.createBufferSource();
    src.buffer = buffer;
    // High-pass filter to make it crispy
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2000;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.6, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
    src.stop(c.currentTime + 0.6);

    // Add some high-pitched tones for glass shards
    const freqs = [2200, 3100, 4000, 1800];
    freqs.forEach((f, i) => {
      tone(f, 'sine', c.currentTime + i * 0.04, 0.3, 0.12, 0.05);
    });
  }

  /* Win fanfare */
  function playWin() {
    const c = getCtx();
    if (!c || !enabled) return;
    const t = c.currentTime;
    const melody = [523, 659, 784, 1047, 1319];
    melody.forEach((f, i) => {
      tone(f,     'sine',     t + i * 0.11, 0.25, 0.35, 0.08);
      tone(f * 2, 'triangle', t + i * 0.11, 0.18, 0.12, 0.06);
    });
  }

  /* Draw chime */
  function playDraw() {
    const c = getCtx();
    if (!c || !enabled) return;
    const t = c.currentTime;
    tone(440, 'sine',     t,        0.2, 0.25, 0.1);
    tone(370, 'sine',     t + 0.2,  0.2, 0.25, 0.1);
    tone(330, 'triangle', t + 0.4,  0.3, 0.2,  0.12);
  }

  /* Button click */
  function playClick() {
    const c = getCtx();
    if (!c || !enabled) return;
    tone(900, 'square', c.currentTime, 0.06, 0.1, 0.02);
  }

  /* Upload confirm */
  function playUpload() {
    const c = getCtx();
    if (!c || !enabled) return;
    const t = c.currentTime;
    tone(600, 'sine', t,       0.1, 0.2, 0.04);
    tone(800, 'sine', t + 0.1, 0.1, 0.2, 0.04);
  }

  function toggle() {
    enabled = !enabled;
    return enabled;
  }
  function setEnabled(val) { enabled = !!val; }
  function isEnabled() { return enabled; }

  return { playPlace, playShatter, playWin, playDraw, playClick, playUpload, toggle, setEnabled, isEnabled };
})();
