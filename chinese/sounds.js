// 小月 sound effects. Everything is synthesised with Web Audio (no audio files): plucked strings in the
// style of a guzheng, small bells, a wooden block and a gong, all on the Chinese five-note scale (D pentatonic).
//   SFX.play(name, opts)   names: send, receive, checkin, word, micOn, micOff, flip, grade (opts.g, opts.combo),
//                          reviewDone, scene, placement, levelUp, streak, key, wrong, unlock
//   SFX.set({ on, vol })   saved on this phone; SFX.on / SFX.vol read the current values
//   SFX.quiet = () => bool  the app says when 小月's voice or the microphone is busy; nothing plays then
(function () {
  const KEY = 'zh_sfx';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* defaults */ }
  const SFX = { on: saved.on !== false, vol: typeof saved.vol === 'number' ? saved.vol : 0.7, quiet: () => false };

  // D pentatonic: D E F# A B
  const N = { D4: 293.66, A4: 440, B4: 493.88, D5: 587.33, E5: 659.26, Fs5: 739.99, A5: 880, B5: 987.77, D6: 1174.66, E6: 1318.51, Fs6: 1479.98, A6: 1760 };
  const LADDER = [N.D5, N.E5, N.Fs5, N.A5, N.B5, N.D6, N.E6, N.Fs6, N.A6];

  let ctx = null, master = null, noiseBuf = null;
  const ksCache = new Map();
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      master = ctx.createGain(); master.gain.value = SFX.vol;
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  // Wake the audio on the first touch, so sounds that follow a network reply can play too.
  const wake = () => { if (SFX.on) audio(); };
  ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, wake, { capture: true, passive: true }));

  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  // Karplus-Strong plucked string
  function ksBuffer(freq, bright) {
    const k = freq.toFixed(1) + ':' + bright;
    if (ksCache.has(k)) return ksCache.get(k);
    const sr = ctx.sampleRate, n = Math.floor(sr * 1.6), P = Math.max(2, Math.round(sr / freq));
    const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0), ring = new Float32Array(P);
    let prev = 0;
    for (let i = 0; i < P; i++) { prev += bright * ((Math.random() * 2 - 1) - prev); ring[i] = prev; }
    let idx = 0;
    for (let i = 0; i < n; i++) {
      const a = ring[idx], b = ring[(idx + 1) % P];
      d[i] = a; ring[idx] = 0.4985 * (a + b); idx = (idx + 1) % P;
    }
    for (let i = n - 2000; i < n; i++) d[i] *= (n - i) / 2000;
    ksCache.set(k, buf); return buf;
  }
  function pluck(freq, t, amp = 0.5, { bright = 0.55, bend = 0 } = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = ksBuffer(freq, bright);
    if (bend) { s.playbackRate.setValueAtTime(1, t + 0.08); s.playbackRate.linearRampToValueAtTime(1 + bend, t + 0.32); }
    f.type = 'lowpass'; f.frequency.value = Math.min(9000, freq * 7);
    g.gain.setValueAtTime(amp * 1.8, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 1.6);
  }
  function bell(freq, t, amp = 0.3, len = 1.3) {
    [[1, 1, 1], [2.0, 0.42, 0.7], [3.01, 0.2, 0.5], [4.2, 0.12, 0.35], [5.43, 0.06, 0.25]].forEach(([r, a, l]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq * r;
      env(g, t, amp * a, 0.004, len * l);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + len * l + 0.05);
    });
  }
  function noise(t, dur, { type = 'bandpass', f0 = 1000, f1 = f0, q = 1, amp = 0.3, attack = 0.005 } = {}) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, amp, attack, dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + attack + dur + 0.05);
  }
  function tone(t, f0, f1, dur, amp = 0.3, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, amp, 0.004, dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function wood(t, amp = 0.35, f = 950) {
    tone(t, f, f * 0.94, 0.07, amp, 'sine');
    tone(t, f * 1.52, f * 1.45, 0.04, amp * 0.35, 'sine');
    noise(t, 0.02, { f0: 2400, q: 2, amp: amp * 0.5 });
  }
  function gong(t, amp = 0.32) {
    const base = 98;
    [[1, 1, 3.2], [1.48, 0.55, 2.4], [2.02, 0.4, 2.0], [2.7, 0.28, 1.5], [3.24, 0.2, 1.2], [4.13, 0.12, 0.9]].forEach(([r, a, l], i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(base * r * 0.985, t); o.frequency.linearRampToValueAtTime(base * r * (1 + i * 0.002), t + 0.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp * a, t + 0.03 + i * 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + l);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + l + 0.05);
    });
    noise(t, 0.35, { type: 'lowpass', f0: 900, f1: 200, q: 0.5, amp: amp * 0.35 });
  }
  function sparkle(t, n = 5, amp = 0.09) {
    for (let i = 0; i < n; i++) bell(LADDER[4 + Math.floor(Math.random() * 5)] * 2, t + i * 0.055 + Math.random() * 0.02, amp, 0.5);
  }
  const buzz = p => { try { if (SFX.on && navigator.vibrate) navigator.vibrate(p); } catch { /* not supported */ } };

  const SOUNDS = {
    send(t) { tone(t, 320, 760, 0.07, 0.55, 'triangle'); tone(t + 0.012, 520, 900, 0.06, 0.22); },
    receive(t) { bell(N.A5, t, 0.16, 1.0); bell(N.D6, t + 0.11, 0.14, 1.2); },
    checkin(t) { pluck(N.Fs5, t, 0.4); pluck(N.A5, t + 0.08, 0.4); pluck(N.D6, t + 0.16, 0.45); bell(N.D6, t + 0.17, 0.08); },
    word(t) { wood(t, 0.6, 1000); bell(N.E6, t + 0.05, 0.12, 0.6); },
    micOn(t) { tone(t, 660, 660, 0.06, 0.26); tone(t + 0.08, 880, 880, 0.08, 0.26); },
    micOff(t) { tone(t, 880, 880, 0.06, 0.24); tone(t + 0.08, 620, 620, 0.08, 0.24); },
    flip(t) { noise(t, 0.16, { f0: 700, f1: 3600, q: 0.7, amp: 0.6, attack: 0.04 }); },
    grade(t, o = {}) {
      const c = Math.max(0, Math.min(LADDER.length - 1, o.combo || 0));
      if (o.g === 0) { tone(t, 170, 85, 0.16, 0.5); pluck(N.D4, t + 0.02, 0.3, { bright: 0.3 }); }
      else if (o.g === 1) pluck(N.A4, t, 0.38, { bright: 0.45 });
      else if (o.g === 2) { bell(LADDER[c], t, 0.18); pluck(LADDER[c], t, 0.2); }
      else { bell(LADDER[Math.min(c + 1, LADDER.length - 1)], t, 0.18); bell(LADDER[Math.min(c + 3, LADDER.length - 1)], t + 0.07, 0.14); }
    },
    reviewDone(t) {
      [N.D5, N.Fs5, N.A5, N.D6].forEach((f, i) => pluck(f, t + i * 0.09, 0.42));
      bell(N.D6, t + 0.36, 0.18, 1.6); bell(N.Fs6, t + 0.36, 0.1, 1.4); sparkle(t + 0.42);
      buzz([25, 40, 25]);
    },
    scene(t) {
      [N.D5, N.E5, N.Fs5, N.A5].forEach((f, i) => pluck(f, t + i * 0.12, 0.4));
      pluck(N.B5, t + 0.5, 0.42); pluck(N.D6, t + 0.68, 0.48, { bend: 0.03 });
      buzz([20, 30, 20]);
    },
    placement(t) { bell(N.A5, t, 0.16, 1.5); bell(N.D6, t + 0.18, 0.16, 1.6); bell(N.Fs6, t + 0.36, 0.14, 1.8); sparkle(t + 0.5, 3, 0.06); },
    levelUp(t) {
      gong(t);
      LADDER.forEach((f, i) => pluck(f, t + 0.28 + i * 0.06, 0.34));
      const e = t + 0.28 + LADDER.length * 0.06 + 0.05;
      bell(N.D6, e, 0.16, 2); bell(N.Fs6, e, 0.12, 2); bell(N.A6, e, 0.1, 2); sparkle(e + 0.08, 6);
      buzz([30, 50, 30, 50, 80]);
    },
    streak(t) { wood(t, 0.3); wood(t + 0.12, 0.3, 1150); [N.A5, N.B5, N.D6].forEach((f, i) => pluck(f, t + 0.26 + i * 0.07, 0.38)); bell(N.D6, t + 0.48, 0.15, 1.4); buzz([20, 30, 40]); },
    key(t) { wood(t, 0.25, 1500); },
    wrong(t) { tone(t, 160, 90, 0.2, 0.6); noise(t, 0.08, { type: 'lowpass', f0: 400, amp: 0.3 }); buzz(60); },
    unlock(t) { bell(N.Fs5, t, 0.13, 0.9); bell(N.A5, t + 0.08, 0.13, 1.0); bell(N.D6, t + 0.16, 0.15, 1.3); buzz(15); },
  };

  SFX.play = function (name, opts) {
    try {
      if (!SFX.on || !SOUNDS[name] || SFX.quiet()) return;
      const c = audio(); if (!c || c.state !== 'running') { if (c) c.resume().then(() => c.state === 'running' && SOUNDS[name](c.currentTime + 0.02, opts)).catch(() => {}); return; }
      SOUNDS[name](c.currentTime + 0.01, opts);
    } catch { /* sounds are never worth an error */ }
  };
  SFX.set = function (p) {
    if (typeof p.on === 'boolean') SFX.on = p.on;
    if (typeof p.vol === 'number') SFX.vol = Math.max(0, Math.min(1, p.vol));
    try { localStorage.setItem(KEY, JSON.stringify({ on: SFX.on, vol: SFX.vol })); } catch { /* private mode */ }
    if (master) master.gain.setTargetAtTime(SFX.vol, ctx.currentTime, 0.02);
  };
  SFX.names = Object.keys(SOUNDS);
  // Renders one sound without playing it (used to check and export the sounds). Returns the samples.
  SFX.render = async function (name, opts, seconds = 3.5) {
    const keep = [ctx, master, noiseBuf];
    const off = new OfflineAudioContext(1, Math.ceil(44100 * seconds), 44100);
    ctx = off; ksCache.clear();
    const comp = off.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = off.createGain(); master.gain.value = SFX.vol; master.connect(comp); comp.connect(off.destination);
    noiseBuf = off.createBuffer(1, off.sampleRate * 0.5, off.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const vib = navigator.vibrate; navigator.vibrate = () => true;
    try { SOUNDS[name](0.01, opts); } finally { navigator.vibrate = vib; [ctx, master, noiseBuf] = keep; }
    const out = await off.startRendering(); ksCache.clear();
    return out.getChannelData(0);
  };
  window.SFX = SFX;
})();
