/* 大厂直聘 · 程序化声音引擎，无外部音频资源 */
const SFX = (() => {
  let ctx, master, drone, heartTimer, whisperTimer, melodyTimer;
  const t = () => ctx.currentTime;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = .86; master.connect(ctx.destination);
    } catch (_) { ctx = null; }
  }
  const ready = () => !!ctx;
  function noise(sec) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function tone(freq, at, dur, vol, type = 'sine', slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + dur);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .012);
    g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    o.connect(g); g.connect(master); o.start(at); o.stop(at + dur + .04);
  }
  function hit(at, dur, vol, freq = 900, type = 'lowpass') {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise(dur + .05); f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(at); s.stop(at + dur + .05);
  }
  function ding(evil) {
    if (!ready()) return; const n = t();
    if (!evil) { tone(880, n, .22, .22); tone(1175, n + .1, .3, .18); }
    else { tone(880, n, .7, .22, 'sine', 510); tone(932, n + .16, .8, .18, 'sine', 392); }
  }
  function knock(count = 3, gap = .34, vol = .8) {
    if (!ready()) return; const n = t();
    for (let i = 0; i < count; i++) { tone(96, n + i * gap, .2, vol, 'sine', 42); hit(n + i * gap, .06, vol * .45, 760); }
  }
  function step(vol = .3) { if (!ready()) return; const n = t(); tone(66, n, .16, vol, 'sine', 34); hit(n, .05, vol * .36, 420); }
  function droneOn(level = 1) {
    if (!ready()) return;
    if (!drone) {
      const gain = ctx.createGain(); gain.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 150; lp.Q.value = .7;
      const osc = [43, 43.7, 86.2].map((f, i) => { const o = ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'sine'; o.frequency.value = f; o.connect(lp); o.start(); return o; });
      const src = ctx.createBufferSource(); src.buffer = noise(4); src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 1.2;
      const ng = ctx.createGain(); ng.gain.value = .22; src.connect(bp); bp.connect(ng); ng.connect(lp); src.start();
      lp.connect(gain); gain.connect(master);
      drone = { gain, osc, src };
    }
    drone.gain.gain.cancelScheduledValues(t()); drone.gain.gain.linearRampToValueAtTime(.055 * level, t() + 3);
  }
  function droneOff(fast) { if (drone) { drone.gain.gain.cancelScheduledValues(t()); drone.gain.gain.linearRampToValueAtTime(0, t() + (fast ? .05 : 2)); } }
  function heartbeat(bpm = 72) {
    if (!ready()) return; clearTimeout(heartTimer);
    const beat = () => { const n = t(); tone(56, n, .14, .82, 'sine', 38); tone(50, n + .19, .18, .64, 'sine', 32); heartTimer = setTimeout(beat, 60000 / bpm); };
    beat();
  }
  function heartStop() { clearTimeout(heartTimer); }
  function whisper(dur = 1.5, vol = .15) {
    if (!ready()) return; const n = t();
    const s = ctx.createBufferSource(); s.buffer = noise(dur + .1);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, n);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    for (let i = 0; i < dur * 8; i++) { f.frequency.setValueAtTime(1000 + Math.random() * 2800, n + i / 8); g.gain.linearRampToValueAtTime(Math.random() * vol, n + i / 8 + .05); }
    g.gain.linearRampToValueAtTime(0, n + dur);
    s.connect(f); f.connect(g);
    if (pan) { pan.pan.value = Math.random() > .5 ? -.85 : .85; g.connect(pan); pan.connect(master); } else g.connect(master);
    s.start(n); s.stop(n + dur + .05);
  }
  function whispers(on, every = 6000) { clearInterval(whisperTimer); if (on) whisperTimer = setInterval(() => whisper(1 + Math.random() * 1.4), every); }
  function musicBox(on, vol = .08) {
    clearTimeout(melodyTimer); if (!on || !ready()) return;
    const scale = [523, 587, 622, 523, 523, 587, 622, 523, 622, 698, 784, 0, 622, 698, 784, 0];
    let i = 0, tempo = .48;
    const play = () => {
      const f = scale[i++ % scale.length];
      if (f) { const det = 1 + (Math.random() - .5) * .04; tone(f * det, t(), 1.25, vol); tone(f * 2 * det, t(), .5, vol * .22, 'triangle'); }
      if (i % scale.length === 0) tempo *= 1.1;
      melodyTimer = setTimeout(play, tempo * 1000 * (0.88 + Math.random() * .28));
    };
    play();
  }
  function staticBurst(dur = .35, vol = .25) { if (ready()) hit(t(), dur, vol, 5600, 'highpass'); }
  function scream() {
    if (!ready()) return; const n = t();
    const ws = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 9); }
    ws.curve = curve;
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.86, n + .025); g.gain.setValueAtTime(.86, n + 1.1); g.gain.exponentialRampToValueAtTime(.0001, n + 2.05);
    ws.connect(g); g.connect(master);
    [540, 820, 1160, 1660].forEach((fq, k) => {
      const o = ctx.createOscillator(); o.type = k % 2 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(fq, n); o.frequency.linearRampToValueAtTime(fq * 1.22, n + .26); o.frequency.exponentialRampToValueAtTime(fq * .43, n + 1.9);
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 9 + k * 4; vg.gain.value = fq * .065; v.connect(vg); vg.connect(o.frequency);
      const og = ctx.createGain(); og.gain.value = .17; o.connect(og); og.connect(ws); o.start(n); v.start(n); o.stop(n + 2); v.stop(n + 2);
    });
    const s = ctx.createBufferSource(); s.buffer = noise(2); const sg = ctx.createGain(); sg.gain.value = .32; s.connect(sg); sg.connect(ws); s.start(n);
    tone(38, n, 1.4, .86, 'sine', 24);
  }
  function speak(text, opt = {}) {
    try {
      const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().find(v => /zh/i.test(v.lang));
      if (v) u.voice = v; u.lang = 'zh-CN'; u.rate = opt.rate ?? .52; u.pitch = opt.pitch ?? .08; u.volume = opt.volume ?? .85;
      speechSynthesis.speak(u);
    } catch (_) { }
  }
  function sword() {
    if (!ready()) return; const n = t();
    hit(n, .14, .34, 2400, 'bandpass');
    tone(780, n, .16, .26, 'triangle', 190);
    tone(1480, n + .02, .12, .14, 'sine', 520);
  }
  function talisman() {
    if (!ready()) return; const n = t();
    hit(n, .09, .38, 3600, 'highpass');
    tone(523.25, n + .03, .38, .22, 'triangle', 1046.5);
    tone(783.99, n + .07, .42, .18, 'sine', 1567.98);
  }
  function thunder() {
    if (!ready()) return; const n = t();
    hit(n, .55, .65, 900, 'lowpass');
    hit(n, .18, .48, 4200, 'highpass');
    tone(140, n, .72, .52, 'sawtooth', 34);
    tone(62, n + .06, .95, .62, 'sine', 28);
  }
  function bell() {
    if (!ready()) return; const n = t();
    [880, 1318.5, 1760, 2637].forEach((f, i) => tone(f, n + i * .018, 1.45 - i * .22, .22 / (i + 1), 'sine'));
  }
  function purify() {
    if (!ready()) return; const n = t();
    [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone(f, n + i * .13, 1.35, .2, 'sine');
      tone(f * 2, n + i * .13, .75, .07, 'triangle');
    });
  }
  let rainNode = null, rainGain = null;
  function rainOn(vol = .055) {
    if (!ready() || rainNode) return;
    const s = ctx.createBufferSource(); s.buffer = noise(4); s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .65;
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t()); g.gain.linearRampToValueAtTime(vol, t() + 1.4);
    s.connect(f); f.connect(g); g.connect(master); s.start(); rainNode = s; rainGain = g;
  }
  function rainOff() {
    if (!rainNode) return;
    try { rainGain.gain.linearRampToValueAtTime(.0001, t() + .8); const r = rainNode; setTimeout(() => { try { r.stop(); } catch (_) { } }, 900); } catch (_) { }
    rainNode = null; rainGain = null;
  }
  function shield() {
    if (!ready()) return; const n = t();
    tone(330, n, .45, .24, 'triangle', 660);
    tone(990, n + .05, .5, .14, 'sine', 1320);
  }
  function pageTurn() { if (ready()) hit(t(), .08, .12, 2600, 'bandpass'); }
  function pannedNode(pan = 0) {
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(master); return p;
    }
    return master;
  }
  function scareSting() {
    if (!ready()) return; const n = t();
    [293.66, 311.13, 622.25, 1174.66].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i % 2 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * (i % 2 ? 1.18 : .72), n + .85);
      g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.22, n + .018); g.gain.exponentialRampToValueAtTime(.0001, n + 1.05);
      o.connect(g); g.connect(master); o.start(n); o.stop(n + 1.1);
    });
    tone(42, n, .9, .75, 'sine', 24);
    hit(n, .25, .45, 3200, 'bandpass');
  }
  function ghostGroan(pan = 0, vol = .28) {
    if (!ready()) return; const n = t(), dest = pannedNode(pan);
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(165 + Math.random() * 45, n);
    o.frequency.exponentialRampToValueAtTime(92, n + 1.35);
    f.type = 'bandpass'; f.frequency.value = 540; f.Q.value = 3.2;
    g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(vol, n + .3); g.gain.exponentialRampToValueAtTime(.0001, n + 1.45);
    o.connect(f); f.connect(g); g.connect(dest); o.start(n); o.stop(n + 1.5);
  }
  function flickerBuzz() {
    if (!ready()) return; const n = t();
    tone(100, n, .22, .11, 'sawtooth', 96);
    hit(n, .06, .16, 4800, 'highpass');
  }
  function footstep(sprint = false) {
    if (!ready()) return; const n = t();
    hit(n, .055, sprint ? .19 : .11, sprint ? 320 : 240, 'lowpass');
    tone(sprint ? 84 : 68, n, .07, sprint ? .12 : .07, 'sine', 38);
  }
  function ghostStep(pan = 0, vol = .24) {
    if (!ready()) return; const n = t(), dest = pannedNode(pan);
    const s = ctx.createBufferSource(); s.buffer = noise(.16);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420;
    const g = ctx.createGain(); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(vol, n + .015); g.gain.exponentialRampToValueAtTime(.0001, n + .15);
    s.connect(f); f.connect(g); g.connect(dest); s.start(n);
  }
  function hitFlesh() {
    if (!ready()) return; const n = t();
    hit(n, .16, .42, 1600, 'bandpass');
    tone(210, n, .18, .35, 'sawtooth', 68);
    tone(940, n + .03, .22, .16, 'triangle', 320);
  }
  function nailPull() {
    if (!ready()) return; const n = t();
    tone(620, n, .65, .28, 'sawtooth', 1420);
    tone(52, n + .25, .9, .62, 'sine', 26);
    hit(n + .2, .35, .42, 2200, 'bandpass');
  }
  function stopAll() { droneOff(true); heartStop(); whispers(false); rainOff(); clearTimeout(melodyTimer); try { speechSynthesis.cancel(); } catch (_) { } }
  return { init, ding, knock, step, droneOn, droneOff, heartbeat, heartStop, whisper, whispers, musicBox, staticBurst, scream, speak, sword, talisman, thunder, bell, purify, rainOn, rainOff, shield, pageTurn, scareSting, ghostGroan, flickerBuzz, footstep, ghostStep, hitFlesh, nailPull, stopAll };
})();
if (window.speechSynthesis) speechSynthesis.getVoices();
