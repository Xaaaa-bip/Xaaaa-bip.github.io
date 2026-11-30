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
  function stopAll() { droneOff(true); heartStop(); whispers(false); clearTimeout(melodyTimer); try { speechSynthesis.cancel(); } catch (_) { } }
  return { init, ding, knock, step, droneOn, droneOff, heartbeat, heartStop, whisper, whispers, musicBox, staticBurst, scream, speak, sword, talisman, thunder, bell, purify, stopAll };
})();
if (window.speechSynthesis) speechSynthesis.getVoices();
