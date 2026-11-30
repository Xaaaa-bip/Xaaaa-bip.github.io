/* 《青禾夜谈 · 0404 渡魂录》第一人称 3D 中式恐怖探索、四大人形 Boss 战、六技能道法斗法与感化引擎 */
window.FPS_HORROR = (() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s || '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const fmtTime = sec => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;

  let root = null, running = false, paused = true, rafId = 0;
  let renderer, scene, camera, world, vm, flashlight, flashTarget, ambientLight, hemiLight, rainGroup;
  let player = null, keys = {}, dragLook = false, lastMouse = { x: 0, y: 0 };
  let projectiles = [], swordWaves = [], ghostOrbs = [], aoeZones = [], particles = [], chainPillars = [];
  let ghosts = [], activeBoss = null;
  let state = null;
  let subTimer = null, blackoutUntil = 0, shakeAmp = 0, swordAnim = 0, comboStep = 0, lastSwordTime = 0;
  let bellAnim = 0, leftAnim = 0, dashTime = 0, dashVec = null;
  let stepAcc = 0, scareCooldown = 12, heartbeatTimer = 0;
  let onKeyDownRef = null, onKeyUpRef = null, onMouseMoveRef = null, onMouseDownRef = null, onResizeRef = null;

  function freshState() {
    return {
      daoName: '清风道长',
      elapsed: 0,
      checkedIn: false,      // 户外签到领面试牌
      frontGateOpen: false,  // 大厦正大门开启
      boss1Defeated: false,  // Boss 1: 1F 守门阴差老周
      elevUnlocked: false,   // 1F 电梯密码 1125 已解
      on4F: false,           // 已乘电梯到达 4F
      boss2Defeated: false,  // Boss 2: 4F 红衣纸扎新娘
      boss3Defeated: false,  // Boss 3: 机房黑袍邪师分魂（血契判官）
      nailsPulled: 0,
      memoriesSeen: 0,
      chenSoulFreed: false,
      chenBodySaved: false,
      doorChamberOpen: false,
      doorBossOpen: false,
      bossStarted: false,
      bossPhase2: false,
      bossRedeemStep: 0,
      purified: false,
      merit: 0,
      mercy: 0,
      clues: ['c_wechat', 'c_badge'],
      ending: ''
    };
  }

  function ensureRoot() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'fpsRoot';
    root.innerHTML = `
      <div id='fpsCanvasWrap'></div>
      <div class='fp-hands' id='fpHands'>
        <img class='fp-hand-l' id='fpBellImg' src='assets/fp_bell.png' alt=''>
        <img class='fp-hand-r' id='fpSwordImg' src='assets/fp_sword.png' alt=''>
      </div>
      <div class='fps-vhs'></div>
      <div class='fps-vig' id='fpsVig'></div>
      <div class='fps-blood' id='fpsBlood'></div>
      <div class='fps-shield' id='fpsShield'></div>
      <div class='fps-flash' id='fpsFlash'></div>
      <div class='fps-jump' id='fpsJump'><img src='assets/face_jumpscare.jpg'></div>
      <div class='fps-boss-intro' id='fpsBossIntro'><img id='fbiImg' src=''><div class='calli' id='fbiTxt'></div></div>
      <div class='fps-cutscene' id='fpsCutscene'>
        <img class='fps-cs-bg' id='fcsBg' src='assets/cg_gate_rain.jpg'>
        <div class='fps-cs-grad'></div><div class='fps-cs-bar-t'></div><div class='fps-cs-bar-b'></div>
        <div class='fps-cs-box'>
          <div class='fps-cs-kicker' id='fcsKicker'></div>
          <div class='fps-cs-text' id='fcsText'></div>
          <div class='fps-cs-actions'><button class='btn tao' id='fcsNext' style='padding:9px 24px'>继续 ›</button><button class='fps-btn' id='fcsSkip'>跳过过场</button></div>
        </div>
      </div>
      <div id='fpsPopLayer' style='position:absolute;inset:0;pointer-events:none;z-index:22'></div>

      <div class='fps-hud-top'>
        <div class='fps-obj'>
          <div class='act' id='fpsAct'>第一幕 · 青禾大厦户外雨夜大门</div>
          <div class='goal' id='fpsGoal'>前往左侧保安签到亭登记入职，领取 0404 临时面试牌</div>
          <div class='sub' id='fpsObjSub'>WASD 移动 · 鼠标转向 · E 交互 · 左键三连剑 · 右键/Q 飞符 · V 闪避</div>
        </div>
        <div class='fps-right-hud'>
          <div class='fps-compass' id='fpsCompass'>
            <div class='fps-needle' id='fpsNeedle'></div>
            <div class='fps-compass-txt' id='fpsCompTxt'>阴气：平稳</div>
          </div>
          <div class='fps-top-btns'>
            <button class='fps-btn' id='fpsBtnMap'>📜 手记/地图 (Tab)</button>
            <button class='fps-btn' id='fpsBtnPause'>⏸ 暂停/操作 (Esc)</button>
            <button class='fps-btn' id='fpsBtnExit'>返回招聘页</button>
          </div>
        </div>
      </div>

      <div class='fps-bossbar' id='fpsBossBar'>
        <div class='bn'><span id='fpsBossName'>👻 Boss</span><span id='fpsBossTag'>怨气护体</span></div>
        <div class='row'><span>敌方怨气</span><div class='tr'><div class='fl hp' id='fpsBossHp' style='width:100%'></div></div></div>
        <div class='row'><span>感化/唤醒</span><div class='tr'><div class='fl rd' id='fpsBossRd' style='width:0%'></div></div></div>
      </div>

      <div class='fps-cross' id='fpsCross'></div>
      <div class='fps-interact' id='fpsInteract'><kbd>E</kbd><span id='fpsInteractTxt'>调查</span></div>
      <div class='fps-sub'><div class='fps-sub-inner' id='fpsSub'></div></div>

      <div class='fps-bottom'>
        <div class='fps-vitals'>
          <div class='fps-vrow'><span>护体阳气</span><div class='tr'><div class='fl yg' id='fpsYg' style='width:100%'></div></div></div>
          <div class='fps-vrow'><span>道法灵力</span><div class='tr'><div class='fl mp' id='fpsMp' style='width:100%'></div></div></div>
          <div class='fps-vrow'><span>冲刺体力</span><div class='tr'><div class='fl st' id='fpsSt' style='width:100%'></div></div></div>
        </div>
        <div class='fps-skills'>
          <button class='fps-sk' id='fsk1'><kbd>左键</kbd><b>🗡️ 桃木三连斩</b><small>三段出金色剑气波</small></button>
          <button class='fps-sk' id='fsk2'><kbd>右/Q</kbd><b>📜 追踪镇魂符</b><small>20灵 · 追踪定身</small></button>
          <button class='fps-sk' id='fsk3'><kbd>R</kbd><b>⚡ 茅山五雷法</b><small>32灵 · 多雷柱清场</small></button>
          <button class='fps-sk' id='fsk4'><kbd>F</kbd><b>🔔 清心渡魂铃</b><small>15灵 · 唤醒/感化/回阳</small></button>
          <button class='fps-sk' id='fsk5'><kbd>C/空</kbd><b>☯️ 八卦弹反罩</b><small>15灵 · 完美弹反36伤</small></button>
          <button class='fps-sk' id='fsk6'><kbd>V</kbd><b>💨 缩地闪避步</b><small>无敌滑步躲红圈</small></button>
        </div>
      </div>
      <div id='fpsModalHost'></div>
    `;
    document.body.appendChild(root);
    $('#fpsBtnMap').onclick = () => openNotebookModal();
    $('#fpsBtnPause').onclick = () => showPauseMenu(false);
    $('#fpsBtnExit').onclick = () => closeGame(false);
    $('#fsk1').onclick = () => castSword();
    $('#fsk2').onclick = () => castTalisman();
    $('#fsk3').onclick = () => castThunder();
    $('#fsk4').onclick = () => castBell();
    $('#fsk5').onclick = () => castShield();
    $('#fsk6').onclick = () => castDash();
    return root;
  }

  function say(text, cls = '', ms = 4600) {
    const el = $('#fpsSub'); if (!el) return;
    el.textContent = text;
    el.className = 'fps-sub-inner show ' + cls;
    clearTimeout(subTimer);
    subTimer = setTimeout(() => el && el.classList.remove('show'), ms);
  }

  function popCombat(txt, cls = 'atk') {
    const host = $('#fpsPopLayer'); if (!host) return;
    const el = document.createElement('div');
    el.className = 'dmg-pop ' + cls;
    el.style.left = (44 + Math.random() * 12) + '%';
    el.style.top = (36 + Math.random() * 10) + '%';
    el.textContent = txt;
    host.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  function flashScreen(color = '#fff', opacity = .7, dur = 260) {
    const f = $('#fpsFlash'); if (!f) return;
    f.style.background = color; f.style.opacity = opacity;
    setTimeout(() => { if (f) f.style.opacity = 0; }, dur);
  }

  function triggerJumpscare(dur = 700) {
    const j = $('#fpsJump'); if (!j) return;
    j.classList.add('on'); shakeAmp = .24;
    if (window.SFX) SFX.scream();
    flashScreen('#8c0008', .68, 380);
    setTimeout(() => j && j.classList.remove('on'), dur);
  }

  function addClue(id) {
    if (!id || state.clues.includes(id)) return;
    state.clues.push(id);
    const c = window.STORY_DATA && window.STORY_DATA.clues[id];
    if (c) say(`📜 收入手记：【${c.title}】—— 按 Tab 可看平面图与证物详情`, 'mercy', 4500);
    if (window.SFX) SFX.pageTurn();
  }

  function updateObjectiveUI() {
    const act = $('#fpsAct'), goal = $('#fpsGoal'), sub = $('#fpsObjSub'); if (!act) return;
    if (state.purified) {
      act.textContent = '终章 · 破晓新生 · 功德圆满';
      goal.textContent = '青禾大厦阴霾尽散，李慧敏与陈一诺均得平安解脱！';
      sub.textContent = `耗时 ${fmtTime(state.elapsed)} · 证物 ${state.clues.length}/14 · 功德 ${state.merit}`;
    } else if (!state.checkedIn) {
      act.textContent = '第一幕 · 户外雨夜 · 青禾大厦铁门外';
      goal.textContent = '步向左侧【门卫签到亭】登记夜间入职并查看白事灯笼下的寻人启事';
      sub.textContent = 'WASD 移动 · 鼠标 360° 环顾 · E 互动 · Tab 随时看地图';
    } else if (!state.on4F) {
      act.textContent = '第二幕 · 1F 阴森大堂 & 电梯惊魂';
      goal.textContent = !state.elevUnlocked
        ? '推门进入 1F 大堂，查看前台【保安值班本】找出密码，去北侧 1F 电梯门禁上 4 层'
        : (!state.boss1Defeated ? '⚔️ 击败或摇铃超度拦路的【Boss 1 · 守门阴差保安老周】！' : '走到 1F 电梯门前按【E】乘电梯直上青禾安全 4 层！');
      sub.textContent = '战斗：左键三连剑气 · 右键/Q 追踪黄符 · R 五雷 · F 渡魂铃 · C 完美弹反 · V 闪避';
    } else if (state.nailsPulled < 3 || !state.chenBodySaved || !state.boss2Defeated || !state.boss3Defeated) {
      act.textContent = `第三/四幕 · 4F 冥婚纸廊与机房破阵（钉 ${state.nailsPulled}/3 · Boss2${state.boss2Defeated ? '✓' : '×'} · Boss3${state.boss3Defeated ? '✓' : '×'}）`;
      const tasks = [];
      if (!state.boss2Defeated) tasks.push('前往西翼血镜档案廊拔【镇魂钉#1】并击碎【Boss 2 · 红衣纸扎新娘】');
      if (state.nailsPulled < 2) tasks.push('前往运营中心 0404 工位查草稿/拷铁证并拔【镇魂钉#2】');
      if (!state.chenSoulFreed) tasks.push('前往西北机房用【Q黄符+F清心铃】非杀伤唤醒【陈一诺生魂】');
      else if (!state.chenBodySaved) tasks.push('进入开启的北侧恒温暗间救醒【陈一诺肉身】');
      if (!state.boss3Defeated) tasks.push('拔除机房【镇魂钉#3】并击败【Boss 3 · 血契判官邪师分魂】');
      goal.textContent = tasks.slice(0, 2).join('；');
      sub.textContent = `记忆微光 ${state.memoriesSeen}/3 · 证物 ${state.clues.length}/14 · 功德 ${state.merit} · 记得用 V 躲避地面红圈！`;
    } else if (!state.bossStarted) {
      act.textContent = '第五幕 · 404 玻璃面试间已开启！';
      goal.textContent = '沿运营中心东侧步入【404 面试间红门】，迎战【Final Boss 4 · 0404 怨灵李慧敏】！';
      sub.textContent = `记忆共鸣 ${state.memoriesSeen}/3 · 先破其煞气与 3 根执念柱，再以【F 清心铃】感化她！`;
    } else if (activeBoss && !activeBoss.dead) {
      act.textContent = activeBoss.softened ? '终局感化 · 放下屠刀，渡她下班！' : (chainPillars.length ? `终局二阶段 · 斩断 ${chainPillars.length} 根执念柱！` : '终局一阶段 · 走位大战红衣李慧敏！');
      goal.textContent = activeBoss.softened
        ? '走近褪去血雾掩面哭泣的李慧敏，按【F 清心渡魂铃】展开三连深情感化！'
        : (chainPillars.length ? '躲开她的扑杀与血色地阵，冲向角落击碎发光 3D 执念柱！' : '灵活走位 + C完美弹反 + 左键三段剑气破其煞盾！');
      sub.textContent = `护体阳气 ${Math.round(player.yang)} · 灵力 ${Math.round(player.mp)} · 感化共鸣 ${Math.round(activeBoss.redeem)}%`;
    }
  }

  /* ---------- B线：2.5D 视差电影过场 & Boss 书法惊吓登场卡 ---------- */
  function playCutscene(slides, onDone) {
    const cs = $('#fpsCutscene'), bg = $('#fcsBg'), kick = $('#fcsKicker'), txt = $('#fcsText');
    if (!cs || !slides || !slides.length) { onDone && onDone(); return; }
    paused = true; releasePointer();
    let idx = 0;
    cs.classList.add('open');
    const onMove = e => {
      const rx = (e.clientX / innerWidth - .5) * -28, ry = (e.clientY / innerHeight - .5) * -18;
      bg.style.transform = `translate(${rx}px,${ry}px) scale(1.06)`;
    };
    window.addEventListener('mousemove', onMove);
    const finish = () => {
      window.removeEventListener('mousemove', onMove);
      cs.classList.remove('open');
      onDone && onDone();
    };
    const showSlide = () => {
      const s = slides[idx];
      bg.src = 'assets/' + s.img;
      kick.textContent = s.kicker || '';
      txt.textContent = s.text || '';
      $('#fcsNext').textContent = idx + 1 >= slides.length ? (s.btn || '踏入实景 ›') : '继续 ›';
      if (s.sfx && window.SFX && SFX[s.sfx]) SFX[s.sfx]();
    };
    $('#fcsNext').onclick = () => { idx++; if (idx >= slides.length) finish(); else showSlide(); };
    $('#fcsSkip').onclick = finish;
    showSlide();
  }

  function showBossIntro(imgName, title, subtitle) {
    const box = $('#fpsBossIntro'), im = $('#fbiImg'), tx = $('#fbiTxt');
    if (!box) return;
    im.src = 'assets/' + imgName;
    tx.innerHTML = `${esc(title)}<small>${esc(subtitle)}</small>`;
    box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
    if (window.SFX) SFX.scareSting();
    setTimeout(() => box && box.classList.remove('on'), 1550);
  }

  /* ---------- 创建高写实 3D 动态受光 Boss / 怪物 ---------- */
  function createHumanoidGhost(cfg) {
    const rig = world.createPhotorealGhost(cfg.rigType, world.tex);
    const aura = new THREE.PointLight(cfg.lightColor || 0xcc1818, cfg.lightInt || 1.8, 9.5);
    aura.position.y = 1.6;
    rig.root.add(aura);
    rig.root.position.set(cfg.x, 0, cfg.z);
    scene.add(rig.root);

    const g = Object.assign({
      grp: rig.root, rig, aura,
      hp: cfg.maxHp, maxHp: cfg.maxHp, redeem: cfg.initRedeem || 0,
      stunUntil: 0, atkCd: 1.8, orbCd: 2.8, aoeCd: 5.5, summonCd: 8.5,
      lungeState: 0, lungeTimer: 0, lungeDir: new THREE.Vector3(),
      stepTimer: 0, groanTimer: 2.2, walkPhase: Math.random() * 6, hitFlash: 0,
      active: cfg.active !== false, dead: false, softened: false,
      homeX: cfg.x, homeZ: cfg.z, speed: cfg.speed || 2.8
    }, cfg);
    g.grp.visible = g.active;
    ghosts.push(g);
    return g;
  }

  /* ---------- 碰撞与门 ---------- */
  function collidesAt(nx, nz, radius = .52) {
    for (let i = 0; i < world.colliders.length; i++) {
      const c = world.colliders[i];
      if (c.active === false) continue;
      if (nx + radius > c.x - c.hw && nx - radius < c.x + c.hw && nz + radius > c.z - c.hd && nz - radius < c.z + c.hd) return true;
    }
    return false;
  }
  function openDoor(id) {
    const d = world.doors[id]; if (!d || d.isOpen) return;
    d.isOpen = true; d.collider.active = false;
    if (d.led) d.led.color.setHex(0x28f09c);
    if (window.SFX) SFX.ding();
  }
  function closeDoor(id) {
    const d = world.doors[id]; if (!d || !d.isOpen) return;
    d.isOpen = false; d.collider.active = true;
    if (d.led) d.led.color.setHex(0xff1e1e);
    if (window.SFX) SFX.knock(2, .12, .95);
  }

  /* ---------- 初始化 3D 场景 ---------- */
  function initThree() {
    const wrap = $('#fpsCanvasWrap'); wrap.innerHTML = '';
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    wrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05080d);
    scene.fog = new THREE.FogExp2(0x05080d, .085);

    camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 68);
    scene.add(camera);

    ambientLight = new THREE.AmbientLight(0x121922, .28); scene.add(ambientLight);
    hemiLight = new THREE.HemisphereLight(0x203042, 0x06070a, .20); scene.add(hemiLight);

    flashlight = new THREE.SpotLight(0xfff1d6, 3.8, 25, Math.PI / 4.2, .45, 1.25);
    flashlight.position.set(.18, -.12, .05);
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.width = 512; flashlight.shadow.mapSize.height = 512;
    flashTarget = new THREE.Object3D(); flashTarget.position.set(0, -.05, -6);
    camera.add(flashlight); camera.add(flashTarget); flashlight.target = flashTarget;

    world = window.FPS_WORLD.buildWorld(scene);
    vm = world.createCameraGear(); camera.add(vm.root);

    // 户外 3D 下雨粒子系统（仅户外雨夜庭院可见！）
    rainGroup = new THREE.Group();
    const dropGeo = new THREE.BoxGeometry(.02, .45, .02);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x99b8d4, transparent: true, opacity: .42 });
    for (let i = 0; i < 140; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      m.position.set((2 + Math.random() * 21) * world.CELL, Math.random() * 8, (23.5 + Math.random() * 7.5) * world.CELL);
      rainGroup.add(m);
    }
    scene.add(rainGroup);

    player = {
      x: world.spawn.x, z: world.spawn.z, y: 1.65,
      yaw: 0, pitch: 0,
      yang: 100, mp: 100, stamina: 100,
      shieldUntil: 0, parryUntil: 0, invulnUntil: 0,
      cd: { sword: 0, tal: 0, thunder: 0, bell: 0, shield: 0, dash: 0 }
    };
    camera.position.set(player.x, player.y, player.z);

    projectiles = []; swordWaves = []; ghostOrbs = []; aoeZones = []; particles = []; chainPillars = []; ghosts = []; activeBoss = null;

    // 4 大独立 3D 人形 Boss + 受控生魂陈一诺！
    const pB1 = world.gridToWorld(11, 20.8);
    createHumanoidGhost({
      id: 'g_boss1', name: 'Boss 1 · 守门阴差保安老周', kind: 'boss1', rigType: 'guard',
      x: pB1.x, z: pB1.z, maxHp: 110, speed: 2.55, active: false, lightColor: 0x4eff96,
      onDefeat: () => {
        state.boss1Defeated = true; state.merit += 35; state.mercy += 15;
        addClue('c_floorplan');
        const elv = world.interactables.find(x => x.id === 'p_elevator_1f');
        if (elv) elv.label = '按 E 乘 1F 电梯直上青禾安全 4 层！';
        if (window.SFX) SFX.purify();
        say('✨ 老周惨绿灯笼熄灭，恢复清明鞠躬：“道长好本事……电梯已为你留门，4层贴满红喜字，万万小心邪师的纸扎新娘！”', 'mercy', 6500);
        updateObjectiveUI();
      }
    });

    const pB2 = world.gridToWorld(4.6, 12.2);
    createHumanoidGhost({
      id: 'g_boss2', name: 'Boss 2 · 红衣纸扎新娘（玄阴纸偶）', kind: 'boss2', rigType: 'paper',
      x: pB2.x, z: pB2.z, maxHp: 145, speed: 3.15, active: false, lightColor: 0xff2233,
      onDefeat: () => {
        state.boss2Defeated = true; state.merit += 45;
        // 清除所有纸人小鬼
        ghosts.forEach(m => { if (m.kind === 'minion') { m.dead = true; m.active = false; m.grp.visible = false; } });
        if (window.SFX) SFX.purify();
        say('🔥 红衣纸扎新娘燃起纯阳金火化为灰烬！阴亲外阵已破——快去安全运营中心 0404 工位与西北机房继续破阵！', 'mercy', 6200);
        scene.fog.color.setHex(0x05080d); scene.background.setHex(0x05080d);
        checkUnlockBossDoor(); updateObjectiveUI();
      }
    });

    const pChen = world.gridToWorld(2.5, 6.2);
    createHumanoidGhost({
      id: 'g_chen', name: '受控生魂 · 陈一诺（用 Q 黄符 + F 清心铃唤醒！）', kind: 'rescue', rigType: 'chen',
      x: pChen.x, z: pChen.z, maxHp: 90, speed: 2.15, active: false, lightColor: 0x3ee5c0,
      onRescue: () => {
        state.chenSoulFreed = true; state.doorChamberOpen = true;
        openDoor('chamber_door');
        state.merit += 35; state.mercy += 30;
        if (window.SFX) SFX.purify();
        say('✨ 缠绕陈一诺的红线寸寸崩断！“道长！北侧恒温暗间铁门开了，快进去救我肉身，也求你一定要渡化李姐！”', 'mercy', 6500);
        updateObjectiveUI();
      }
    });

    const pB3 = world.gridToWorld(3.0, 5.2);
    createHumanoidGhost({
      id: 'g_boss3', name: 'Boss 3 · 血契判官（黑袍邪师分魂）', kind: 'boss3', rigType: 'priest',
      x: pB3.x, z: pB3.z, maxHp: 165, speed: 2.9, active: false, lightColor: 0xb41eff,
      onDefeat: () => {
        state.boss3Defeated = true; state.merit += 55;
        if (window.SFX) SFX.thunder();
        say('⚡ 血契判官倒八卦镜炸碎，邪师分魂灰飞烟灭！赵明坤布下的聚财锁魂大阵彻底瓦解！', 'mercy', 6000);
        scene.fog.color.setHex(0x05080d); scene.background.setHex(0x05080d);
        checkUnlockBossDoor(); updateObjectiveUI();
      }
    });

    const pB4 = world.gridToWorld(20.8, 3.0);
    createHumanoidGhost({
      id: 'g_boss4', name: 'Final Boss · 0404 红衣怨灵李慧敏', kind: 'boss4', rigType: 'boss',
      x: pB4.x, z: pB4.z, maxHp: 200, speed: 3.45, active: false, lightColor: 0xff1624
    });

    const canvas = renderer.domElement;
    canvas.onclick = () => {
      if (!paused && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        try { canvas.requestPointerLock(); } catch (_) { }
      }
    };
    canvas.oncontextmenu = e => e.preventDefault();

    onMouseDownRef = e => {
      if (paused || !running || $('#fpsModalHost').children.length) return;
      if (document.pointerLockElement !== canvas) {
        dragLook = true; lastMouse.x = e.clientX; lastMouse.y = e.clientY;
        if (canvas.requestPointerLock && e.button === 0) { try { canvas.requestPointerLock(); } catch (_) { } }
      }
      if (e.button === 0) castSword();
      else if (e.button === 2) castTalisman();
    };
    canvas.addEventListener('mousedown', onMouseDownRef);
    window.addEventListener('mouseup', () => { dragLook = false; });

    onMouseMoveRef = e => {
      if (paused || !running) return;
      if (document.pointerLockElement === canvas) {
        player.yaw -= e.movementX * .0024;
        player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - e.movementY * .0022));
      } else if (dragLook) {
        const dx = e.clientX - lastMouse.x, dy = e.clientY - lastMouse.y;
        lastMouse.x = e.clientX; lastMouse.y = e.clientY;
        player.yaw -= dx * .0045;
        player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - dy * .004));
      }
    };
    document.addEventListener('mousemove', onMouseMoveRef);

    onKeyDownRef = e => {
      if (!running) return;
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === 'tab') { e.preventDefault(); if (!$('#fpsModalHost').children.length) openNotebookModal(); else closeSubModal(); return; }
      if (k === 'escape') { if ($('#fpsModalHost').children.length) closeSubModal(); else showPauseMenu(false); return; }
      if (paused || $('#fpsModalHost').children.length) return;
      if (k === 'e') tryInteract();
      else if (k === '1') castSword();
      else if (k === 'q' || k === '2') castTalisman();
      else if (k === 'r' || k === '3') castThunder();
      else if (k === 'f' || k === '4') castBell();
      else if (k === 'c' || k === ' ' || k === '5') { e.preventDefault(); castShield(); }
      else if (k === 'v' || k === '6') castDash();
    };
    onKeyUpRef = e => { keys[e.key.toLowerCase()] = false; };
    document.addEventListener('keydown', onKeyDownRef);
    document.addEventListener('keyup', onKeyUpRef);

    onResizeRef = () => {
      if (!renderer || !camera) return;
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight);
    };
    window.addEventListener('resize', onResizeRef);
  }

  /* ---------- 第一人称六大强化道法战斗技能 ---------- */
  function getForwardVec() {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
    return dir.normalize();
  }

  function spawnBurstParticles(pos, colorHex, count = 14) {
    const geo = new THREE.SphereGeometry(.055, 5, 5);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat); m.position.copy(pos); scene.add(m);
      particles.push({ mesh: m, vel: new THREE.Vector3((Math.random() - .5) * 4.8, Math.random() * 3.8, (Math.random() - .5) * 4.8), life: .52 + Math.random() * .32 });
    }
  }

  // 技能 1：桃木剑三连斩（第三击斩出 3D 金色月牙剑气波！）
  function castSword() {
    const now = performance.now();
    if (now < player.cd.sword) return;
    comboStep = (now - lastSwordTime < 950) ? (comboStep % 3) + 1 : 1;
    lastSwordTime = now;
    player.cd.sword = now + (comboStep === 3 ? 520 : 360);
    swordAnim = 1.0;
    player.mp = Math.min(100, player.mp + 8);
    if (window.SFX) SFX.sword();

    const fwd = getForwardVec();
    const fwdFlat = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
    const pPos = new THREE.Vector3(player.x, 1.35, player.z);
    let hitAny = false;

    // 第三段重劈：发射 3D 穿透金色月牙剑气波！
    if (comboStep === 3) {
      const wave = new THREE.Mesh(
        new THREE.TorusGeometry(.52, .07, 6, 16, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0xffe066, side: THREE.DoubleSide })
      );
      wave.rotation.x = Math.PI / 2; wave.rotation.z = player.yaw;
      wave.position.set(player.x, 1.35, player.z).addScaledVector(fwdFlat, .9);
      const wl = new THREE.PointLight(0xffcf4d, 2.2, 8); wave.add(wl);
      scene.add(wave);
      swordWaves.push({ mesh: wave, vel: fwdFlat.clone().multiplyScalar(15), life: .65, hitIds: new Set() });
      popCombat('⚡ 三段剑气破空！', 'atk');
    }

    // 斩断血球
    for (let i = ghostOrbs.length - 1; i >= 0; i--) {
      const o = ghostOrbs[i];
      if (o.mesh.position.distanceTo(pPos) < 4.2 && o.mesh.position.clone().sub(pPos).normalize().dot(fwd) > .32) {
        spawnBurstParticles(o.mesh.position, 0xffd859, 10);
        scene.remove(o.mesh); ghostOrbs.splice(i, 1);
        player.mp = Math.min(100, player.mp + 10); state.merit += 3; hitAny = true;
      }
    }
    // 斩击 3D 执念柱
    for (let i = chainPillars.length - 1; i >= 0; i--) {
      const cp = chainPillars[i];
      const to = new THREE.Vector3(cp.grp.position.x - player.x, 0, cp.grp.position.z - player.z);
      if (to.length() < 4.1 && to.normalize().dot(fwdFlat) > .42) {
        damageChainPillar(i, comboStep === 3 ? 50 : 38); hitAny = true;
      }
    }
    // 近战劈中 3D 人形怪物！
    const baseDmg = comboStep === 1 ? 20 : (comboStep === 2 ? 24 : 32);
    ghosts.forEach(g => {
      if (!g.active || g.dead) return;
      const to = new THREE.Vector3(g.grp.position.x - player.x, 0, g.grp.position.z - player.z);
      if (to.length() < 4.3 && to.normalize().dot(fwdFlat) > .44) {
        damageGhost(g, baseDmg, 'sword'); hitAny = true;
      }
    });
    if (hitAny) { const cr = $('#fpsCross'); if (cr) { cr.classList.add('hit'); setTimeout(() => cr.classList.remove('hit'), 160); } }
  }

  // 技能 2：三清镇魂追踪飞符
  function castTalisman() {
    const now = performance.now();
    if (now < player.cd.tal || player.mp < 20) return;
    player.mp -= 20; player.cd.tal = now + 1650; leftAnim = 1.0;
    if (window.SFX) SFX.talisman();
    const fwd = getForwardVec();
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new THREE.PlaneGeometry(.3, .56), new THREE.MeshBasicMaterial({ map: world.tex.talismanTex, side: THREE.DoubleSide })));
    grp.add(new THREE.PointLight(0xffcc33, 2.5, 9));
    grp.position.set(player.x, 1.48, player.z).addScaledVector(fwd, .8);
    scene.add(grp);
    projectiles.push({ grp, vel: fwd.clone().multiplyScalar(18), life: 2.4 });
  }

  // 技能 3：茅山五雷正法（多雷柱 + 雷纹阵）
  function castThunder() {
    const now = performance.now();
    if (now < player.cd.thunder || player.mp < 32) return;
    let targetPos = new THREE.Vector3(player.x, 0, player.z).addScaledVector(getForwardVec(), 6.5);
    let targetGhost = null, bestD = 16;
    const nearPillar = chainPillars.find(cp => Math.hypot(cp.grp.position.x - player.x, cp.grp.position.z - player.z) < 6.0);
    if (nearPillar) targetPos.copy(nearPillar.grp.position);
    else {
      ghosts.forEach(g => {
        if (!g.active || g.dead || g.kind === 'rescue') return;
        const d = Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z);
        if (d < bestD) { bestD = d; targetGhost = g; targetPos.copy(g.grp.position); }
      });
    }
    const nearChen = ghosts.find(g => g.active && !g.dead && g.kind === 'rescue' && Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z) < 9);
    if (!targetGhost && !nearPillar && nearChen) {
      say('⚠️ 不可对陈一诺生魂施展五雷正法！请用【Q 镇魂黄符 + F 清心铃】！', 'ghost', 3400); return;
    }

    player.mp -= 32; player.cd.thunder = now + 4200;
    if (window.SFX) SFX.thunder();
    flashScreen('#dff4ff', .76, 240); shakeAmp = .16;

    // 3 道交错 3D 雷电柱 + 地面金色雷环
    const bolts = [];
    [[0, 0], [.5, .4], [-.45, -.35]].forEach(([ox, oz]) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(.14, .36, 3.8, 7), new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: .95 }));
      bolt.position.set(targetPos.x + ox, 1.9, targetPos.z + oz); scene.add(bolt); bolts.push(bolt);
    });
    const bl = new THREE.PointLight(0x8fd4ff, 10, 24); bl.position.set(targetPos.x, 2.2, targetPos.z); scene.add(bl);
    setTimeout(() => { bolts.forEach(b => scene.remove(b)); scene.remove(bl); }, 300);
    spawnBurstParticles(new THREE.Vector3(targetPos.x, 1.2, targetPos.z), 0x8fd4ff, 26);

    for (let i = ghostOrbs.length - 1; i >= 0; i--) {
      if (ghostOrbs[i].mesh.position.distanceTo(new THREE.Vector3(player.x, 1.3, player.z)) < 10) { scene.remove(ghostOrbs[i].mesh); ghostOrbs.splice(i, 1); }
    }
    for (let i = chainPillars.length - 1; i >= 0; i--) {
      if (chainPillars[i].grp.position.distanceTo(targetPos) < 5.5) damageChainPillar(i, 60);
    }
    // 范围伤及附近所有敌对纸人小鬼与主目标！
    ghosts.forEach(g => {
      if (!g.active || g.dead || g.kind === 'rescue') return;
      if (g === targetGhost || Math.hypot(g.grp.position.x - targetPos.x, g.grp.position.z - targetPos.z) < 4.5) {
        damageGhost(g, 46, 'thunder');
      }
    });
  }

  // 技能 4：清心渡魂铜铃（双环渡化波 + 回阳 + 感化）
  function castBell() {
    const now = performance.now();
    if (now < player.cd.bell || player.mp < 15) return;
    player.mp -= 15; player.cd.bell = now + 2100; bellAnim = 1.0;
    player.yang = Math.min(100, player.yang + 18);
    if (window.SFX) SFX.bell();

    [0, 1].forEach(idx => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.5 + idx * .4, .055, 8, 32), new THREE.MeshBasicMaterial({ color: idx ? 0x7ef5c5 : 0xffe07d, transparent: true, opacity: .9 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(player.x, .85 + idx * .35, player.z); scene.add(ring);
      let s = 1;
      const iv = setInterval(() => {
        s += .78; ring.scale.set(s, s, 1); ring.material.opacity = Math.max(0, .9 - s * .08);
        if (s > 11.5) { clearInterval(iv); scene.remove(ring); }
      }, 28);
    });

    let hit = false;
    ghosts.forEach(g => {
      if (!g.active || g.dead) return;
      if (Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z) > 10.5) return;
      hit = true;
      if (g.kind === 'rescue') {
        g.redeem = Math.min(100, g.redeem + 34);
        popCombat(`🔔 生魂唤醒 ${Math.round(g.redeem)}%`, 'mercy');
        if (g.redeem >= 100) { g.dead = true; g.active = false; g.grp.visible = false; g.onRescue && g.onRescue(); }
      } else if (g.kind === 'boss1') {
        g.redeem = Math.min(100, g.redeem + 35); g.hp = Math.max(0, g.hp - 16);
        popCombat('🔔 渡魂超度！', 'mercy');
        if (g.redeem >= 100 || g.hp <= 22) { g.dead = true; g.active = false; g.grp.visible = false; g.onDefeat && g.onDefeat(); }
      } else if (g.kind === 'minion') {
        g.stunUntil = now + 2600; g.hp -= 25;
        if (g.hp <= 0) { g.dead = true; g.active = false; g.grp.visible = false; spawnBurstParticles(g.grp.position, 0xffe07d, 14); }
      } else if (g.kind === 'boss4') {
        if (g.softened && chainPillars.length === 0) openBossRedeemDialogue(g);
        else {
          g.redeem = Math.min(88, g.redeem + 14);
          popCombat('🔔 感化 +14%', 'mercy');
          say(chainPillars.length ? '🔔 铃声被室内 3D 执念柱挡住！先击碎三根执念柱！' : '🔔 清心铃涤荡煞气（感化+14%），继续攻破她的护盾！', 'mercy', 3200);
        }
      }
    });
    if (!hit) popCombat('🔔 护体阳气 +18', 'mercy');
  }

  // 技能 5：八卦金光护体 & 完美弹反（0.65s 完美格挡窗！）
  function castShield() {
    const now = performance.now();
    if (now < player.cd.shield || player.mp < 15) return;
    player.mp -= 15; player.cd.shield = now + 3500;
    player.shieldUntil = now + 1800;
    player.parryUntil = now + 680;
    if (window.SFX) SFX.shield();
    if (vm && vm.bagua) vm.bagua.visible = true;
    const sh = $('#fpsShield'); if (sh) { sh.classList.add('on'); setTimeout(() => { sh.classList.remove('on'); if (vm && vm.bagua) vm.bagua.visible = false; }, 1800); }
    popCombat('☯️ 八卦弹反罩开启！', 'mercy');
  }

  // 技能 6：疾风缩地步（无敌闪避 Dash！）
  function castDash() {
    const now = performance.now();
    if (now < player.cd.dash || player.stamina < 22) return;
    player.stamina -= 22; player.cd.dash = now + 1350;
    player.invulnUntil = now + 420;
    dashTime = .22;
    let mx = 0, mz = 0;
    if (keys['w']) mz -= 1; if (keys['s']) mz += 1;
    if (keys['a']) mx -= 1; if (keys['d']) mx += 1;
    if (mx === 0 && mz === 0) mz = -1;
    const len = Math.hypot(mx, mz); mx /= len; mz /= len;
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    dashVec = new THREE.Vector3(mx * cos + mz * sin, 0, -mx * sin + mz * cos).normalize();
    if (window.SFX) SFX.sword();
    popCombat('💨 缩地闪避！', 'mercy');
  }

  /* ---------- 伤害、召唤纸人、地面血红八卦 AOE ---------- */
  function spawnAoeCircle(x, z, radius = 2.6, delay = 1.35, dmg = 22) {
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius - .18, radius, 28),
      new THREE.MeshBasicMaterial({ color: 0xff2228, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = .05; grp.add(ring);
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 28),
      new THREE.MeshBasicMaterial({ color: 0xc40c14, transparent: true, opacity: .28, side: THREE.DoubleSide })
    );
    fill.rotation.x = -Math.PI / 2; fill.position.y = .04; grp.add(fill);
    grp.position.set(x, 0, z);
    scene.add(grp);
    aoeZones.push({ grp, fill, x, z, radius, timer: delay, maxDelay: delay, dmg });
  }

  function spawnPaperMinions(parent) {
    const alive = ghosts.filter(g => g.kind === 'minion' && g.active && !g.dead).length;
    if (alive >= 2) return;
    say('👻 红衣纸扎新娘咯咯诡笑，召唤出两具【3D 纸人小鬼】从两侧包抄！！', 'ghost', 3600);
    [-2.4, 2.4].forEach(off => {
      const mx = parent.grp.position.x + off, mz = parent.grp.position.z + 1.2;
      if (!collidesAt(mx, mz, .4)) {
        createHumanoidGhost({
          id: 'm_' + Math.random(), name: '纸人小鬼', kind: 'minion', rigType: 'minion',
          x: mx, z: mz, maxHp: 42, speed: 3.1, active: true, lightColor: 0xff4444
        });
      }
    });
  }

  function damageChainPillar(idx, dmg) {
    const cp = chainPillars[idx]; if (!cp) return;
    cp.hp -= dmg;
    if (window.SFX) SFX.hitFlesh();
    spawnBurstParticles(cp.grp.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xff8c42, 16);
    popCombat(`⛓️ 执念柱 -${dmg}`, 'atk');
    if (cp.hp <= 0) {
      scene.remove(cp.grp); chainPillars.splice(idx, 1);
      if (window.SFX) SFX.thunder(); flashScreen('#ffbd59', .45, 240);
      state.merit += 18; state.mercy += 12;
      say(`⛓️ ${cp.title} 轰然崩碎！“${cp.cry}”`, 'mercy', 5000);
      if (activeBoss) { activeBoss.redeem = Math.min(92, activeBoss.redeem + 16); activeBoss.hp = Math.max(25, activeBoss.hp - 16); checkBossSoftened(activeBoss); }
      updateObjectiveUI();
    }
  }

  function damageGhost(g, dmg, kind) {
    if (!g || !g.active || g.dead) return;
    if (window.SFX) SFX.hitFlesh();
    spawnBurstParticles(g.grp.position.clone().add(new THREE.Vector3(0, 1.4, 0)), kind === 'thunder' ? 0x99d8ff : 0xffd859, 16);

    if (g.kind === 'rescue') {
      g.redeem = Math.min(100, g.redeem + (kind === 'tal' ? 30 : 15));
      if (kind === 'tal') g.stunUntil = performance.now() + 2600;
      popCombat(`✨ 斩黑丝 唤醒${Math.round(g.redeem)}%`, 'mercy');
      if (g.redeem >= 100) { g.dead = true; g.active = false; g.grp.visible = false; g.onRescue && g.onRescue(); }
      return;
    }

    let realDmg = (g.kind === 'boss4' && chainPillars.length > 0) ? Math.round(dmg * .38) : dmg;
    if (g.lungeState === 1 || g.lungeState === 2) {
      g.lungeState = 0; g.lungeTimer = 0; realDmg += 16;
      g.stunUntil = performance.now() + 2000;
      const push = new THREE.Vector3(g.grp.position.x - player.x, 0, g.grp.position.z - player.z).normalize();
      const tx = g.grp.position.x + push.x * 2.4, tz = g.grp.position.z + push.z * 2.4;
      if (!collidesAt(tx, tz, .45)) { g.grp.position.x = tx; g.grp.position.z = tz; }
      popCombat(`💥 破招暴击 -${realDmg}！`, 'atk');
    } else {
      popCombat(`-${realDmg}`, 'atk');
    }
    if (kind === 'tal') g.stunUntil = performance.now() + 2400;

    g.hp = Math.max(0, g.hp - realDmg);
    g.redeem = Math.min(92, g.redeem + (kind === 'tal' ? 8 : 4));
    state.merit += 4;

    if (g.hp <= 0) {
      if (g.kind === 'boss4') { g.hp = 1; openBossZeroHpChoice(g); return; }
      g.dead = true; g.active = false; g.grp.visible = false;
      spawnBurstParticles(g.grp.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xffd86b, 28);
      g.onDefeat && g.onDefeat();
    } else if (g.kind === 'boss4') {
      if (!state.bossPhase2 && g.hp <= 132) spawnBossChainPillars();
      checkBossSoftened(g);
    }
  }

  function spawnBossChainPillars() {
    state.bossPhase2 = true;
    if (window.SFX) SFX.scareSting(); flashScreen('#9a0010', .55, 320);
    say('⚠️ 面试间四壁渗血！三根【3D 黑血执念柱】在房间角落升起，快一边闪避一边斩碎它们！', 'ghost', 5600);
    [
      { gx: 18.8, gz: 2.2, title: '执念柱【未竟之责】', cry: '我明明把所有凌晨告警都处理完了……为什么还是没能等到换班……' },
      { gx: 22.8, gz: 2.2, title: '执念柱【不甘枉死】', cry: '拼命干活的人死在工位，设邪阵的赵明坤却高枕无忧……' },
      { gx: 22.6, gz: 8.4, title: '执念柱【孤守寒夜】', cry: '整整一年……四层没有开过一盏暖灯，我好冷……' }
    ].forEach(sp => {
      const p = world.gridToWorld(sp.gx, sp.gz);
      const grp = new THREE.Group();
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.32, .38, 2.8, 8), new THREE.MeshStandardMaterial({ color: 0x260508, emissive: 0xe61818, emissiveIntensity: .9 }));
      cyl.position.y = 1.4; grp.add(cyl);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.56, .05, 8, 20), new THREE.MeshBasicMaterial({ color: 0xff9b42 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 1.5; grp.add(ring);
      const pl = new THREE.PointLight(0xff2828, 2.0, 7.5); pl.position.y = 1.8; grp.add(pl);
      grp.position.set(p.x, 0, p.z); scene.add(grp);
      chainPillars.push({ grp, ring, hp: 75, title: sp.title, cry: sp.cry });
    });
    updateObjectiveUI();
  }

  function checkBossSoftened(g) {
    if (!g.softened && chainPillars.length === 0 && (g.hp <= 68 || g.redeem >= 65)) {
      g.softened = true;
      // 写实模型柔和泛起温暖金光，黑血煞气彻底退散！
      g.rig.bodyMat.emissive.setHex(0xffd27a); g.rig.bodyMat.emissiveIntensity = .42;
      g.rig.mistRing.material.color.setHex(0xffd87a);
      g.rig.wisp1.material.color.setHex(0xffe094);
      g.aura.color.setHex(0xffc966);
      scene.fog.color.setHex(0x1f140a); scene.background.setHex(0x1f140a);
      if (window.SFX) SFX.bell();
      say('✨ 怨气尽散！李慧敏黑血煞气褪去、掩面轻泣：“道长别打了……”——快走近她按【F 清心渡魂铃】感化她！', 'mercy', 7000);
      $('#fpsBossBar').classList.add('soft'); $('#fsk4').classList.add('glow');
      updateObjectiveUI();
    }
  }

  /* ---------- 3D 物理交互（户外签到、1F电梯、拔3钉、记残影、救陈一诺） ---------- */
  function findNearestInteract() {
    const fwd = getForwardVec(), f2 = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
    let best = null, bestD = 3.3;
    Object.values(world.doors).forEach(d => {
      if (d.isOpen) return;
      const dist = Math.hypot(d.closedX - player.x, d.closedZ - player.z);
      if (dist < 3.1 && dist < bestD) { bestD = dist; best = { type: 'door', obj: d, label: d.label }; }
    });
    world.interactables.forEach(it => {
      if (it.done) return;
      const dist = Math.hypot(it.x - player.x, it.z - player.z);
      if (dist < 3.2 && dist < bestD) {
        const to = new THREE.Vector3(it.x - player.x, 0, it.z - player.z).normalize();
        if (to.dot(f2) > .18 || dist < 1.7) { bestD = dist; best = { type: 'prop', obj: it, label: it.label }; }
      }
    });
    return best;
  }

  function tryInteract() {
    const near = findNearestInteract(); if (!near) return;
    if (near.type === 'door') {
      const d = near.obj;
      if (d.id === 'front_gate') say('🔒 青禾大厦玻璃门反锁！请先到左侧【门卫签到亭】登记入职领取临时工牌。', 'ghost', 4200);
      else if (d.id === 'chamber_door') say('🔒 北侧恒温暗间铁门被红线锁死！先在机房内用【Q 黄符 + F 清心铃】唤醒陈一诺生魂！', 'ghost', 4400);
      else if (d.id === 'boss_door') say('🔒 404 面试间血雾封门！需先拔除 3 枚镇魂钉、击败纸扎新娘与血契判官并救醒陈一诺！', 'ghost', 4600);
      return;
    }
    const it = near.obj;
    if (it.id === 'p_elevator_1f') {
      if (!state.elevUnlocked) openKeypadModal();
      else if (!state.boss1Defeated) say('⚠️ 守门阴差保安老周正死死堵在电梯外！先击败或用【F 清心铃】超度他！', 'ghost', 4200);
      else rideElevatorTo4F();
      return;
    }

    it.done = true;
    if (it.kind !== 'body') it.grp.visible = false;
    if (it.clue) addClue(it.clue);

    if (it.id === 'p_checkin') {
      state.checkedIn = true; state.frontGateOpen = true; state.merit += 10;
      openDoor('front_gate');
      if (window.SFX) { SFX.scareSting(); SFX.flickerBuzz(); }
      blackoutUntil = performance.now() + 550;
      say('🚪 刚签下名字，门前白事灯笼骤然渗血转红！青禾大厦正大门缓缓滑开——冷风顺着大厅涌了出来……', 'ghost', 5600);
      updateObjectiveUI();
    } else if (it.kind === 'nail') {
      state.nailsPulled++; state.merit += 25;
      if (window.SFX) SFX.nailPull();
      blackoutUntil = performance.now() + 1400; shakeAmp = .2; flashScreen('#96000c', .7, 360);
      if (it.nailNum === 1) {
        const b2 = ghosts.find(g => g.id === 'g_boss2');
        if (b2) { b2.active = true; b2.grp.visible = true; }
        scene.fog.color.setHex(0x180307); scene.background.setHex(0x180307);
        showBossIntro('boss_bride.png', '玄阴纸偶 · 红衣纸扎新娘', 'Boss 2 · 纸廊冥婚傀儡');
        say('🩸 拔出【巽位镇魂钉】！红纸灯笼剧烈摇晃——【Boss 2 · 红衣纸扎新娘】咔哒扭头冲出冥婚纸廊！！', 'ghost', 6400);
      } else if (it.nailNum === 2) {
        say('🩸 拔出【离位 0404 椅底镇魂钉】！整个运营中心屏幕骤红，远处传来李慧敏痛苦的哀嚎……快去西北机房救陈一诺并拔第 3 枚钉！', 'ghost', 5600);
      } else if (it.nailNum === 3) {
        const b3 = ghosts.find(g => g.id === 'g_boss3');
        if (b3) { b3.active = true; b3.grp.visible = true; }
        scene.fog.color.setHex(0x14041a); scene.background.setHex(0x14041a);
        showBossIntro('boss_priest.png', '血契判官 · 黑袍邪师分魂', 'Boss 3 · 倒八卦锁魂阵主');
        say('🩸 拔出【坤位机房镇魂钉】！黑袍翻卷——【Boss 3 · 血契判官（邪师分魂）】手持哭丧幡降临机房！！躲开脚下红圈！！', 'ghost', 6500);
      }
      checkUnlockBossDoor(); updateObjectiveUI();
    } else if (it.kind === 'memory') {
      state.memoriesSeen++; state.mercy += 22; state.merit += 15;
      if (window.SFX) SFX.bell(); flashScreen('#ffe2a8', .38, 350);
      say(it.memText + `（本心微光 ${state.memoriesSeen}/3）`, 'mercy', 7200);
      updateObjectiveUI();
    } else if (it.kind === 'body') {
      state.chenBodySaved = true; state.merit += 35; state.mercy += 25;
      if (window.SFX) SFX.purify();
      say('☀️ 暖阳护身符起效！陈一诺苏醒落泪：“道长……李姐就在东侧 404 面试间，求你破掉邪师分魂后去渡化她！”', 'mercy', 6500);
      checkUnlockBossDoor(); updateObjectiveUI();
    } else {
      state.merit += 8; say(it.note || '记下了关键线索。', '', 5400); updateObjectiveUI();
    }
  }

  function rideElevatorTo4F() {
    paused = true;
    blackoutUntil = performance.now() + 1800;
    if (window.SFX) { SFX.flickerBuzz(); SFX.knock(3, .22, .7); }
    flashScreen('#000', 1, 1400);
    say('🛗 电梯门关闭，楼层红字疯狂跳动：1F → 2F → 3F → 4F……骤然停电一瞬，玻璃倒影里闪过一抹红衣！', 'ghost', 4800);
    setTimeout(() => {
      state.on4F = true;
      const p4 = world.gridToWorld(11, 13.4);
      player.x = p4.x; player.z = p4.z; player.yaw = 0; player.pitch = 0;
      if (rainGroup) rainGroup.visible = false;
      if (window.SFX) SFX.rainOff();
      // 激活机房陈一诺生魂
      const ch = ghosts.find(g => g.id === 'g_chen');
      if (ch) { ch.active = true; ch.grp.visible = true; }
      paused = false;
      if (window.SFX) SFX.scareSting();
      say('🚪 “叮——4 层到了。”走廊两旁竟挂满中式冥婚红灯笼与大红囍字！先向西翼档案廊查明真相并拔除镇魂钉！', 'ghost', 6500);
      updateObjectiveUI();
    }, 1250);
  }

  function checkUnlockBossDoor() {
    if (state.nailsPulled >= 3 && state.boss2Defeated && state.boss3Defeated && state.chenBodySaved && !state.doorBossOpen) {
      state.doorBossOpen = true;
      openDoor('boss_door');
      if (window.SFX) SFX.bell();
      say('🔔 邪阵全破、纸偶与判官伏诛、陈一诺获救！东侧【404 玻璃面试间】大门已然洞开，进去直面李慧敏吧！', 'mercy', 6800);
    }
  }

  /* ---------- 模态弹窗（操作说明、密码锁、地图手记、感化三连对话、画符、结案） ---------- */
  function releasePointer() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) { } }
  function closeSubModal() { $('#fpsModalHost').innerHTML = ''; paused = false; }

  function showPauseMenu(isIntro = false) {
    paused = true; releasePointer();
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel'>
      <h2>${isIntro ? '青禾夜谈 · 0404 渡魂录（3D 中式恐怖动作版）' : '⏸ 暂 停 · 茅 山 夜 巡'}</h2>
      <p style='font-size:14px;line-height:1.8;color:#d6ccb8;margin:6px 0 12px'>
        ${isIntro ? '深夜大雨，你站在 <b>青禾安全大厦铁门外</b>——门前挂着招魂白灯笼，柱底插着三根倒头香。<br>从<b>大门入职签到 → 1F 阴森大堂大战守门阴差老周 → 乘电梯直上 4F 冥婚纸廊 → 斩杀红衣纸扎新娘与血契邪师判官 → 机房解救陈一诺 → 404 面试间大战 3D 人形怨灵李慧敏并感化渡魂</b>！全程 3D 立体人形怪物 + 6 技能爽快斗法！' : '可随时按 Tab 查看 3 层立体罗盘平面图与全部证物手记。'}
      </p>
      <div class='fps-keys'>
        <div><kbd>W A S D</kbd> 第一人称走位移动</div>
        <div><kbd>鼠标</kbd> 360° 环顾瞄准</div>
        <div><kbd>Shift / V</kbd> 疾跑 / 缩地无敌闪避</div>
        <div><kbd>E</kbd> 签到 / 开门 / 搜证 / 拔钉</div>
        <div><kbd>左键</kbd> 桃木三连斩（三段剑气波）</div>
        <div><kbd>右键 / Q</kbd> 发射追踪 3D 镇魂黄符</div>
        <div><kbd>R</kbd> 茅山五雷正法（多雷柱清场）</div>
        <div><kbd>F</kbd> 清心渡魂铃（唤醒/感化/回阳）</div>
        <div><kbd>C / 空格</kbd> 八卦护体 & 完美弹反(36伤)</div>
        <div><kbd>Tab</kbd> 暂停看全局平面图与证物</div>
      </div>
      <div style='display:flex;gap:10px;flex-wrap:wrap;justify-content:center'>
        <button class='btn tao' id='fpsResumeBtn' style='padding:11px 26px;font-size:15px'>☯️ ${isIntro ? '撑伞步入雨夜 · 前往青禾大门' : '继续夜巡 / 锁定视角'}</button>
        <button class='btn mercy' id='fpsOpenMapFromPause' style='padding:11px 18px'>📜 查看地图与证物</button>
        <button class='btn line' id='fpsQuitToSite' style='padding:11px 16px;color:#ccc;border-color:#555'>返回大厂直聘网页</button>
      </div>
    </div></div>`;
    $('#fpsResumeBtn').onclick = () => {
      if (window.SFX) { SFX.init(); SFX.droneOn(.6); if (!state.on4F) SFX.rainOn(.055); }
      closeSubModal();
      const enter3D = () => {
        paused = false;
        const cv = renderer && renderer.domElement;
        if (cv && cv.requestPointerLock) { try { cv.requestPointerLock(); } catch (_) { } }
        if (isIntro) say('冷雨倾盆，青禾安全大厦血红招牌在头顶滋滋作响。先去左侧【门卫签到亭】登记入职吧！', '', 5400);
      };
      if (isIntro && !state.checkedIn) {
        playCutscene([
          { img: 'cg_gate_rain.jpg', kicker: '序 幕 · 冬 月 廿 六 · 深 夜 23:45', text: '暴雨倾盆。陈一诺失联后的第二夜，你携百年雷击桃木剑与三清铜铃来到青禾安全大厦铁门外。\n湿冷水泥裂缝里插着三根冒青烟的祭香，门柱旁两盏招魂白灯笼在雨风中悄然摇晃……', sfx: 'bell' },
          { img: 'cg_gate_rain.jpg', kicker: '茅 山 夜 巡 · 假 装 应 聘', text: '“44K 夜间安全运营，今晚 00:00 终面”——这哪里是招人，分明是拿活人续阵的阴门！\n握紧手中的桃木剑与镇魂符。先去门口签到亭领牌进门，破邪阵、救生人、渡冤魂！', btn: '撑伞步入 3D 雨夜 ›' }
        ], enter3D);
      } else enter3D();
    };
    $('#fpsOpenMapFromPause').onclick = openNotebookModal;
    $('#fpsQuitToSite').onclick = () => closeGame(false);
  }

  function openKeypadModal() {
    paused = true; releasePointer();
    let code = '';
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel' style='max-width:420px'>
      <h3>🔐 1F 电梯 4 层维护密码锁</h3>
      <p style='font-size:13px;color:#a8b2c2'>请输入 4 位内部维护密码（线索就在 1F 前台桌上的【保安值班本】）。</p>
      <div class='keypad-display' id='fkpDisp'>____</div>
      <div class='keypad-grid' id='fkpGrid'>
        ${['1','2','3','4','5','6','7','8','9','清空','0','确认'].map(k => `<button data-k='${k}'>${k}</button>`).join('')}
      </div>
      <p id='fkpMsg' style='text-align:center;font-size:13px;min-height:20px;color:#ff9090;margin:10px 0 0'></p>
      <div style='display:flex;justify-content:space-between;margin-top:12px'>
        <button class='fps-btn' id='fkpHint'>看提示</button>
        <button class='fps-btn' id='fkpClose'>退回大堂</button>
      </div>
    </div></div>`;
    const disp = $('#fkpDisp'), msg = $('#fkpMsg');
    const sync = () => disp.textContent = code.padEnd(4, '_');
    const check = () => {
      if (code === '1125') {
        state.elevUnlocked = true;
        closeSubModal();
        // 触发 Boss 1：1F 守门阴差老周破影而出！
        const b1 = ghosts.find(g => g.id === 'g_boss1');
        if (b1 && !state.boss1Defeated) {
          b1.active = true; b1.grp.visible = true;
          showBossIntro('boss_guard.png', '守门阴差 · 断颈保安老周', 'Boss 1 · 一楼大堂阻道亡魂');
          blackoutUntil = performance.now() + 650;
          say('👻 密码通过的刹那大堂灯灭！提着惨绿纸灯笼的【Boss 1 · 守门阴差保安老周】蹒跚扑出：“四层在吃人，不准上去！！”', 'ghost', 6400);
        }
        updateObjectiveUI();
      } else {
        if (window.SFX) SFX.knock(2, .15, .6);
        msg.textContent = '密码错误！请翻看 1F 前台【保安值班本】';
        code = ''; sync();
      }
    };
    $('#fkpGrid').querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === '清空') { code = ''; sync(); }
      else if (k === '确认') check();
      else if (code.length < 4) { code += k; sync(); if (code.length === 4) check(); }
    });
    $('#fkpHint').onclick = () => { msg.style.color = '#ffd86b'; msg.textContent = '提示：2025年【11月25日】封楼维护码 → 1125'; };
    $('#fkpClose').onclick = closeSubModal;
  }

  function openNotebookModal() {
    paused = true; releasePointer();
    const allClues = (window.STORY_DATA && window.STORY_DATA.clues) || {};
    const clueHtml = state.clues.map(id => {
      const c = allClues[id]; if (!c) return '';
      return `<div class='st-clue-item'><b>${esc(c.title)}</b><small>${esc(c.cat)}</small><p>${esc(c.desc)}</p></div>`;
    }).join('');
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel'>
      <h3>📜 道士手记 & 青禾大厦全景罗盘图（户外 → 1F → 4F）</h3>
      <p style='font-size:12px;color:#aeb8c8;margin:0 0 8px'>蓝点=你的位置 · 红星=未拔镇魂钉 · 紫点=活体Boss · 琥珀点=记忆残影 · 绿点=陈一诺</p>
      <canvas class='fps-minimap' id='fpsMiniMap' width='300' height='384'></canvas>
      <div class='st-clue-grid'>${clueHtml}</div>
      <div style='margin-top:16px;text-align:right'><button class='btn tao' id='closeNb' style='padding:8px 20px'>合上手记继续探索</button></div>
    </div></div>`;
    const cv = $('#fpsMiniMap'), c = cv.getContext('2d'), sz = 12;
    c.fillStyle = '#070a0f'; c.fillRect(0, 0, cv.width, cv.height);
    for (let z = 0; z < world.rows; z++) {
      for (let x = 0; x < world.cols; x++) {
        const ch = world.grid[z][x];
        if (ch === '#' || ch === 'V' || ch === 'O') c.fillStyle = '#2e3644';
        else if (ch === 'G' || ch === 'S' || ch === 'B') c.fillStyle = '#a82230';
        else if (ch === 'C' || ch === 'K' || ch === 'T') c.fillStyle = '#1e3c4c';
        else if (ch === '4') c.fillStyle = '#88181f';
        else c.fillStyle = z >= 24 ? '#0a121b' : '#111620';
        c.fillRect(x * sz, z * sz, sz - 1, sz - 1);
      }
    }
    world.interactables.forEach(it => {
      if (it.done) return;
      c.fillStyle = it.kind === 'nail' ? '#ff3030' : (it.kind === 'memory' ? '#ffbe4d' : (it.kind === 'body' ? '#4df5b8' : '#e5d283'));
      c.beginPath(); c.arc((it.x / world.CELL + .5) * sz, (it.z / world.CELL + .5) * sz, it.kind === 'nail' ? 4 : 3, 0, Math.PI * 2); c.fill();
    });
    ghosts.forEach(g => {
      if (!g.active || g.dead) return;
      c.fillStyle = g.kind === 'rescue' ? '#48f0c8' : '#e03bff';
      c.beginPath(); c.arc((g.grp.position.x / world.CELL + .5) * sz, (g.grp.position.z / world.CELL + .5) * sz, 4.2, 0, Math.PI * 2); c.fill();
    });
    const px = (player.x / world.CELL + .5) * sz, pz = (player.z / world.CELL + .5) * sz;
    c.fillStyle = '#4ad8ff'; c.beginPath(); c.arc(px, pz, 4.5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#9eeeff'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, pz); c.lineTo(px - Math.sin(player.yaw) * 13, pz - Math.cos(player.yaw) * 13); c.stroke();
    $('#closeNb').onclick = closeSubModal;
  }

  const BOSS_REDEEM = [
    {
      title: '第一渡 · 斩碎 0404 阴亲卖身契',
      cry: '3D 人形李慧敏低垂着头，声音哽咽：“道长……那三根钉子、红喜字、纸扎新娘把我困在 0404 整整一年……我真的不用再找替班，就能下班了吗？”',
      opts: [
        '🗡️「三枚镇魂钉、纸扎傀儡与血契邪师分魂已全被贫道斩灭！今夜起，你不欠青禾安全半分，准你下班！」',
        '📜「黑心老板的卖身契在茅山太上律令前连草纸都不如！慧敏居士，今夜正式准你永久下班！」'
      ]
    },
    {
      title: '第二渡 · 铁证如山，恶人伏法',
      cry: '她抬起泪眼：“可赵明坤还在外面……我怕我走了，他又骗别的刚毕业孩子来顶夜班……”',
      opts: [
        '💾「《善后保密协议》、SIEM 锁魂脚本和 4 层监控铁证我都已封入加密 U 盘！天亮移交警方，定叫赵明坤与邪师把牢底坐穿！」'
      ]
    },
    {
      title: '第三渡 · 未寄出的晚安与羽绒服',
      cry: '天际透出微白晨光，她轻声呢喃：“我最后只放不下女儿心心……电脑里那句没按发送的晚安，还有给她买的新羽绒服……”',
      opts: [
        '☀️「北侧暗间里的陈一诺已经平安苏醒！她会替你把羽绒服和晚安亲手送到心心手里，告诉女儿：她的妈妈是护住后来者的英雄。」'
      ]
    }
  ];

  function openBossRedeemDialogue(g) {
    paused = true; releasePointer();
    const step = BOSS_REDEEM[state.bossRedeemStep];
    if (!step) return openFinalLotusTalisman(g);
    if (window.SFX) SFX.bell();
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel' style='border-color:#69f0ae'>
      <h3>🔔 ${step.title}（${state.bossRedeemStep + 1}/3）</h3>
      <div style='background:rgba(255,255,255,.06);border-left:3px solid #e5bc5b;padding:12px 14px;border-radius:6px;margin:12px 0 16px;font-size:15px;line-height:1.85;color:#fff2d4'>${step.cry}</div>
      <div class='st-choices'>${step.opts.map((o, i) => `<button class='st-choice mercy' data-bi='${i}'><span>${o}</span></button>`).join('')}</div>
    </div></div>`;
    $('#fpsModalHost').querySelectorAll('button').forEach(b => b.onclick = () => {
      state.bossRedeemStep++; state.merit += 30; state.mercy += 30;
      g.redeem = Math.min(100, g.redeem + 35);
      if (window.SFX) SFX.purify();
      if (state.bossRedeemStep >= BOSS_REDEEM.length) openFinalLotusTalisman(g);
      else openBossRedeemDialogue(g);
    });
  }

  function openFinalLotusTalisman(g) {
    paused = true; releasePointer();
    const pts = [[125,42],[82,112],[125,162],[168,112],[125,42],[65,195],[125,248],[185,195],[125,162],[125,305]];
    const hit = new Array(pts.length).fill(false);
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel' style='max-width:480px;text-align:center;border-color:#ffd86b'>
      <h3>🪷 终极画符 · 【往生金莲渡魂符】</h3>
      <p style='font-size:13px;color:#dfd4be;margin:0 0 10px'>亲手画下最后一道渡魂金符，为青禾大厦 4 层迎来破晓日出！</p>
      <div class='talisman-board'>
        <div class='talisman-paper'><canvas id='fTalCv' width='250' height='340'></canvas></div>
        <div class='tal-progress'><i id='fTalPr'></i></div>
        <div style='display:flex;gap:10px;justify-content:center'>
          <button class='btn tao' id='fTalGo' style='padding:8px 20px;display:none'>☀️ 敕令成符 · 迎破晓！</button>
          <button class='fps-btn' id='fTalAuto'>一笔敕令成符</button>
        </div>
      </div>
    </div></div>`;
    const cv = $('#fTalCv'), c = cv.getContext('2d');
    let down = false, lx = 0, ly = 0, done = false;
    c.strokeStyle = 'rgba(138,24,12,.35)'; c.lineWidth = 2; c.strokeRect(10, 10, 230, 320);
    c.setLineDash([6, 6]); c.strokeStyle = 'rgba(155,24,14,.45)'; c.lineWidth = 4;
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.setLineDash([]);
    const pos = e => { const r = cv.getBoundingClientRect(); const t = e.touches ? e.touches[0] : e; return [(t.clientX - r.left) * 250 / r.width, (t.clientY - r.top) * 340 / r.height]; };
    const drawTo = (x, y) => {
      c.strokeStyle = '#a3130c'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(lx, ly); c.lineTo(x, y); c.stroke();
      pts.forEach(([gx, gy], i) => { if (Math.hypot(x - gx, y - gy) < 28) hit[i] = true; });
      lx = x; ly = y;
      const pct = Math.round(hit.filter(Boolean).length / pts.length * 100);
      $('#fTalPr').style.width = pct + '%';
      if (pct >= 65) $('#fTalGo').style.display = 'inline-block';
      if (pct >= 92 && !done) finishLotus(g);
    };
    cv.onmousedown = e => { down = true; [lx, ly] = pos(e); drawTo(lx, ly); };
    cv.onmousemove = e => { if (down && !done) { const [x, y] = pos(e); drawTo(x, y); } };
    window.addEventListener('mouseup', () => down = false);
    $('#fTalGo').onclick = () => finishLotus(g);
    $('#fTalAuto').onclick = () => finishLotus(g);
    function finishLotus(boss) { if (done) return; done = true; closeSubModal(); triggerSunriseEnding(boss); }
  }

  function triggerSunriseEnding(boss) {
    state.purified = true; state.ending = 'true_redeem';
    boss.dead = true; boss.softened = true; boss.redeem = 100;
    ghostOrbs.forEach(o => scene.remove(o.mesh)); ghostOrbs = [];
    aoeZones.forEach(a => scene.remove(a.grp)); aoeZones = [];
    openDoor('boss_door');
    if (window.SFX) { SFX.stopAll(); SFX.purify(); SFX.bell(); }

    scene.background.setHex(0xf5d69b);
    scene.fog = new THREE.FogExp2(0xf5d69b, .02);
    ambientLight.color.setHex(0xffe7b8); ambientLight.intensity = 1.7;
    hemiLight.color.setHex(0xfff4d4); hemiLight.intensity = 1.15;
    world.lights.forEach(l => { l.light.color.setHex(0xfff0c8); l.light.intensity = 1.1; l.tube.material.color.setHex(0xfff5d6); });
    spawnBurstParticles(boss.grp.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffe484, 60);
    $('#fpsBossBar').classList.remove('show');
    $('#fpsBlood').classList.remove('pulse'); $('#fpsBlood').style.opacity = 0;

    say('☀️ 朝阳穿透落地窗！3D 人形李慧敏深深一揖，化作漫天金莲光尘升空：“谢谢道长……原来准点下班看日出，这么暖和。”', 'mercy', 7000);
    if (window.SFX) SFX.speak('谢谢道长，原来准点下班看日出，这么暖和。', { rate: .9, pitch: 1.12, volume: .85 });
    const t0 = performance.now();
    const startY = boss.grp.position.y;
    const fIv = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / 1500);
      boss.rig.torsoGrp.rotation.x = p * .35;
      boss.grp.position.y = startY + p * 1.5;
      if (p >= 1) {
        clearInterval(fIv); boss.grp.visible = false;
        playCutscene([
          { img: 'cg_li_peace.jpg', kicker: '终 幕 · 释 怀 告 别', text: '红衣与阴霾化作漫天尘光。站在晨曦窗前的李慧敏褪去满身伤痕，露出温柔含泪的微笑：\n“谢谢你，道长……替我告诉心心，妈妈终于准点下班了。”', sfx: 'purify' },
          { img: 'cg_sunrise_office.jpg', kicker: '破 晓 · 06:15 · 功 德 圆 满', text: '冬雨初歇，金色朝阳洒满空荡而安宁的四层办公区。无数金色莲瓣随晨风飘向晴空。\n楼下警笛与救护车相继赶到——陈一诺平安归家，恶人伏法，此间永无长夜。', btn: '查阅结案文书 ›' }
        ], () => showFinalReportModal(true));
      }
    }, 50);
    updateObjectiveUI();
    if (window.onDaoshiPurified) window.onDaoshiPurified({ merit: state.merit, daoName: state.daoName }, false);
  }

  function openBossZeroHpChoice(g) {
    paused = true; releasePointer();
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel'>
      <h3>☯️ 怨气尽散 · 道长请定夺</h3>
      <p style='font-size:14.5px;line-height:1.85;color:#e4dac7'>红衣李慧敏跪倒在 404 面试间中央：“道长好道法……你是要就此打散我，还是听我说完最后几句话？”</p>
      <div class='st-choices'>
        <button class='st-choice mercy' id='zRedeem'><span>🌟 收剑摇铃，以道感化她（迎来 3D 破晓真结局 · 推荐）</span></button>
        <button class='st-choice' id='zSlay' style='border-color:#d9534f'><span>⚡ 五雷彻底诛灭（铁血除魔支线结局）</span></button>
      </div>
    </div></div>`;
    $('#zRedeem').onclick = () => { g.softened = true; chainPillars.forEach(c => scene.remove(c.grp)); chainPillars = []; openBossRedeemDialogue(g); };
    $('#zSlay').onclick = () => { g.dead = true; g.grp.visible = false; if (window.SFX) SFX.thunder(); showFinalReportModal(false); };
  }

  function showFinalReportModal(isTrue) {
    paused = true; releasePointer();
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay' style='background:${isTrue ? 'radial-gradient(circle at 50% 20%,rgba(255,244,210,.92),rgba(226,188,120,.96))' : 'rgba(6,8,12,.9)'}'>
      <div class='fps-panel' style='${isTrue ? 'background:#fffdf6;color:#35210a;border:2px solid #c9922c' : ''}'>
        <h2 style='text-align:center;${isTrue ? 'color:#8f4d00' : ''}'>${isTrue ? '功 德 圆 满 · 破 晓 下 班' : '铁 血 除 魔 · 支 线 结 局'}</h2>
        <p style='text-align:center;font-size:13.5px;opacity:.85'>${isTrue ? '真结局：你从雨夜大门入职步步深入，先后超度守门阴差老周、破红衣纸扎新娘、诛血契邪师判官、救醒陈一诺，并最终感化李慧敏披着晨光准点下班！' : '你以雷法彻底打散了 0404 怨灵，救出了陈一诺。'}</p>
        <div style='background:${isTrue ? '#fcf5e2' : 'rgba(255,255,255,.06)'};border:1px dashed #c9922c;border-radius:10px;padding:13px 16px;font-size:13.5px;line-height:1.9;margin:14px 0'>
          <div><b>道长法号：</b>${esc(state.daoName)}　|　<b>探索耗时：</b>${fmtTime(state.elapsed)}</div>
          <div><b>击败/渡化 Boss：</b>老周(✓) · 纸扎新娘(✓) · 血契判官(✓) · 李慧敏(✓)</div>
          <div><b>收集证物：</b>${state.clues.length} / 14　|　<b>记忆残影：</b>${state.memoriesSeen} / 3　|　<b>功德：</b>${state.merit}</div>
        </div>
        <div style='display:flex;gap:12px;justify-content:center;flex-wrap:wrap'>
          <button class='btn tao' id='finBackSite' style='padding:10px 22px'>${isTrue ? '☀️ 返回已净化的「大厂直聘·阳气版」' : '返回招聘网页'}</button>
          <button class='btn mercy' id='finReplay' style='padding:10px 18px'>🔄 重头体验 3D 雨夜大门</button>
        </div>
      </div>
    </div>`;
    $('#finBackSite').onclick = () => closeGame(isTrue);
    $('#finReplay').onclick = () => { closeSubModal(); restartGame(); };
  }

  /* ---------- 主循环 ---------- */
  let lastT = 0;
  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - lastT) / 1000 || .016);
    lastT = now;
    if (!paused) {
      state.elapsed += dt;
      updatePlayer(dt, now);
      updateDoorsAndRain(dt);
      updateLightsAndHorror(dt, now);
      updateCombatObjects(dt, now);
      updateHumanoidGhostsAI(dt, now);
      updateParticles(dt);
      updateViewmodel(dt);
      updateHUD(now);
    }
    renderer.render(scene, camera);
  }

  function updatePlayer(dt, now) {
    if (keys['arrowleft']) player.yaw += 1.9 * dt;
    if (keys['arrowright']) player.yaw -= 1.9 * dt;
    if (keys['arrowup']) player.pitch = Math.min(1.0, player.pitch + 1.4 * dt);
    if (keys['arrowdown']) player.pitch = Math.max(-1.0, player.pitch - 1.4 * dt);

    let mx = 0, mz = 0;
    if (keys['w']) mz -= 1; if (keys['s']) mz += 1;
    if (keys['a']) mx -= 1; if (keys['d']) mx += 1;
    const moving = mx !== 0 || mz !== 0;
    const sprinting = moving && keys['shift'] && player.stamina > 5;
    if (sprinting) player.stamina = Math.max(0, player.stamina - 22 * dt);
    else player.stamina = Math.min(100, player.stamina + 18 * dt);
    player.mp = Math.min(100, player.mp + 6.5 * dt);

    if (dashTime > 0 && dashVec) {
      dashTime -= dt;
      const vx = dashVec.x * 15 * dt, vz = dashVec.z * 15 * dt;
      if (!collidesAt(player.x + vx, player.z)) player.x += vx;
      if (!collidesAt(player.x, player.z + vz)) player.z += vz;
    } else if (moving) {
      const len = Math.hypot(mx, mz); mx /= len; mz /= len;
      const spd = sprinting ? 6.4 : 3.9;
      const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
      const vx = (mx * cos + mz * sin) * spd * dt, vz = (-mx * sin + mz * cos) * spd * dt;
      if (!collidesAt(player.x + vx, player.z)) player.x += vx;
      if (!collidesAt(player.x, player.z + vz)) player.z += vz;
      stepAcc += dt * (sprinting ? 10.5 : 7.0);
      if (stepAcc > Math.PI) { stepAcc -= Math.PI; if (window.SFX) SFX.footstep(sprinting); }
      player.y = 1.65 + Math.sin(stepAcc * 2) * (sprinting ? .085 : .048);
    } else {
      player.y += (1.65 - player.y) * 8 * dt;
    }

    shakeAmp = Math.max(0, shakeAmp - dt * .55);
    camera.position.set(player.x + (Math.random() - .5) * shakeAmp, player.y + (Math.random() - .5) * shakeAmp, player.z);
    camera.rotation.order = 'YXZ'; camera.rotation.y = player.yaw; camera.rotation.x = player.pitch;

    // 步入 404 玻璃面试间触发 Final Boss 4！
    if (state.doorBossOpen && !state.bossStarted && player.x > 17.8 * world.CELL && player.z < 9.8 * world.CELL) {
      state.bossStarted = true;
      closeDoor('boss_door');
      if (window.SFX) { SFX.scareSting(); SFX.droneOn(1.1); }
      scene.fog.color.setHex(0x190307); scene.background.setHex(0x190307);
      const boss = ghosts.find(g => g.id === 'g_boss4');
      if (boss) { boss.active = true; boss.grp.visible = true; boss.redeem = Math.min(35, state.memoriesSeen * 10); activeBoss = boss; }
      showBossIntro('boss_li.png', '0404 怨灵 · 红衣总监李慧敏', '终极 Boss · 破煞感化决战');
      $('#fpsBossBar').classList.add('show');
      say('🚪 “砰——！”404 玻璃面试间轰然反锁！红衣人形李慧敏缓缓转过歪斜的头：“道士，你也来陪我值夜班吗？！”', 'ghost', 6400);
      updateObjectiveUI();
    }
  }

  function updateDoorsAndRain(dt) {
    Object.values(world.doors).forEach(d => {
      const tx = d.isOpen && !d.vertical ? d.closedX + world.CELL * .95 : d.closedX;
      const tz = d.isOpen && d.vertical ? d.closedZ + world.CELL * .95 : d.closedZ;
      d.mesh.position.x += (tx - d.mesh.position.x) * 6 * dt;
      d.mesh.position.z += (tz - d.mesh.position.z) * 6 * dt;
    });
    if (rainGroup && rainGroup.visible) {
      rainGroup.children.forEach(d => { d.position.y -= 14 * dt; if (d.position.y < .1) d.position.y = 7.5; });
    }
    // 摇曳的中式招魂白幡与空气中缓慢飘浮的微尘
    if (world.banners) {
      world.banners.forEach(b => { b.phase += dt * 1.9; b.mesh.rotation.z = Math.sin(b.phase) * .09; b.mesh.rotation.x = Math.cos(b.phase * .7) * .06; });
    }
    if (world.dustParticles) {
      world.dustParticles.rotation.y += dt * .008;
    }
    world.interactables.forEach(it => {
      if (it.done) return;
      if (it.floatMesh) it.floatMesh.rotation.y += 2.2 * dt;
      if (it.kind === 'nail' || it.kind === 'memory') it.mesh.rotation.y += 1.6 * dt;
    });
    chainPillars.forEach(cp => { cp.ring.rotation.z += 2.6 * dt; });
  }

  function updateLightsAndHorror(dt, now) {
    if (state.purified) return;
    let nearestDist = 99, nearestGhost = null;
    ghosts.forEach(g => {
      if (!g.active || g.dead || g.softened) return;
      const d = Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z);
      if (d < nearestDist) { nearestDist = d; nearestGhost = g; }
    });
    const isBlackout = now < blackoutUntil;
    if (isBlackout) flashlight.intensity = Math.random() < .16 ? .8 : 0;
    else if (nearestDist < 10) {
      const fl = Math.random() < (.12 + (10 - nearestDist) * .045);
      flashlight.intensity = fl ? .25 : 3.4;
      if (fl && Math.random() < .12 && window.SFX) SFX.flickerBuzz();
    } else flashlight.intensity = 3.4;

    world.lights.forEach(l => {
      l.phase += dt * 7;
      if (isBlackout) { l.light.intensity = 0; l.tube.material.color.setHex(0x111111); return; }
      const fl = Math.random() < l.flicker * .08 ? .05 : l.base + Math.sin(l.phase) * .06;
      l.light.intensity = fl; l.tube.material.color.setHex(fl < .12 ? 0x1a1a1a : l.color);
    });

    scareCooldown -= dt;
    if (state.on4F && !state.bossStarted && scareCooldown <= 0 && nearestDist > 9) {
      scareCooldown = 22 + Math.random() * 16;
      if (window.SFX) { SFX.ghostGroan(Math.random() < .5 ? -.9 : .9, .26); SFX.flickerBuzz(); }
      blackoutUntil = now + 260;
      say(Math.random() < .5 ? '（冥婚红灯笼无风自摆，暗处传来唢呐残音与女子轻泣……）' : '（耳边冰冷一吹：“道长……别回头看你的影子……”）', 'ghost', 3800);
    }

    const blood = $('#fpsBlood');
    if (nearestDist < 11) {
      blood.classList.add('pulse');
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) { heartbeatTimer = Math.max(.32, nearestDist * .085); if (window.SFX) SFX.knock(1, .14, Math.min(.78, .28 + (11 - nearestDist) * .05)); }
    } else {
      blood.classList.remove('pulse'); blood.style.opacity = Math.max(0, (100 - player.yang) / 140);
    }

    // 罗盘动态指引当前目标或最近怪物！
    let compT = nearestGhost ? { x: nearestGhost.grp.position.x, z: nearestGhost.grp.position.z, danger: true, label: nearestDist < 6 ? '⚠️ 就在身旁!!' : `阴煞 ${Math.round(nearestDist)}m` } : null;
    if (!compT) {
      const targetId = !state.checkedIn ? 'p_checkin' : (!state.on4F ? 'p_elevator_1f' : null);
      let it = targetId ? world.interactables.find(x => x.id === targetId && !x.done) : world.interactables.find(x => !x.done && (x.kind === 'nail' || x.kind === 'body'));
      if (it) compT = { x: it.x, z: it.z, danger: false, label: !state.checkedIn ? '指向：签到亭' : (!state.on4F ? '指向：1F电梯' : '指向：镇魂钉') };
    }
    const comp = $('#fpsCompass'), needle = $('#fpsNeedle'), ctxt = $('#fpsCompTxt');
    if (compT) {
      const wa = Math.atan2(compT.x - player.x, -(compT.z - player.z));
      needle.style.transform = `rotate(${(wa + player.yaw) * 180 / Math.PI + (compT.danger && nearestDist < 8 ? (Math.random() - .5) * 32 : 0)}deg)`;
      comp.classList.toggle('danger', compT.danger && nearestDist < 10);
      ctxt.textContent = compT.label;
    } else { comp.classList.remove('danger'); ctxt.textContent = '前往404面试间'; }
  }

  function updateCombatObjects(dt, now) {
    // 1. 三段金色月牙剑气波（穿透命中多目标！）
    for (let i = swordWaves.length - 1; i >= 0; i--) {
      const w = swordWaves[i]; w.life -= dt; w.mesh.position.addScaledVector(w.vel, dt);
      let rem = w.life <= 0 || collidesAt(w.mesh.position.x, w.mesh.position.z, .15);
      for (let k = chainPillars.length - 1; k >= 0; k--) {
        if (!w.hitIds.has('p' + k) && chainPillars[k].grp.position.distanceTo(w.mesh.position) < 1.35) {
          w.hitIds.add('p' + k); damageChainPillar(k, 42);
        }
      }
      ghosts.forEach(g => {
        if (!g.active || g.dead || w.hitIds.has(g.id)) return;
        if (Math.hypot(g.grp.position.x - w.mesh.position.x, g.grp.position.z - w.mesh.position.z) < 1.35) {
          w.hitIds.add(g.id); damageGhost(g, 34, 'sword');
        }
      });
      if (rem) { scene.remove(w.mesh); swordWaves.splice(i, 1); }
    }

    // 2. 追踪镇魂黄符飞弹
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i]; p.life -= dt;
      // 微弱自动追踪前方最近怪物
      let aim = null, bd = 12;
      ghosts.forEach(g => {
        if (!g.active || g.dead) return;
        const d = Math.hypot(g.grp.position.x - p.grp.position.x, g.grp.position.z - p.grp.position.z);
        if (d < bd) { bd = d; aim = g; }
      });
      if (aim) {
        const want = new THREE.Vector3(aim.grp.position.x - p.grp.position.x, 1.35 - p.grp.position.y, aim.grp.position.z - p.grp.position.z).normalize().multiplyScalar(18);
        p.vel.lerp(want, 4.5 * dt);
      }
      p.grp.position.addScaledVector(p.vel, dt); p.grp.rotation.z += 14 * dt;
      let rem = p.life <= 0 || collidesAt(p.grp.position.x, p.grp.position.z, .15);
      for (let k = chainPillars.length - 1; k >= 0 && !rem; k--) {
        if (chainPillars[k].grp.position.distanceTo(p.grp.position) < 1.25) { damageChainPillar(k, 40); rem = true; }
      }
      for (let k = 0; k < ghosts.length && !rem; k++) {
        const g = ghosts[k]; if (!g.active || g.dead) continue;
        if (Math.hypot(g.grp.position.x - p.grp.position.x, g.grp.position.z - p.grp.position.z) < 1.15) { damageGhost(g, 28, 'tal'); rem = true; }
      }
      if (rem) { spawnBurstParticles(p.grp.position, 0xffd24d, 10); scene.remove(p.grp); projectiles.splice(i, 1); }
    }

    // 3. 敌方血色怨念火球
    const pPos = new THREE.Vector3(player.x, 1.35, player.z);
    for (let i = ghostOrbs.length - 1; i >= 0; i--) {
      const o = ghostOrbs[i]; o.life -= dt; o.mesh.position.addScaledVector(o.vel, dt);
      let rem = o.life <= 0 || collidesAt(o.mesh.position.x, o.mesh.position.z, .12);
      if (!rem && o.mesh.position.distanceTo(pPos) < .95) { rem = true; hurtPlayer(o.dmg || 13, '怨念火球', false, o.owner); }
      if (rem) { scene.remove(o.mesh); ghostOrbs.splice(i, 1); }
    }

    // 4. 地面血色八卦延迟爆阵（必须走位/按 V 闪避跑出红圈！）
    for (let i = aoeZones.length - 1; i >= 0; i--) {
      const z = aoeZones[i]; z.timer -= dt;
      z.fill.material.opacity = .22 + (1 - Math.max(0, z.timer / z.maxDelay)) * .55;
      if (z.timer <= 0) {
        if (window.SFX) SFX.thunder();
        spawnBurstParticles(new THREE.Vector3(z.x, .4, z.z), 0xff2828, 22);
        if (Math.hypot(player.x - z.x, player.z - z.z) < z.radius) hurtPlayer(z.dmg, '血色八卦爆阵', false);
        scene.remove(z.grp); aoeZones.splice(i, 1);
      }
    }
  }

  function hurtPlayer(dmg, src, jumpscare = false, attacker = null) {
    const now = performance.now();
    if (now < player.invulnUntil) { popCombat('💨 闪避成功！', 'mercy'); return false; }
    if (now < player.parryUntil) {
      // 完美弹反！！
      if (window.SFX) { SFX.shield(); SFX.thunder(); }
      flashScreen('#ffe27a', .45, 220);
      player.mp = Math.min(100, player.mp + 35);
      popCombat('⚡ 完美弹反！反震 -36！', 'mercy');
      if (attacker && attacker.active && !attacker.dead) { attacker.stunUntil = now + 2800; damageGhost(attacker, 36, 'sword'); }
      return true;
    }
    if (now < player.shieldUntil) {
      if (window.SFX) SFX.shield();
      player.mp = Math.min(100, player.mp + 15);
      popCombat('☯️ 八卦罩格挡！', 'mercy');
      return true;
    }
    player.yang = Math.max(0, player.yang - dmg);
    shakeAmp = Math.max(shakeAmp, .18);
    if (jumpscare) triggerJumpscare(740);
    else { if (window.SFX) SFX.staticBurst(.3, .35); flashScreen('#8c0008', .5, 220); }
    if (player.yang <= 0) {
      paused = true; releasePointer();
      $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel' style='text-align:center'>
        <h3 style='color:#ff6b6b'>💀 护体阳气耗尽</h3>
        <p style='font-size:14px;color:#d6cbb8;line-height:1.8'>阴煞太盛，道长暂退半步重整罡气！（不会丢失任何进度，善用 <b>V 缩地闪避</b> 躲红圈、<b>C 完美弹反</b> 震飞扑杀！）</p>
        <button class='btn tao' id='fpsRespawn' style='padding:10px 24px'>☯️ 重聚阳气，就地再战！</button>
      </div></div>`;
      $('#fpsRespawn').onclick = () => {
        player.yang = 100; player.mp = 100;
        ghosts.forEach(g => { if (g.active && !g.dead && Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z) < 5) { g.grp.position.set(g.homeX, 0, g.homeZ); g.lungeState = 0; } });
        ghostOrbs.forEach(o => scene.remove(o.mesh)); ghostOrbs = [];
        aoeZones.forEach(a => scene.remove(a.grp)); aoeZones = [];
        closeSubModal();
      };
    }
    return false;
  }

  /* ---------- 3D 关节人形怪物 AI 与骨骼动画 ---------- */
  function updateHumanoidGhostsAI(dt, now) {
    ghosts.forEach(g => {
      if (!g.active || g.dead) return;
      const dx = player.x - g.grp.position.x, dz = player.z - g.grp.position.z;
      const dist = Math.hypot(dx, dz) || .001;
      const pan = Math.max(-1, Math.min(1, (dx / dist) * Math.cos(player.yaw) - (dz / dist) * Math.sin(player.yaw)));

      // 始终让写实 3D 人物面朝玩家，并驱动脚下雾环与缠身阴气丝带！
      g.grp.rotation.y = Math.atan2(dx, dz);
      g.rig.mistRing.rotation.z += dt * 1.4;
      g.rig.wisp1.rotation.z += dt * 2.2; g.rig.wisp2.rotation.z -= dt * 1.8;

      if (g.softened) {
        g.rig.torsoGrp.rotation.x = .16; g.rig.torsoGrp.rotation.z = 0;
        g.rig.torsoGrp.position.y = Math.sin(now * .004) * .05;
        return;
      }
      if (now < g.stunUntil) {
        g.rig.torsoGrp.rotation.z = Math.sin(now * .06) * .15;
        g.rig.bodyMat.emissive.setHex(0xffe07d); g.rig.bodyMat.emissiveIntensity = .5;
        return;
      }
      g.rig.torsoGrp.rotation.z = 0;
      g.rig.bodyMat.emissive.setHex(g.rig.spec.glow); g.rig.bodyMat.emissiveIntensity = g.lungeState === 1 ? .32 : .035;

      // 恐怖立体声脚步与低语
      g.stepTimer -= dt;
      if (g.stepTimer <= 0 && dist < 16) { g.stepTimer = g.lungeState === 2 ? .22 : .54; if (window.SFX) SFX.ghostStep(pan, Math.min(.38, .08 + (16 - dist) * .02)); }
      g.groanTimer -= dt;
      if (g.groanTimer <= 0 && dist < 15) { g.groanTimer = 5.2 + Math.random() * 4; if (window.SFX) SFX.ghostGroan(pan, .28); }

      const aggro = (g.kind === 'boss1' || g.kind === 'boss2' || g.kind === 'boss3' || g.kind === 'boss4' || g.kind === 'minion') ? 45 : 13;
      if (dist > aggro) return;

      // 写实幽灵 3D 肢体飘移/蹒跚/僵直/歪身扑杀动态！
      g.walkPhase += dt * (g.lungeState === 2 ? 14 : 5.8);
      if (g.rigType === 'paper' || g.rigType === 'minion') {
        g.rig.torsoGrp.position.y = Math.abs(Math.sin(g.walkPhase)) * .16; // 纸人僵尸僵硬跳跃！
        g.rig.torsoGrp.rotation.z = Math.sin(g.walkPhase * .5) * .1;
      } else if (g.lungeState === 1 || g.lungeState === 2) {
        g.rig.torsoGrp.rotation.x = .26; // 向前俯冲扑脸！
        g.rig.torsoGrp.rotation.z = Math.sin(now * .04) * .18;
      } else {
        g.rig.torsoGrp.rotation.x = 0;
        g.rig.torsoGrp.position.y = Math.sin(g.walkPhase) * .08;
        g.rig.torsoGrp.rotation.z = Math.sin(g.walkPhase * .5) * .06;
      }

      // Boss 2 专属：召唤纸人小鬼
      if (g.kind === 'boss2') {
        g.summonCd -= dt;
        if (g.summonCd <= 0 && dist < 16) { g.summonCd = 11; spawnPaperMinions(g); }
      }

      // Boss 2 / Boss 3 / Boss 4 专属：地面血色八卦延迟爆阵 AOE！
      if (g.kind === 'boss2' || g.kind === 'boss3' || g.kind === 'boss4') {
        g.aoeCd -= dt;
        if (g.aoeCd <= 0 && dist < 14) {
          g.aoeCd = g.kind === 'boss3' ? 4.8 : 6.5;
          spawnAoeCircle(player.x, player.z, 2.5, 1.35, 22);
          say('⚠️ 脚下浮现【血色八卦爆阵】！快用 WASD 或按【V 缩地闪避】逃出红圈！', 'ghost', 2200);
        }
      }

      // Final Boss 4 专属：熄灯盲区闪现！
      if (g.kind === 'boss4' && g.lungeState === 0 && dist > 3.5 && Math.random() < dt * .085) {
        const back = getForwardVec().multiplyScalar(-4.2);
        const bx = player.x + back.x, bz = player.z + back.z;
        if (bx > 18.2 * world.CELL && bx < 23.2 * world.CELL && bz > 1.2 * world.CELL && bz < 9.2 * world.CELL && !collidesAt(bx, bz, .45)) {
          blackoutUntil = now + 420; g.grp.position.set(bx, 0, bz);
          if (window.SFX) SFX.ghostGroan(Math.random() < .5 ? -.85 : .85, .44);
          say('👻 灯光骤灭！耳后响起笑声：“你在看哪里呀道长？回头！”', 'ghost', 2600);
        }
      }

      // 蓄力突脸扑杀
      g.atkCd = Math.max(0, g.atkCd - dt);
      if ((g.kind === 'boss1' || g.kind === 'boss2' || g.kind === 'boss4') && g.lungeState === 0 && dist < 11 && dist > 3.2 && g.atkCd <= 0) {
        g.lungeState = 1; g.lungeTimer = 1.05; g.atkCd = 5.4;
        if (window.SFX) SFX.scareSting();
        say(`⚠️ ${g.name} 歪头尖啸蓄力突袭！快按【C 八卦弹反】或【V 闪避】！`, 'ghost', 2200);
        return;
      }
      if (g.lungeState === 1) {
        g.lungeTimer -= dt;
        if (g.lungeTimer <= 0) { g.lungeState = 2; g.lungeTimer = .82; g.lungeDir.set(dx / dist, 0, dz / dist); }
        return;
      }
      if (g.lungeState === 2) {
        g.lungeTimer -= dt;
        const nx = g.grp.position.x + g.lungeDir.x * 11.2 * dt, nz = g.grp.position.z + g.lungeDir.z * 11.2 * dt;
        if (!collidesAt(nx, nz, .36)) { g.grp.position.x = nx; g.grp.position.z = nz; } else g.lungeState = 0;
        if (Math.hypot(player.x - g.grp.position.x, player.z - g.grp.position.z) < 1.8) {
          g.lungeState = 0;
          const blocked = hurtPlayer(24, g.name + '扑杀', true, g);
          if (!blocked) { g.grp.position.x -= g.lungeDir.x * 3.4; g.grp.position.z -= g.lungeDir.z * 3.4; }
        }
        if (g.lungeTimer <= 0) g.lungeState = 0;
        return;
      }

      // 常规 3D 走位追击
      const strafe = Math.sin(now * .0022 + g.homeX) * .55;
      const mx = (dx / dist + (-dz / dist) * strafe) * g.speed * dt;
      const mz = (dz / dist + (dx / dist) * strafe) * g.speed * dt;
      if (dist > 1.85) {
        if (!collidesAt(g.grp.position.x + mx, g.grp.position.z, .38)) g.grp.position.x += mx;
        if (!collidesAt(g.grp.position.x, g.grp.position.z + mz, .38)) g.grp.position.z += mz;
      } else if (g.atkCd <= 0) {
        g.atkCd = 1.9;
        hurtPlayer(g.kind === 'rescue' ? 10 : (g.kind === 'minion' ? 12 : 18), g.name, g.kind !== 'rescue' && g.kind !== 'minion', g);
      }

      // 远程鬼火/煞球弹幕
      g.orbCd -= dt;
      if (g.orbCd <= 0 && dist < 15 && dist > 3.2 && g.kind !== 'minion') {
        g.orbCd = g.kind === 'boss3' || g.kind === 'boss4' ? 2.5 : 3.4;
        const shots = g.kind === 'boss3' ? [-.22, 0, .22] : [0];
        shots.forEach(ang => {
          const col = g.kind === 'boss1' ? 0x4eff96 : (g.kind === 'rescue' ? 0x38e5c5 : (g.kind === 'boss3' ? 0xc03dff : 0xff2230));
          const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 10), new THREE.MeshBasicMaterial({ color: col }));
          m.add(new THREE.PointLight(col, 1.5, 5));
          m.position.set(g.grp.position.x, 1.45, g.grp.position.z); scene.add(m);
          const dir = new THREE.Vector3(player.x - g.grp.position.x, -.05, player.z - g.grp.position.z).normalize();
          dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
          ghostOrbs.push({ mesh: m, vel: dir.multiplyScalar(g.kind === 'boss4' ? 8.2 : 6.6), life: 3.1, dmg: g.kind === 'rescue' ? 9 : 13, owner: g });
        });
      }
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt; p.mesh.position.addScaledVector(p.vel, dt); p.vel.y -= 4.2 * dt;
      p.mesh.scale.setScalar(Math.max(.01, p.life));
      if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
    }
  }

  function updateViewmodel(dt) {
    if (vm) {
      if (vm.bagua && vm.bagua.visible) vm.bagua.rotation.z += 5.5 * dt;
      if (vm.volCone) vm.volCone.visible = !state.purified && flashlight.intensity > .5;
    }
    const rHand = $('#fpSwordImg'), lHand = $('#fpBellImg');
    if (!rHand || !lHand) return;
    const bobX = Math.cos(stepAcc) * 8, bobY = Math.abs(Math.sin(stepAcc)) * 12;

    if (swordAnim > 0) {
      swordAnim = Math.max(0, swordAnim - dt * 4.8);
      const a = Math.sin(swordAnim * Math.PI);
      rHand.classList.toggle('charge', comboStep === 3);
      if (comboStep === 2) {
        rHand.style.transform = `translate(${-a * 165 + bobX}px, ${-a * 75 + bobY}px) rotate(${a * 34}deg) scale(${1 + a * .12})`;
      } else if (comboStep === 3) {
        rHand.style.transform = `translate(${-a * 210 + bobX}px, ${-a * 95 + bobY}px) rotate(${-a * 54}deg) scale(${1 + a * .2})`;
      } else {
        rHand.style.transform = `translate(${-a * 175 + bobX}px, ${-a * 42 + bobY}px) rotate(${-a * 42}deg) scale(${1 + a * .1})`;
      }
    } else {
      rHand.classList.remove('charge');
      rHand.style.transform = `translate(${bobX}px, ${bobY}px) rotate(${bobX * .22}deg)`;
    }

    if (bellAnim > 0) {
      bellAnim = Math.max(0, bellAnim - dt * 2.4);
      const a = Math.sin(bellAnim * Math.PI);
      lHand.classList.add('glow');
      lHand.style.transform = `translate(${a * 72 - bobX}px, ${-a * 88 + bobY}px) rotate(${Math.sin(bellAnim * Math.PI * 8) * 16}deg) scale(${1 + a * .12})`;
    } else if (leftAnim > 0) {
      leftAnim = Math.max(0, leftAnim - dt * 4.2);
      const a = Math.sin(leftAnim * Math.PI);
      lHand.classList.add('glow');
      lHand.style.transform = `translate(${a * 135 - bobX}px, ${-a * 65 + bobY}px) rotate(${a * 26}deg)`;
    } else {
      lHand.classList.remove('glow');
      lHand.style.transform = `translate(${-bobX}px, ${bobY}px) rotate(${-bobX * .2}deg)`;
    }
  }

  function updateHUD(now) {
    $('#fpsYg').style.width = player.yang + '%';
    $('#fpsMp').style.width = player.mp + '%';
    $('#fpsSt').style.width = player.stamina + '%';
    [['fsk1', 'sword', 0], ['fsk2', 'tal', 20], ['fsk3', 'thunder', 32], ['fsk4', 'bell', 15], ['fsk5', 'shield', 15], ['fsk6', 'dash', 0]].forEach(([id, k, cost]) => {
      const el = $('#' + id); if (el) el.classList.toggle('cd', now < player.cd[k] || player.mp < cost);
    });
    const near = findNearestInteract();
    const box = $('#fpsInteract'), cr = $('#fpsCross');
    if (near) { $('#fpsInteractTxt').textContent = near.label; box.classList.add('show'); cr.classList.add('interact'); }
    else { box.classList.remove('show'); cr.classList.remove('interact'); }

    const shown = activeBoss && !activeBoss.dead ? activeBoss : ghosts.find(g => g.active && !g.dead && g.kind !== 'minion' && Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z) < 22);
    const bar = $('#fpsBossBar');
    if (shown) {
      bar.classList.add('show');
      $('#fpsBossName').textContent = '👻 ' + shown.name;
      $('#fpsBossTag').textContent = shown.softened ? '✨ 怨气已破！快按 F 感化！' : (shown.kind === 'rescue' ? `生魂唤醒 ${Math.round(shown.redeem)}%` : (shown.kind === 'boss4' && chainPillars.length ? `护盾中（剩 ${chainPillars.length} 根执念柱）` : `HP ${Math.round(shown.hp)}/${shown.maxHp}`));
      $('#fpsBossHp').style.width = (shown.hp / shown.maxHp * 100) + '%';
      $('#fpsBossRd').style.width = shown.redeem + '%';
    } else bar.classList.remove('show');
  }

  function restartGame() {
    cleanupEngine(); state = freshState(); initThree(); updateObjectiveUI();
    running = true; paused = false; lastT = performance.now(); tick(lastT);
  }
  function cleanupEngine() {
    running = false; cancelAnimationFrame(rafId); releasePointer();
    if (onKeyDownRef) document.removeEventListener('keydown', onKeyDownRef);
    if (onKeyUpRef) document.removeEventListener('keyup', onKeyUpRef);
    if (onMouseMoveRef) document.removeEventListener('mousemove', onMouseMoveRef);
    if (onResizeRef) window.removeEventListener('resize', onResizeRef);
    if (renderer) { renderer.dispose(); renderer = null; }
  }
  function openGame() {
    ensureRoot(); root.classList.add('open'); document.body.style.overflow = 'hidden';
    if (!renderer) {
      state = freshState(); initThree(); updateObjectiveUI();
      running = true; lastT = performance.now(); tick(lastT); showPauseMenu(true);
    } else showPauseMenu(false);
  }
  function closeGame(purifiedJump = false) {
    paused = true; releasePointer();
    if (window.SFX) SFX.stopAll();
    if (root) root.classList.remove('open'); document.body.style.overflow = '';
    if (purifiedJump && window.onDaoshiPurified) window.onDaoshiPurified({ merit: state.merit, daoName: state.daoName }, true);
  }

  return {
    open: openGame, close: closeGame,
    getDebug: () => ({ state, player, ghosts, chainPillars, aoeZones, doors: world && world.doors }),
    actions: { castSword, castTalisman, castThunder, castBell, castShield, castDash, tryInteract, openDoor, rideElevatorTo4F }
  };
})();
