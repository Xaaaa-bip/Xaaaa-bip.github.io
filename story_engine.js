/* 《青禾夜谈 · 0404 渡魂录》完整七章沉浸式道士 RPG 引擎 */
(() => {
  const SAVE_KEY = 'qinghe_daoshi_story_v1';
  const $ = s => document.querySelector(s);
  const esc = s => String(s || '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
  const A = n => 'assets/' + n + '.jpg';
  const pad = n => String(n).padStart(2, '0');
  const rnd = a => a[Math.floor(Math.random() * a.length)];

  const defaultSave = () => ({
    chIdx: 0, stepIdx: 0, unlockedCh: 0,
    clues: [], merit: 0, mercy: 0, daoName: '清风道长',
    elapsedSec: 0, talScores: [], endings: [], purified: false,
    started: false
  });

  let ST;
  try { ST = Object.assign(defaultSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); }
  catch (_) { ST = defaultSave(); }
  const saveST = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(ST)); } catch (_) { } };
  const daoName = () => ST.daoName || '清风道长';
  const fmtText = t => String(t || '').replace(/\{DAO\}/g, daoName());
  const fmtTime = sec => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;

  let root = null, timerIv = null, rainRaf = null, activeCleanup = null;

  function ensureRoot() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'storyRoot';
    document.body.appendChild(root);
    return root;
  }

  function addClues(list) {
    if (!list || !list.length) return;
    let added = [];
    list.forEach(id => {
      if (window.STORY_DATA.clues[id] && !ST.clues.includes(id)) {
        ST.clues.push(id);
        added.push(window.STORY_DATA.clues[id].title);
      }
    });
    if (added.length) {
      saveST();
      if (window.SFX) SFX.pageTurn();
      showToast(`📜 收入道士手记：${added.join('、')}`);
      updateTopbar();
    }
  }

  function showToast(msg) {
    const el = $('#toast');
    if (el) {
      el.innerHTML = msg; el.classList.add('show');
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2800);
    }
  }

  function fxTalisman(text = '急急如律令', x = innerWidth / 2, y = innerHeight / 2) {
    const el = document.createElement('div');
    el.className = 'fly-talisman';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.innerHTML = text.split('').slice(0, 5).join('<br>');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }
  function fxSlash(x = innerWidth / 2, y = innerHeight / 2) {
    const el = document.createElement('div');
    el.className = 'slash-fx';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 390);
  }
  function fxThunder() {
    const el = document.createElement('div');
    el.className = 'thunder-fx';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 580);
  }
  function fxPop(txt, cls = 'atk', x = innerWidth / 2, y = innerHeight * .38) {
    const el = document.createElement('div');
    el.className = 'dmg-pop ' + cls;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.textContent = txt;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1050);
  }

  function clearActive() {
    if (activeCleanup) { try { activeCleanup(); } catch (_) { } activeCleanup = null; }
  }

  function startRain(on) {
    cancelAnimationFrame(rainRaf);
    const cv = root && root.querySelector('#stRain');
    if (!cv) return;
    const c = cv.getContext('2d');
    if (!on) { c.clearRect(0, 0, cv.width, cv.height); if (window.SFX) SFX.rainOff(); return; }
    if (window.SFX) SFX.rainOn(.05);
    cv.width = innerWidth; cv.height = innerHeight;
    const drops = Array.from({ length: 85 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, l: 12 + Math.random() * 18, v: 9 + Math.random() * 8 }));
    const loop = () => {
      if (!root.classList.contains('open')) return;
      c.clearRect(0, 0, cv.width, cv.height);
      c.strokeStyle = 'rgba(185,215,245,.32)'; c.lineWidth = 1;
      c.beginPath();
      drops.forEach(d => {
        c.moveTo(d.x, d.y); c.lineTo(d.x - 2.5, d.y + d.l);
        d.y += d.v; d.x -= 1.2;
        if (d.y > cv.height) { d.y = -20; d.x = Math.random() * (cv.width + 60); }
      });
      c.stroke();
      rainRaf = requestAnimationFrame(loop);
    };
    loop();
  }

  function buildShell() {
    ensureRoot();
    root.innerHTML = `
      <div class='st-topbar'>
        <div class='st-chap'>
          <span class='tag' id='stChNum'>序 章</span>
          <b id='stChTitle'>青禾夜谈 · 0404 渡魂录</b>
          <small id='stTimer'>⏱️ 00:00</small>
        </div>
        <div class='st-metrics'>
          <span class='st-pill'>☯️ 功德 <b id='stMerit'>0</b></span>
          <span class='st-pill'>✨ 慈悲 <b id='stMercy'>0</b></span>
          <div class='st-nav-btns'>
            <button class='st-btn-sm' id='stBtnClues'>📜 手记 (<span id='stClueCnt'>0</span>/14)</button>
            <button class='st-btn-sm' id='stBtnChapters'>📖 章节</button>
            <button class='st-btn-sm muted' id='stBtnExit'>返回招聘页</button>
          </div>
        </div>
      </div>
      <div class='st-stage mood-rain' id='stStage'>
        <div class='st-bg-wrap'><img class='st-bg' id='stBg' src='${A('lobby_normal')}'></div>
        <div class='st-vignette'></div>
        <canvas class='st-rain' id='stRain'></canvas>
        <div id='stLayer'></div>
      </div>
    `;
    $('#stBtnClues').onclick = openCluesModal;
    $('#stBtnChapters').onclick = openChaptersModal;
    $('#stBtnExit').onclick = closeStory;
    updateTopbar();
  }

  function updateTopbar() {
    if (!root) return;
    const ch = window.STORY_DATA.chapters[ST.chIdx] || window.STORY_DATA.chapters[0];
    const n = $('#stChNum'), t = $('#stChTitle'), tm = $('#stTimer'), m = $('#stMerit'), mc = $('#stMercy'), cc = $('#stClueCnt');
    if (n) n.textContent = ch.num;
    if (t) t.textContent = ch.title;
    if (tm) tm.textContent = '⏱️ ' + fmtTime(ST.elapsedSec);
    if (m) m.textContent = ST.merit;
    if (mc) mc.textContent = ST.mercy;
    if (cc) cc.textContent = ST.clues.length;
  }

  function setBackdrop(bg, mood, rain) {
    const stage = $('#stStage'), img = $('#stBg');
    if (stage && mood) stage.className = 'st-stage mood-' + mood;
    if (img && bg) {
      const targetSrc = A(bg);
      if (!img.src.endsWith(targetSrc)) {
        img.style.opacity = .25;
        setTimeout(() => { img.src = targetSrc; img.style.opacity = 1; }, 180);
      }
    }
    if (typeof rain === 'boolean') startRain(rain);
  }

  /* ---------- 手记证物库 & 章节目录弹窗 ---------- */
  function openCluesModal() {
    const stage = $('#stStage');
    const old = stage.querySelector('#stInfoOverlay'); if (old) old.remove();
    const all = window.STORY_DATA.clues;
    const items = ST.clues.map(id => {
      const c = all[id];
      return `<div class='st-clue-item'><b>${esc(c.title)}</b><small>${esc(c.cat)}</small><p>${esc(c.desc)}</p></div>`;
    }).join('');
    const ov = document.createElement('div');
    ov.className = 'st-modal-bg'; ov.id = 'stInfoOverlay';
    ov.innerHTML = `<div class='st-card'>
      <h3>📜 道士手记 · 已收集证物（${ST.clues.length} / ${Object.keys(all).length}）</h3>
      <p class='sub'>所有解谜密码、阵眼顺序与女鬼身世真相均记录于此。细读证物可助你破阵渡魂。</p>
      ${items ? `<div class='st-clue-grid'>${items}</div>` : `<p style='color:#8e98a8;padding:18px 0'>尚未收录证物，推进剧情或调查场景热点即可记入手记。</p>`}
      <div style='margin-top:16px;text-align:right'><button class='st-btn-sm' id='closeClueOv'>合上手记</button></div>
    </div>`;
    stage.appendChild(ov);
    ov.querySelector('#closeClueOv').onclick = () => ov.remove();
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
  }

  function openChaptersModal() {
    const stage = $('#stStage');
    const old = stage.querySelector('#stInfoOverlay'); if (old) old.remove();
    const list = window.STORY_DATA.chapters.map((c, i) => {
      const unlocked = i <= ST.unlockedCh;
      const cur = i === ST.chIdx;
      return `<div class='st-clue-item' style='display:flex;align-items:center;justify-content:space-between;gap:10px;opacity:${unlocked ? 1 : .45}'>
        <div><b>${esc(c.num)} · ${esc(c.title)} ${cur ? '（当前）' : ''}</b><p>${esc(c.desc)}</p></div>
        ${unlocked ? `<button class='st-btn-sm' data-goch='${i}'>进入</button>` : `<span style='font-size:12px;color:#888'>未解锁</span>`}
      </div>`;
    }).join('');
    const ov = document.createElement('div');
    ov.className = 'st-modal-bg'; ov.id = 'stInfoOverlay';
    ov.innerHTML = `<div class='st-card'>
      <h3>📖 《青禾夜谈 · 0404 渡魂录》七章目录</h3>
      <p class='sub'>完整流程约 20–30 分钟，每一步自动存档。已解锁章节可随时重温。</p>
      <div style='display:flex;flex-direction:column;gap:8px'>${list}</div>
      <div style='margin-top:16px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px'>
        <button class='st-btn-sm muted' id='resetStoryBtn'>🔄 清空剧情存档从序章重玩</button>
        <button class='st-btn-sm' id='closeChapOv'>继续当前进度</button>
      </div>
    </div>`;
    stage.appendChild(ov);
    ov.querySelector('#closeChapOv').onclick = () => ov.remove();
    ov.querySelector('#resetStoryBtn').onclick = () => {
      if (confirm('确定清空七章进度并从序章重新体验吗？')) {
        const keepName = ST.daoName;
        ST = Object.assign(defaultSave(), { daoName: keepName }); saveST();
        ov.remove(); showCover();
      }
    };
    ov.querySelectorAll('[data-goch]').forEach(b => b.onclick = () => {
      ov.remove(); startChapter(+b.dataset.goch, 0, true);
    });
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
  }

  /* ---------- 启动封面 ---------- */
  function showCover() {
    clearActive();
    setBackdrop('lobby_normal', 'rain', true);
    const layer = $('#stLayer');
    const hasProgress = ST.started && (ST.chIdx > 0 || ST.stepIdx > 0);
    const ch = window.STORY_DATA.chapters[ST.chIdx] || window.STORY_DATA.chapters[0];
    layer.innerHTML = `<div class='st-titlecard'>
      <div class='num'>茅 山 夜 巡 · 完 整 七 章 悬 疑 渡 魂 剧 情</div>
      <h2>青禾夜谈 · 0404 渡魂录</h2>
      <div class='line'></div>
      <p>一纸 44K 的午夜招聘启事，一位在 4 层失联的 23 岁女孩，三枚钉死孤魂的黑狗血镇魂钉。<br>你将化身茅山夜巡道长，携百年桃木剑、朱砂画符台与清心渡魂铃，历经 <b>七章完整推理搜证、四场实时道法斗法、四道亲手画符与终局感化渡魂</b>（完整通关约 20–30 分钟）。</p>
      <div style='display:flex;align-items:center;gap:8px;margin-bottom:20px;flex-wrap:wrap;justify-content:center'>
        <label style='font-size:13px;color:#cbbd9e'>道长法号：</label>
        <input id='coverDaoName' maxlength='10' value='${esc(daoName())}' style='padding:7px 12px;border-radius:6px;border:1px solid rgba(229,188,91,.5);background:rgba(15,18,26,.9);color:#ffe9ad;font-size:14px;width:150px;text-align:center'>
      </div>
      <div style='display:flex;gap:12px;flex-wrap:wrap;justify-content:center'>
        ${hasProgress ? `<button class='btn tao' id='btnContinue' style='padding:11px 22px;font-size:15px'>▶ 继续游历（${esc(ch.num)} · ${esc(ch.title)}）</button>` : ''}
        <button class='btn ${hasProgress ? 'mercy' : 'tao'}' id='btnNewGame' style='padding:11px 24px;font-size:15px'>☯️ ${hasProgress ? '从序章重新开始' : '点亮法眼 · 开启序章'}</button>
        <button class='btn line' id='btnCoverExit' style='padding:11px 18px;color:#ccc;border-color:#555'>先逛大厂直聘网页</button>
      </div>
    </div>`;
    const saveName = () => {
      const v = ($('#coverDaoName').value || '').trim().slice(0, 10);
      if (v) ST.daoName = v;
      saveST();
    };
    const bc = $('#btnContinue');
    if (bc) bc.onclick = () => { saveName(); if (window.SFX) { SFX.init(); SFX.bell(); } startChapter(ST.chIdx, ST.stepIdx, false); };
    $('#btnNewGame').onclick = () => {
      saveName();
      if (window.SFX) { SFX.init(); SFX.bell(); }
      ST = Object.assign(defaultSave(), { daoName: ST.daoName, started: true, unlockedCh: ST.unlockedCh, endings: ST.endings });
      saveST();
      startChapter(0, 0, true);
    };
    $('#btnCoverExit').onclick = closeStory;
  }

  /* ---------- 章节流转 ---------- */
  function startChapter(chIdx, stepIdx = 0, showCard = true) {
    clearActive();
    const ch = window.STORY_DATA.chapters[chIdx];
    if (!ch) return showCover();
    ST.chIdx = chIdx; ST.stepIdx = stepIdx; ST.started = true;
    if (chIdx > ST.unlockedCh) ST.unlockedCh = chIdx;
    saveST(); updateTopbar();
    setBackdrop(ch.bg, ch.mood, ch.rain);
    if (!showCard) return runStep();
    const layer = $('#stLayer');
    layer.innerHTML = `<div class='st-titlecard'>
      <div class='num'>${esc(ch.num)}</div>
      <h2>${esc(ch.title)}</h2>
      <div class='line'></div>
      <p>${esc(ch.desc)}</p>
      <button class='btn tao' id='stEnterCh' style='padding:10px 26px;font-size:15px'>踏入此幕 ›</button>
    </div>`;
    if (window.SFX) SFX.bell();
    $('#stEnterCh').onclick = () => runStep();
  }

  function nextStep() {
    clearActive();
    const ch = window.STORY_DATA.chapters[ST.chIdx];
    if (ST.stepIdx + 1 < ch.steps.length) {
      ST.stepIdx++; saveST(); runStep();
    } else if (ST.chIdx + 1 < window.STORY_DATA.chapters.length) {
      startChapter(ST.chIdx + 1, 0, true);
    } else {
      renderEndingTrue();
    }
  }

  function runStep() {
    clearActive();
    const ch = window.STORY_DATA.chapters[ST.chIdx];
    const st = ch.steps[ST.stepIdx];
    if (!st) return nextStep();
    updateTopbar();
    if (st.bg || st.mood || typeof st.rain === 'boolean') setBackdrop(st.bg, st.mood, st.rain);
    if (st.clues) addClues(st.clues);

    if (st.type === 'narration' || st.type === 'dialog') renderDialogStep(st);
    else if (st.type === 'choice') renderChoiceStep(st);
    else if (st.type === 'explore') renderExploreStep(st);
    else if (st.type === 'talisman') renderTalismanStep(st);
    else if (st.type === 'puzzle_keypad') renderKeypadPuzzle(st);
    else if (st.type === 'puzzle_maze') renderMazePuzzle(st);
    else if (st.type === 'puzzle_terminal') renderTerminalPuzzle(st);
    else if (st.type === 'battle') renderBattleStep(st);
    else if (st.type === 'ending_true') renderEndingTrue();
  }

  /* ---------- 1. 视觉小说对话/旁白 ---------- */
  function renderDialogStep(st) {
    const layer = $('#stLayer');
    const isNarr = st.type === 'narration';
    const speaker = isNarr ? '旁白 · 场景记录' : fmtText(st.speaker);
    const fullText = fmtText(st.text);
    const pCls = st.role === 'ghost' ? 'ghost' : (st.mood === 'amber' ? 'memory' : '');
    layer.innerHTML = `
      ${st.portrait ? `<div class='st-portrait ${pCls}'><img src='${A(st.portrait)}'>${st.portraitLabel ? `<span>${esc(st.portraitLabel)}</span>` : ''}</div>` : ''}
      <div class='st-dialog-wrap'>
        <div class='st-dialog' id='stDlgBox'>
          <div class='st-speaker ${isNarr ? 'narr' : (st.role || '')}'>${esc(speaker)}</div>
          <div class='st-text' id='stDlgText'></div>
          <div class='st-next-hint' id='stNextHint'>点击继续 ▾</div>
        </div>
      </div>`;
    const txtEl = $('#stDlgText');
    let idx = 0, done = false;
    const iv = setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        txtEl.textContent = fullText; done = true; clearInterval(iv);
      } else {
        txtEl.textContent = fullText.slice(0, idx);
      }
    }, 24);
    const advance = () => {
      if (!done) { done = true; clearInterval(iv); txtEl.textContent = fullText; return; }
      nextStep();
    };
    $('#stDlgBox').onclick = advance;
    const onKey = e => {
      if ($('#stInfoOverlay')) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); advance(); }
    };
    document.addEventListener('keydown', onKey);
    activeCleanup = () => { clearInterval(iv); document.removeEventListener('keydown', onKey); };
  }

  /* ---------- 2. 分支抉择 ---------- */
  function renderChoiceStep(st) {
    const layer = $('#stLayer');
    layer.innerHTML = `<div class='st-dialog-wrap'>
      <div class='st-choices' id='stChoiceList'>
        ${st.options.map((o, i) => `<button class='st-choice ${o.mercy ? 'mercy' : ''}' data-ci='${i}'><span>${esc(fmtText(o.text))}</span>${o.tag ? `<span class='ctag'>${esc(o.tag)}</span>` : ''}</button>`).join('')}
      </div>
      <div class='st-dialog' style='min-height:88px;cursor:default'>
        <div class='st-speaker tao'>☯️ 道心抉择</div>
        <div class='st-text'>${esc(fmtText(st.prompt))}</div>
      </div>
    </div>`;
    layer.querySelectorAll('.st-choice').forEach(btn => btn.onclick = () => {
      const opt = st.options[+btn.dataset.ci];
      if (opt.mercy) ST.mercy += opt.mercy;
      if (opt.merit) ST.merit += opt.merit;
      saveST(); updateTopbar();
      if (opt.clues) addClues(opt.clues);
      if (window.SFX) SFX.bell();
      renderDialogStep({ type: 'narration', text: opt.reply });
    });
  }

  /* ---------- 3. 自由搜证场景 ---------- */
  function renderExploreStep(st) {
    const layer = $('#stLayer');
    const visited = new Set();
    const render = () => {
      const doneCnt = visited.size;
      const canGo = doneCnt >= (st.minClues || 2);
      layer.innerHTML = `
        <div class='st-explore-bar'>
          <div>🔍 <b>自由搜证：</b>${esc(st.prompt)}（已查 ${doneCnt} / ${st.hotspots.length}）</div>
          <div>${canGo ? `<button class='btn tao' id='stExploreDone' style='padding:6px 14px;font-size:13px'>${esc(st.finishText || '继续前进 ›')}</button>` : `<span style='color:#b8b0a0;font-size:12px'>至少勘查 ${st.minClues} 处线索以推进剧情</span>`}</div>
        </div>
        ${st.hotspots.map(h => `<button class='st-hotspot ${visited.has(h.id) ? 'done' : ''}' data-hid='${h.id}' style='left:${h.x}%;top:${h.y}%'>${esc(h.label)}</button>`).join('')}
      `;
      layer.querySelectorAll('.st-hotspot').forEach(b => b.onclick = () => {
        const h = st.hotspots.find(x => x.id === b.dataset.hid);
        visited.add(h.id);
        if (h.clue) addClues([h.clue]);
        ST.merit += 3; saveST(); updateTopbar();
        if (window.SFX) SFX.pageTurn();
        const ov = document.createElement('div'); ov.className = 'st-modal-bg';
        ov.innerHTML = `<div class='st-card'>
          <h3>🔎 勘查：${esc(h.label)}</h3>
          <p style='font-size:15px;line-height:1.9;white-space:pre-line;color:#f3ecdf'>${esc(fmtText(h.text))}</p>
          ${h.clue ? `<p style='font-size:12.5px;color:#7ef2c2;margin-top:10px'>✓ 已收录至【道士手记】</p>` : ''}
          <div style='margin-top:16px;text-align:right'><button class='btn tao' id='okInspect' style='padding:7px 18px'>记在心里</button></div>
        </div>`;
        $('#stStage').appendChild(ov);
        ov.querySelector('#okInspect').onclick = () => { ov.remove(); render(); };
      });
      const doneBtn = $('#stExploreDone');
      if (doneBtn) doneBtn.onclick = () => nextStep();
    };
    render();
  }

  /* ---------- 4. 交互式 Canvas 亲手画符台 ---------- */
  function renderTalismanStep(st) {
    const tal = window.STORY_DATA.talismans[st.talismanId];
    const layer = $('#stLayer');
    layer.innerHTML = `<div class='st-modal-bg'>
      <div class='st-card' style='max-width:520px;text-align:center'>
        <h3>📜 茅山画符台 · 【${esc(tal.name)}】</h3>
        <p class='sub'>${esc(tal.subtitle)}<br><span style='color:#ffd86b'>用鼠标或手指按住符纸，沿着虚线节点描画朱砂符纹（覆盖率 ≥ 65% 即可成符）</span></p>
        <div class='talisman-board'>
          <div class='talisman-paper'><canvas id='talCanvas' width='250' height='340'></canvas></div>
          <div class='tal-progress'><i id='talProg'></i></div>
          <div style='font-size:12.5px;color:#d6cbb5' id='talStat'>已凝灵气：0%　|　心咒：「${esc(tal.mantra)}」</div>
          <div style='display:flex;gap:10px;flex-wrap:wrap;justify-content:center'>
            <button class='st-btn-sm muted' id='talClear'>重写此符</button>
            <button class='btn tao' id='talFinish' style='padding:8px 18px;display:none'>⚡ 敕令成符！</button>
            <button class='st-btn-sm' id='talAuto' style='display:none'>代画成符（若触控板不便）</button>
          </div>
        </div>
      </div>
    </div>`;

    const cv = $('#talCanvas'), ctx = cv.getContext('2d');
    const pts = tal.guidePoints;
    const hit = new Array(pts.length).fill(false);
    let drawing = false, strokes = 0, lastX = 0, lastY = 0, completed = false;

    function drawGuides() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = 'rgba(138,24,12,.35)'; ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, 230, 320);
      ctx.fillStyle = 'rgba(138,24,12,.42)'; ctx.font = 'bold 14px SimSun,serif'; ctx.textAlign = 'center';
      ctx.fillText('敕 令', 125, 29);
      ctx.save();
      ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(150,24,14,.42)'; ctx.lineWidth = 4;
      ctx.beginPath();
      pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
      ctx.restore();
      pts.forEach(([x, y], i) => {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = hit[i] ? 'rgba(255,244,180,.95)' : 'rgba(168,24,16,.28)';
        ctx.fill();
      });
    }
    drawGuides();

    function getPos(e) {
      const r = cv.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return [(t.clientX - r.left) * (cv.width / r.width), (t.clientY - r.top) * (cv.height / r.height)];
    }

    function updateCoverage() {
      const pct = Math.round(hit.filter(Boolean).length / pts.length * 100);
      const bar = $('#talProg'), stat = $('#talStat'), fin = $('#talFinish'), auto = $('#talAuto');
      if (bar) bar.style.width = pct + '%';
      if (stat) stat.textContent = `已凝灵气：${pct}%　|　心咒：「${tal.mantra}」`;
      if (pct >= 65 && fin) fin.style.display = 'inline-block';
      if (strokes >= 1 && auto) auto.style.display = 'inline-block';
      if (pct >= 92 && !completed) finishTalisman(pct);
    }

    function paintTo(x, y) {
      ctx.strokeStyle = '#a3130c'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(255,232,120,.8)'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(lastX, lastY); ctx.lineTo(x, y); ctx.stroke();
      ctx.shadowBlur = 0;
      pts.forEach(([gx, gy], i) => { if (Math.hypot(x - gx, y - gy) < 26) hit[i] = true; });
      lastX = x; lastY = y;
      updateCoverage();
    }

    const startDraw = e => {
      e.preventDefault();
      if (completed) return;
      drawing = true; strokes++;
      const [x, y] = getPos(e); lastX = x; lastY = y;
      paintTo(x, y);
    };
    const moveDraw = e => { if (!drawing || completed) return; e.preventDefault(); const [x, y] = getPos(e); paintTo(x, y); };
    const endDraw = () => { drawing = false; };

    cv.addEventListener('mousedown', startDraw);
    cv.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    cv.addEventListener('touchstart', startDraw, { passive: false });
    cv.addEventListener('touchmove', moveDraw, { passive: false });
    window.addEventListener('touchend', endDraw);

    $('#talClear').onclick = () => { hit.fill(false); drawGuides(); updateCoverage(); };
    $('#talFinish').onclick = () => finishTalisman(Math.round(hit.filter(Boolean).length / pts.length * 100));
    $('#talAuto').onclick = () => {
      pts.forEach(([x, y], i) => {
        hit[i] = true;
        if (i > 0) { lastX = pts[i - 1][0]; lastY = pts[i - 1][1]; paintTo(x, y); }
      });
      finishTalisman(88);
    };

    function finishTalisman(score) {
      if (completed) return; completed = true;
      ST.talScores.push(score);
      ST.merit += Math.round(score / 5);
      ST.mercy += 8;
      saveST(); updateTopbar();
      if (window.SFX) { SFX.talisman(); SFX.bell(); }
      fxTalisman(tal.name.slice(0, 4));
      fxPop(`【${tal.name}】成符！灵契度 ${score}%`, 'mercy');
      setTimeout(() => nextStep(), 900);
    }

    activeCleanup = () => {
      window.removeEventListener('mouseup', endDraw);
      window.removeEventListener('touchend', endDraw);
    };
  }

  /* ---------- 5. 解谜①：门禁密码键盘 ---------- */
  function renderKeypadPuzzle(st) {
    let val = '';
    const layer = $('#stLayer');
    layer.innerHTML = `<div class='st-modal-bg'>
      <div class='st-card' style='max-width:440px'>
        <h3>🔐 ${esc(st.title)}</h3>
        <p class='sub'>${esc(st.desc)}</p>
        <div class='keypad-display' id='kpDisp'>____</div>
        <div class='keypad-grid' id='kpGrid'>
          ${['1','2','3','4','5','6','7','8','9','清空','0','确认'].map(k => `<button data-k='${k}'>${k}</button>`).join('')}
        </div>
        <p id='kpMsg' style='text-align:center;font-size:13px;min-height:22px;margin:12px 0 0;color:#ff9c9c'></p>
        <div style='display:flex;justify-content:space-between;margin-top:12px'>
          <button class='st-btn-sm' id='kpHint'>查看推理提示</button>
          <button class='st-btn-sm' id='kpClues'>📜 翻看道士手记</button>
        </div>
      </div>
    </div>`;
    const disp = $('#kpDisp'), msg = $('#kpMsg');
    const sync = () => { disp.textContent = val.padEnd(4, '_'); };
    const submit = () => {
      if (val === st.answer) {
        if (window.SFX) SFX.ding();
        msg.style.color = '#7cf2c7'; msg.textContent = st.successMsg;
        ST.merit += 15; saveST(); updateTopbar();
        setTimeout(() => nextStep(), 1100);
      } else {
        if (window.SFX) SFX.knock(2, .2, .5);
        msg.style.color = '#ff8a8a'; msg.textContent = st.wrongMsg;
        val = ''; sync();
      }
    };
    $('#kpGrid').querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (window.SFX) SFX.pageTurn();
      if (k === '清空') { val = ''; sync(); }
      else if (k === '确认') submit();
      else if (val.length < 4) { val += k; sync(); if (val.length === 4) submit(); }
    });
    $('#kpHint').onclick = () => { msg.style.color = '#ffd86b'; msg.textContent = st.hint; };
    $('#kpClues').onclick = openCluesModal;
  }

  /* ---------- 6. 解谜②：鬼打墙八卦踏罡 ---------- */
  function renderMazePuzzle(st) {
    let rIdx = 0;
    const layer = $('#stLayer');
    const draw = () => {
      const r = st.rounds[rIdx];
      layer.innerHTML = `<div class='st-modal-bg'>
        <div class='st-card'>
          <h3>🧭 ${esc(st.title)}（第 ${rIdx + 1} / ${st.rounds.length} 步）</h3>
          <p class='sub'>${esc(st.desc)}</p>
          <p style='font-size:15px;line-height:1.8;color:#fff3d6;margin-bottom:14px'>${esc(r.q)}</p>
          <div class='st-choices'>
            ${r.opts.map((o, i) => `<button class='st-choice' data-mi='${i}'><span>${esc(o)}</span></button>`).join('')}
          </div>
          <p id='mzMsg' style='font-size:13px;min-height:22px;color:#ffd86b;margin-top:8px'></p>
        </div>
      </div>`;
      layer.querySelectorAll('.st-choice').forEach(b => b.onclick = () => {
        const pick = +b.dataset.mi;
        const msg = $('#mzMsg');
        if (pick === r.correct) {
          if (window.SFX) SFX.bell();
          msg.style.color = '#7ef2c2'; msg.textContent = '✓ ' + r.ok;
          ST.merit += 8; saveST(); updateTopbar();
          setTimeout(() => {
            rIdx++;
            if (rIdx >= st.rounds.length) nextStep();
            else draw();
          }, 950);
        } else {
          if (window.SFX) SFX.whisper(.9, .2);
          msg.style.color = '#ff8a8a'; msg.textContent = '✕ ' + r.fail;
        }
      });
    };
    draw();
  }

  /* ---------- 7. 解谜③：赛博道士 SIEM 终端破阵 ---------- */
  function renderTerminalPuzzle(st) {
    let idx = 0;
    const logs = ['[BOOT] QINGHE-SOC-0404 ROOT SHELL CONNECTED', '[ALERT] 检测到三枚黑狗血镇魂钉已接入内网 SIEM 监控'];
    const layer = $('#stLayer');
    const draw = () => {
      const cur = st.steps[idx];
      layer.innerHTML = `<div class='st-modal-bg'>
        <div class='st-card'>
          <h3>💻 ${esc(st.title)}（步骤 ${idx + 1} / ${st.steps.length}）</h3>
          <p class='sub'>${esc(st.desc)}</p>
          <div class='term-box' id='termBox'>${logs.map(l => `<div class='${l.startsWith('[WARN]') || l.startsWith('[ALERT]') ? 'err' : (l.startsWith('[SUCCESS]') || l.startsWith('[OK]') ? 'gold' : '')}'>${esc(l)}</div>`).join('')}<div>&gt; ${esc(cur.log)}</div></div>
          <div class='st-choices'>
            ${cur.opts.map((o, i) => `<button class='st-choice' data-ti='${i}'><span>${esc(o)}</span></button>`).join('')}
          </div>
        </div>
      </div>`;
      const tb = $('#termBox'); tb.scrollTop = tb.scrollHeight;
      layer.querySelectorAll('.st-choice').forEach(b => b.onclick = () => {
        const pick = +b.dataset.ti;
        if (pick === cur.correct) {
          if (window.SFX) { idx === st.steps.length - 1 ? SFX.thunder() : SFX.ding(); }
          logs.push(cur.ok);
          ST.merit += 12; saveST(); updateTopbar();
          idx++;
          if (idx >= st.steps.length) {
            drawFinalLog();
            setTimeout(() => nextStep(), 1300);
          } else draw();
        } else {
          if (window.SFX) SFX.staticBurst(.2, .2);
          logs.push(cur.fail);
          draw();
        }
      });
    };
    const drawFinalLog = () => {
      const tb = $('#termBox');
      if (tb) { tb.innerHTML = logs.map(l => `<div class='gold'>${esc(l)}</div>`).join(''); tb.scrollTop = tb.scrollHeight; }
    };
    draw();
  }

  /* ---------- 8. 实时五技能道法斗法引擎（支持4场不同机制战斗） ---------- */
  function renderBattleStep(cfg) {
    const layer = $('#stLayer');
    if (window.SFX) { SFX.init(); SFX.droneOn(.8); SFX.heartbeat(84); }

    const maxHp = cfg.hp || 100;
    let hp = maxHp;
    let redeem = cfg.mode === 'final_boss' ? Math.min(30, Math.round(ST.mercy / 3)) : 0;
    let yang = 100, mp = 100;
    let stunnedUntil = 0, shieldUntil = 0, charging = false, chargeTimer = null, paused = false, ended = false;
    let redeemIdx = 0;
    let phase2Spawned = false;
    const activeCores = new Set();
    const cds = { sword: 0, tal: 0, thunder: 0, bell: 0, shield: 0 };

    const isRescue = cfg.mode === 'rescue_only';
    const isPureEx = cfg.mode === 'pure_exorcise';
    const isFinal = cfg.mode === 'final_boss';

    layer.innerHTML = `<div class='boss-arena' id='bossArena'>
      <img class='boss-bg' src='${A(cfg.bg)}'>
      <div class='boss-hud'>
        <div class='boss-hud-top'>
          <div class='boss-title'>⚔️ ${esc(cfg.name)} <span id='bossPhaseTag'>${esc(cfg.subtitle)}</span></div>
          <div class='player-stats'><span>☯️ ${esc(daoName())}</span><span id='bMerit'>功德 ${ST.merit}</span></div>
        </div>
        <div class='bar-row'><label>${isRescue ? '黑气束缚' : '敌方怨气'}</label><div class='bar-track'><div class='bar-fill hp' id='bHpBar' style='width:100%'></div></div><span class='bar-val' id='bHpVal'>${hp}</span></div>
        ${!isPureEx ? `<div class='bar-row'><label>${isRescue ? '生魂唤醒' : '慧根感化'}</label><div class='bar-track'><div class='bar-fill redeem' id='bRdBar' style='width:${redeem}%'></div></div><span class='bar-val' id='bRdVal'>${redeem}%</span></div>` : ''}
        <div class='bar-row'><label>护体阳气</label><div class='bar-track'><div class='bar-fill yang' id='bYgBar' style='width:100%'></div></div><span class='bar-val' id='bYgVal'>100</span></div>
        <div class='bar-row'><label>道法灵力</label><div class='bar-track'><div class='bar-fill mp' id='bMpBar' style='width:100%'></div></div><span class='bar-val' id='bMpVal'>100</span></div>
      </div>
      <div class='boss-entity' id='bossTarget' style='left:50%;top:46%'>
        <img id='bossImg' src='${A(cfg.imgHostile)}'>
        <div class='boss-tag' id='bossTag'>${isRescue ? '🔔 斩断黑气弹幕 + 摇铃唤醒她！' : '🗡️ 点击女鬼本体即可挥剑破煞！'}</div>
      </div>
      <div class='boss-speech' id='bossSpeech'>${esc(cfg.introSpeech)}</div>
      <div class='vr-tao-bar'>
        <button class='tao-skill' id='skSword'><span class='key'>1</span><b>🗡️ 桃木剑斩</b><small>${isRescue ? '轻斩黑线 (+灵力)' : '15伤 +回灵10'}</small></button>
        <button class='tao-skill' id='skTal'><span class='key'>2</span><b>📜 镇魂黄符</b><small>20MP · 定身清弹幕</small></button>
        <button class='tao-skill' id='skThunder' ${isRescue ? 'disabled title="不可用五雷伤害活人生魂！"' : ''}><span class='key'>3</span><b>⚡ 五雷正法</b><small>${isRescue ? '禁用（防伤生魂）' : '30MP · 32高伤破招'}</small></button>
        <button class='tao-skill ${isRescue ? 'glow-mercy' : ''}' id='skBell' ${isPureEx ? 'disabled' : ''}><span class='key'>4</span><b>🔔 清心渡魂</b><small id='bBellSub'>${isPureEx ? '死阵无魂可渡' : (isRescue ? '15MP · 大幅唤醒+25%' : '15MP · 感化+回阳')}</small></button>
        <button class='tao-skill' id='skShield'><span class='key'>5</span><b>☯️ 护体金光</b><small>15MP · 格挡反震</small></button>
      </div>
    </div>`;

    const arena = $('#bossArena'), target = $('#bossTarget'), bImg = $('#bossImg'), bTag = $('#bossTag'), speech = $('#bossSpeech');
    const setSpeech = t => { if (speech) speech.textContent = t; };
    const clearOrbs = () => arena.querySelectorAll('.curse-orb').forEach(o => o.remove());

    function spawnPhase2Chains() {
      if (phase2Spawned || !isFinal || !cfg.chainCores) return;
      phase2Spawned = true;
      if (window.SFX) SFX.thunder();
      fxThunder();
      setSpeech('⚠️ 李慧敏催动《永久劳动合同》！三道【执念锁链】浮现，必须先点击斩断锁链才能继续感化她！');
      cfg.chainCores.forEach(c => {
        activeCores.add(c.id);
        const el = document.createElement('div');
        el.className = 'chain-core'; el.dataset.cid = c.id;
        el.style.left = c.x + '%'; el.style.top = c.y + '%';
        el.textContent = c.label + '（点斩！）';
        el.onclick = ev => {
          ev.stopPropagation();
          if (ended || paused) return;
          activeCores.delete(c.id); el.remove();
          if (window.SFX) SFX.sword();
          fxSlash(ev.clientX, ev.clientY);
          fxPop('执念锁链斩断！感化 +12%', 'mercy', ev.clientX, ev.clientY - 14);
          redeem = Math.min(92, redeem + 12); hp = Math.max(20, hp - 12); ST.merit += 15; saveST();
          setSpeech(c.line);
          syncHud();
        };
        arena.appendChild(el);
      });
    }

    function isSoftened() {
      if (isPureEx) return false;
      if (isRescue) return redeem >= 65 || hp <= cfg.softThreshold;
      if (isFinal) return (hp <= cfg.softThreshold || redeem >= 55) && activeCores.size === 0;
      return hp <= cfg.softThreshold || redeem >= 55;
    }

    function syncHud() {
      hp = Math.max(0, Math.min(maxHp, Math.round(hp)));
      redeem = Math.max(0, Math.min(100, Math.round(redeem)));
      yang = Math.max(0, Math.min(100, Math.round(yang)));
      mp = Math.max(0, Math.min(100, Math.round(mp)));
      const hb = $('#bHpBar'), hv = $('#bHpVal'), rb = $('#bRdBar'), rv = $('#bRdVal'), yb = $('#bYgBar'), yv = $('#bYgVal'), mb = $('#bMpBar'), mv = $('#bMpVal'), bm = $('#bMerit');
      if (hb) hb.style.width = (hp / maxHp * 100) + '%'; if (hv) hv.textContent = hp;
      if (rb) rb.style.width = redeem + '%'; if (rv) rv.textContent = redeem + '%';
      if (yb) yb.style.width = yang + '%'; if (yv) yv.textContent = yang;
      if (mb) mb.style.width = mp + '%'; if (mv) mv.textContent = mp;
      if (bm) bm.textContent = '功德 ' + ST.merit;

      if (isFinal && hp <= Math.round(maxHp * 0.66) && !phase2Spawned) spawnPhase2Chains();

      if (isSoftened()) {
        arena.classList.add('soft'); target.classList.add('soft');
        if (bImg && cfg.imgSoft && !bImg.src.endsWith(A(cfg.imgSoft))) bImg.src = A(cfg.imgSoft);
        const pt = $('#bossPhaseTag');
        if (pt) { pt.textContent = isRescue ? '✨ 生魂即将苏醒！快按【4 清心渡魂】唤醒陈一诺！' : '✨ 怨气已破！快按【4 清心渡魂】感化渡她！'; pt.style.color = '#7effc3'; }
        const skB = $('#skBell'); if (skB) skB.classList.add('glow-mercy');
        const sub = $('#bBellSub'); if (sub && cfg.redeemDialogs) sub.textContent = `开启渡魂开解 (${redeemIdx + 1}/${cfg.redeemDialogs.length})`;
      }
      updateTopbar();
    }

    function openRedeemDialog() {
      if (!cfg.redeemDialogs || redeemIdx >= cfg.redeemDialogs.length || paused || ended) return;
      paused = true; charging = false; clearTimeout(chargeTimer); target.classList.remove('charging'); clearOrbs();
      const rd = cfg.redeemDialogs[redeemIdx];
      if (window.SFX) SFX.bell();
      const ov = document.createElement('div'); ov.className = 'st-modal-bg';
      ov.innerHTML = `<div class='st-card' style='border-color:#69f0ae'>
        <h3>🔔 ${esc(rd.title)}</h3>
        <div style='background:rgba(255,255,255,.06);border-left:3px solid #e5bc5b;padding:11px 14px;border-radius:6px;margin:12px 0 16px;font-size:14.5px;line-height:1.8;color:#fff0d0'>${esc(rd.cry)}</div>
        <div class='st-choices'>${rd.choices.map((c, i) => `<button class='st-choice mercy' data-ri='${i}'><span>${esc(c.text)}</span></button>`).join('')}</div>
      </div>`;
      arena.appendChild(ov);
      ov.querySelectorAll('button').forEach(btn => btn.onclick = () => {
        const ch = rd.choices[+btn.dataset.ri];
        ov.remove();
        redeemIdx++;
        ST.merit += (ch.merit || 20); ST.mercy += (ch.mercy || 20); saveST();
        const isLast = redeemIdx >= cfg.redeemDialogs.length;
        redeem = isLast ? 100 : Math.min(95, redeem + Math.ceil((100 - redeem) / (cfg.redeemDialogs.length - redeemIdx + 1)));
        yang = Math.min(100, yang + 18); mp = Math.min(100, mp + 25);
        if (window.SFX) SFX.purify();
        fxPop(isLast ? '✨ 渡魂感化圆满！' : '感化共鸣大幅提升！', 'mercy');
        setSpeech(ch.reply);
        paused = false;
        syncHud();
        if (isLast) {
          ended = true; cleanup();
          arena.classList.add('dawn');
          if (window.SFX) { SFX.stopAll(); SFX.purify(); }
          setTimeout(() => nextStep(), 1350);
        }
      });
    }

    function checkBattleEnd() {
      if (ended) return true;
      if (yang <= 0) {
        ended = true; cleanup();
        if (window.SFX) SFX.staticBurst(.4, .3);
        const ov = document.createElement('div'); ov.className = 'st-modal-bg';
        ov.innerHTML = `<div class='st-card' style='text-align:center'>
          <h3 style='color:#ff8a8a'>⚠️ 护体阳气耗尽</h3>
          <p class='sub'>阴煞太盛，道长暂退半步重整罡气！不会丢失任何剧情进度，调整节奏（善用 [2] 镇魂符清弹幕与 [5] 护体金光）即可破敌。</p>
          <button class='btn tao' id='retryBattle' style='padding:10px 24px'>☯️ 重整罡气，再战此局</button>
        </div>`;
        arena.appendChild(ov);
        ov.querySelector('#retryBattle').onclick = () => renderBattleStep(cfg);
        return true;
      }
      if (hp <= 0) {
        if (isPureEx) {
          ended = true; cleanup();
          if (window.SFX) { SFX.stopAll(); SFX.thunder(); SFX.purify(); }
          fxThunder(); setSpeech(cfg.winText || '邪煞已灭！');
          ST.merit += 35; saveST();
          setTimeout(() => nextStep(), 1300);
          return true;
        }
        if (isRescue) {
          hp = 15; syncHud(); return false;
        }
        paused = true; charging = false; clearTimeout(chargeTimer); clearOrbs();
        const ov = document.createElement('div'); ov.className = 'st-modal-bg';
        ov.innerHTML = `<div class='st-card'>
          <h3>☯️ 怨气已尽散 · 道长请抉择</h3>
          <p class='sub'>${esc(cfg.softSpeech)}</p>
          <div class='st-choices'>
            <button class='st-choice mercy' id='bPickRedeem'><span>🌟 收剑归鞘，摇响清心铃以道感化（推荐 · 延续渡魂真结局）</span></button>
            ${isFinal ? `<button class='st-choice' id='bPickSlay' style='border-color:#d9534f'><span>⚡ 铁血诛邪，以五雷彻底打散（进入除魔支线结局）</span></button>` : ''}
          </div>
        </div>`;
        arena.appendChild(ov);
        ov.querySelector('#bPickRedeem').onclick = () => { ov.remove(); paused = false; openRedeemDialog(); };
        const slay = ov.querySelector('#bPickSlay');
        if (slay) slay.onclick = () => { ov.remove(); ended = true; cleanup(); if (window.SFX) { SFX.stopAll(); SFX.thunder(); } renderEndingSlay(); };
        return true;
      }
      return false;
    }

    function dealHit(dmg, kind, msg, mercyAdd = 0) {
      if (ended || paused) return;
      const rect = target.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      let realDmg = activeCores.size > 0 ? Math.round(dmg * 0.45) : dmg;
      if (charging) {
        charging = false; clearTimeout(chargeTimer); target.classList.remove('charging');
        realDmg += 14; mercyAdd += 8; ST.merit += 12;
        msg = '💥 破招打断突袭！金光反震让她踉跄后退！';
        fxPop(`破招暴击 -${realDmg}！`, 'atk', cx, cy - 26);
      } else {
        fxPop(isRescue ? `斩断黑丝 +${mercyAdd}%唤醒` : `-${realDmg} 怨气`, isRescue ? 'mercy' : 'atk', cx, cy - 16);
      }
      hp = isRescue ? Math.max(15, hp - Math.round(realDmg * 0.5)) : hp - realDmg;
      if (!isPureEx) redeem = Math.min(95, redeem + mercyAdd);
      ST.merit += 4; saveST();
      target.classList.remove('hit'); void target.offsetWidth; target.classList.add('hit');
      if (kind === 'sword') { if (window.SFX) SFX.sword(); fxSlash(cx, cy); }
      else if (kind === 'tal') { if (window.SFX) SFX.talisman(); fxTalisman('镇魂定身', cx, cy); }
      else if (kind === 'thunder') { if (window.SFX) SFX.thunder(); fxThunder(); }
      setSpeech(msg);
      syncHud();
      checkBattleEnd();
    }

    function useSkill(name) {
      if (ended || paused) return;
      const now = Date.now();
      if (now < cds[name]) return;
      if (name === 'sword') {
        cds.sword = now + 460; mp = Math.min(100, mp + 10);
        dealHit(15, 'sword', activeCores.size > 0 ? '先点击斩断四周的【执念锁链】再攻本体效果更佳！' : (isSoftened() ? cfg.softSpeech : '桃木剑气纵横，削散一团浓重阴煞！'), isRescue ? 10 : 4);
      } else if (name === 'tal') {
        if (mp < 20) return showToast('道法灵力不足，先用桃木剑斩回灵！');
        mp -= 20; cds.tal = now + 2600; stunnedUntil = now + 2400;
        target.classList.add('stunned'); setTimeout(() => target && target.classList.remove('stunned'), 2400);
        clearOrbs();
        dealHit(22, 'tal', '天师镇魂符贴额定身，满屏怨念弹幕瞬间清空！', isRescue ? 18 : 8);
      } else if (name === 'thunder') {
        if (isRescue) return showToast('不可用五雷正法轰击陈一诺生魂！请用黄符与清心铃！');
        if (mp < 30) return showToast('五雷正法需 30 点灵力，先普攻回灵！');
        mp -= 30; cds.thunder = now + 4500; clearOrbs();
        if (activeCores.size > 0) {
          const firstCore = arena.querySelector('.chain-core');
          if (firstCore) firstCore.click();
        }
        dealHit(32, 'thunder', '轰隆——！茅山五雷正法劈落，煞气护盾剧烈震荡！', 8);
      } else if (name === 'bell') {
        if (isPureEx) return;
        if (mp < 15) return showToast('灵力不足 15 点，先普攻回灵！');
        mp -= 15; cds.bell = now + 2200;
        if (isSoftened()) {
          openRedeemDialog();
        } else {
          if (window.SFX) SFX.bell();
          const gain = isRescue ? 25 : 14;
          redeem = Math.min(95, redeem + gain); yang = Math.min(100, yang + 14); ST.merit += 8; saveST();
          fxPop(`${isRescue ? '唤醒' : '感化'} +${gain}% · 阳气 +14`, 'mercy');
          setSpeech(isRescue ? '“叮铃铃——”陈一诺眼神逐渐清明，再摇几下就能唤醒她！' : '清心铜铃涤荡阴霾，但她的煞盾还太厚，继续削弱她的怨气！');
          syncHud();
          if (isSoftened() && isRescue) openRedeemDialog();
        }
      } else if (name === 'shield') {
        if (mp < 15) return showToast('护体金光需 15 点灵力！');
        mp -= 15; cds.shield = now + 4000; shieldUntil = now + 3200;
        if (window.SFX) SFX.shield();
        const r = document.createElement('div'); r.className = 'shield-ring'; arena.appendChild(r); setTimeout(() => r.remove(), 950);
        fxPop('☯️ 护体金光开启（3秒免疫并反伤）', 'mercy');
        syncHud();
      }
      updateCdUI();
    }

    function takeYangDamage(dmg, reason) {
      if (Date.now() < shieldUntil) {
        if (window.SFX) SFX.shield();
        hp = isRescue ? Math.max(15, hp - 6) : Math.max(5, hp - 10);
        mp = Math.min(100, mp + 15);
        fxPop('☯️ 护体金光完美格挡反震！', 'mercy');
        setSpeech('金光护体弹开了阴气反扑，灵力顺势回涌！');
        syncHud(); return;
      }
      yang -= dmg;
      if (window.SFX) SFX.staticBurst(.3, .3);
      fxPop(`${reason} 阳气 -${dmg}`, 'hurt');
      syncHud(); checkBattleEnd();
    }

    function updateCdUI() {
      const now = Date.now();
      [['skSword', 'sword', 0], ['skTal', 'tal', 20], ['skThunder', 'thunder', 30], ['skBell', 'bell', 15], ['skShield', 'shield', 15]].forEach(([id, k, cost]) => {
        const el = $('#' + id);
        if (!el) return;
        if ((k === 'thunder' && isRescue) || (k === 'bell' && isPureEx)) { el.disabled = true; return; }
        el.disabled = now < cds[k] || mp < cost;
      });
    }

    target.onclick = () => useSkill('sword');
    $('#skSword').onclick = () => useSkill('sword');
    $('#skTal').onclick = () => useSkill('tal');
    $('#skThunder').onclick = () => useSkill('thunder');
    $('#skBell').onclick = () => useSkill('bell');
    $('#skShield').onclick = () => useSkill('shield');

    const onKey = e => {
      if ($('#stInfoOverlay')) return;
      if (e.key === '1') useSkill('sword');
      else if (e.key === '2') useSkill('tal');
      else if (e.key === '3') useSkill('thunder');
      else if (e.key === '4') useSkill('bell');
      else if (e.key === '5') useSkill('shield');
    };
    document.addEventListener('keydown', onKey);

    const regenIv = setInterval(() => {
      if (!ended && !paused) { mp = Math.min(100, mp + 5); syncHud(); updateCdUI(); }
    }, 850);

    const moveIv = setInterval(() => {
      if (ended || paused || Date.now() < stunnedUntil) return;
      target.style.left = (22 + Math.random() * 56) + '%';
      target.style.top = (34 + Math.random() * 22) + '%';
    }, 1850);

    const atkIv = setInterval(() => {
      if (ended || paused || Date.now() < stunnedUntil) return;
      const soft = isSoftened();
      if (!charging && Math.random() < (soft ? .18 : .38)) {
        charging = true; target.classList.add('charging');
        if (bTag) bTag.textContent = '⚠️ 正在蓄力突袭！快出剑打断或按 [5] 护体金光！';
        setSpeech('⚠️ 敌方阴气暴涨即将突袭！快点击她打断，或按 [5] 开护体金光反震！');
        if (window.SFX) SFX.whisper(.8, .22);
        chargeTimer = setTimeout(() => {
          if (!charging || ended || paused) return;
          charging = false; target.classList.remove('charging');
          if (bTag) bTag.textContent = isRescue ? '🔔 斩断黑气 + 摇铃唤醒她！' : '🗡️ 点击女鬼本体挥剑破煞！';
          takeYangDamage(soft ? 10 : 18, '突袭命中！');
        }, 2350);
      } else if (arena.querySelectorAll('.curse-orb').length < (soft ? 1 : 3)) {
        const orb = document.createElement('div');
        orb.className = 'curse-orb';
        orb.textContent = rnd(cfg.orbs);
        orb.style.left = (14 + Math.random() * 68) + '%';
        orb.style.top = (30 + Math.random() * 32) + '%';
        orb.onclick = ev => {
          ev.stopPropagation(); orb.remove();
          if (window.SFX) SFX.sword();
          fxSlash(ev.clientX, ev.clientY);
          mp = Math.min(100, mp + 8); ST.merit += 3; saveST();
          fxPop('斩碎诅咒！灵力+8', 'atk', ev.clientX, ev.clientY - 12);
          syncHud();
        };
        arena.appendChild(orb);
        setTimeout(() => {
          if (!document.contains(orb) || ended || paused) return;
          orb.remove();
          takeYangDamage(8, '怨念弹幕命中！');
        }, 4200);
      }
    }, 2050);

    function cleanup() {
      clearInterval(regenIv); clearInterval(moveIv); clearInterval(atkIv);
      clearTimeout(chargeTimer); document.removeEventListener('keydown', onKey);
    }
    activeCleanup = cleanup;
    syncHud(); updateCdUI();
  }

  /* ---------- 9. 真结局与除魔支线结局 ---------- */
  function renderEndingTrue() {
    clearActive();
    ST.purified = true;
    if (!ST.endings.includes('true_redeem')) ST.endings.push('true_redeem');
    saveST();
    if (window.onDaoshiPurified) window.onDaoshiPurified(ST);
    setBackdrop('office_normal', 'dawn', false);
    if (window.SFX) { SFX.stopAll(); SFX.purify(); }

    const avgTal = ST.talScores.length ? Math.round(ST.talScores.reduce((a, b) => a + b, 0) / ST.talScores.length) : 95;
    const rank = ST.mercy >= 100 && ST.clues.length >= 10 ? '太上慈悲 · 当代天师' : (ST.mercy >= 60 ? '济世渡魂 · 茅山高道' : '斩妖护民 · 夜巡道长');
    const d = new Date(), date = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;

    const layer = $('#stLayer');
    layer.innerHTML = `<div class='st-modal-bg' style='background:radial-gradient(circle at 50% 15%,rgba(255,244,210,.92),rgba(232,196,130,.96))'>
      <div class='st-card' style='background:#fffdf6;color:#35210a;border:2px solid #c9922c;max-width:740px'>
        <div style='text-align:center;margin-bottom:14px'>
          <div style='font-size:12px;letter-spacing:4px;color:#9a6b1d'>真 结 局 · 道 士 感 化 完 满 通 关</div>
          <h3 style='font-size:30px;color:#8f4d00;margin:6px 0'>功 德 圆 满 · 准 予 下 班</h3>
          <div style='font-size:13px;color:#8f5e1a'>《青禾夜谈 · 0404 渡魂录》正式结案文书</div>
        </div>
        <div style='background:#fcf6e4;border:1px dashed #cfa34c;border-radius:10px;padding:14px 16px;font-size:13.5px;line-height:1.9;margin-bottom:14px'>
          <div><b>主持道长：</b>${esc(daoName())}　|　<b>道心封号：</b><span style='color:#9a1f16;font-weight:700'>${rank}</span></div>
          <div><b>游历耗时：</b>${fmtTime(ST.elapsedSec)}　|　<b>证物收集：</b>${ST.clues.length} / 14　|　<b>画符均分：</b>${avgTal}%</div>
          <div><b>累计功德：</b>${ST.merit}　|　<b>慈悲共鸣：</b>${ST.mercy}　|　<b>结案日期：</b>${date}</div>
          <div style='margin-top:8px;border-top:1px solid #e7d19b;padding-top:8px'><b>结案判词：</b>你破除了青禾安全 4 层三枚黑狗血镇魂钉，救出受困生魂与肉身的陈一诺，拷取全部黑心铁证移交法网，并最终以清心渡魂铃感化含冤离世的李慧敏，送她披着晨光准点下班。</div>
        </div>
        <div style='display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-bottom:16px'>
          <div style='text-align:center;width:170px'><img src='${A('hr_normal')}' style='width:120px;height:120px;object-fit:cover;border-radius:10px;border:2px solid #d9a73a'><div style='font-size:12px;margin-top:5px;color:#5e390b'><b>李慧敏 · 含笑归去</b><br>“谢谢道长，天亮了。”</div></div>
          <div style='text-align:center;width:170px'><img src='${A('candidate_normal')}' style='width:120px;height:120px;object-fit:cover;border-radius:10px;border:2px solid #d9a73a'><div style='font-size:12px;margin-top:5px;color:#5e390b'><b>陈一诺 · 平安团圆</b><br>“我会替李姐看望心心！”</div></div>
        </div>
        <div style='display:flex;gap:10px;justify-content:center;flex-wrap:wrap'>
          <button class='btn tao' id='endReturnSite' style='padding:10px 20px'>☀️ 返回已净化的「大厂直聘·阳气版」</button>
          <button class='btn mercy' id='endChapters' style='padding:10px 18px'>📖 打开七章目录重温</button>
        </div>
      </div>
    </div>`;
    $('#endReturnSite').onclick = () => closeStory(true);
    $('#endChapters').onclick = openChaptersModal;
  }

  function renderEndingSlay() {
    clearActive();
    if (!ST.endings.includes('slay')) ST.endings.push('slay');
    saveST();
    setBackdrop('interview_dark', 'cold', false);
    const layer = $('#stLayer');
    layer.innerHTML = `<div class='st-modal-bg'>
      <div class='st-card' style='text-align:center'>
        <h3>⚔️ 支线结局 · 铁血除魔</h3>
        <p style='font-size:14.5px;line-height:1.85;color:#dfd6c7'>五雷正法劈散了 0404 怨灵的最后一缕魂火，青禾安全 4 层自此再无闹鬼传闻，陈一诺也得以获救。<br>只是望着桌上那条没发给女儿的微信草稿，你终究轻叹一声：若当时收剑以清心铃渡化她，或许天亮时，她本可以笑着离开。</p>
        <div style='display:flex;gap:12px;justify-content:center;margin-top:18px;flex-wrap:wrap'>
          <button class='btn mercy' id='slayRetryTrue' style='padding:10px 20px'>🔔 回到第五章终面 · 改走感化真结局</button>
          <button class='btn line' id='slayExit' style='padding:10px 18px;color:#ddd;border-color:#666'>返回招聘页</button>
        </div>
      </div>
    </div>`;
    $('#slayRetryTrue').onclick = () => startChapter(5, 1, false);
    $('#slayExit').onclick = () => closeStory();
  }

  /* ---------- 对外 API ---------- */
  function openStory(directChapter = null) {
    ensureRoot();
    if (!root.querySelector('#stStage')) buildShell();
    root.classList.add('open');
    document.body.style.overflow = 'hidden';
    clearInterval(timerIv);
    timerIv = setInterval(() => {
      if (root.classList.contains('open')) {
        ST.elapsedSec++;
        const tm = $('#stTimer'); if (tm) tm.textContent = '⏱️ ' + fmtTime(ST.elapsedSec);
        if (ST.elapsedSec % 10 === 0) saveST();
      }
    }, 1000);
    if (typeof directChapter === 'number') startChapter(directChapter, 0, true);
    else showCover();
  }

  function closeStory(purifiedJump = false) {
    clearActive();
    startRain(false);
    clearInterval(timerIv);
    if (window.SFX) SFX.stopAll();
    if (root) root.classList.remove('open');
    document.body.style.overflow = '';
    if (purifiedJump && window.onDaoshiPurified) window.onDaoshiPurified(ST, true);
  }

  window.DAOSHI_STORY = { open: openStory, close: closeStory, getState: () => ST };
})();
