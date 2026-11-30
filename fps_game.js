/* 《青禾夜谈 · 0404 渡魂录》第一人称 3D 恐怖探索、实时走位斗法与道士感化引擎 */
window.FPS_HORROR = (() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s || '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const fmtTime = sec => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;

  let root = null, running = false, paused = true, rafId = 0;
  let renderer, scene, camera, world, vm, flashlight, flashTarget, ambientLight, hemiLight;
  let player = null, keys = {}, dragLook = false, lastMouse = { x: 0, y: 0 };
  let projectiles = [], ghostOrbs = [], particles = [], chainPillars = [];
  let ghosts = [], activeBoss = null;
  let state = null;
  let subTimer = null, blackoutUntil = 0, shakeAmp = 0, swordAnim = 0, bellAnim = 0, leftAnim = 0;
  let stepAcc = 0, scareCooldown = 0, heartbeatTimer = 0;
  let onKeyDownRef = null, onKeyUpRef = null, onMouseMoveRef = null, onMouseDownRef = null, onResizeRef = null, onPtrLockRef = null;

  function freshState() {
    return {
      daoName: '清风道长',
      elapsed: 0,
      stage: 0, // 0:进门查1125 1:破门寻3钉与救陈一诺 2:进入404面试间终局 3:感化完成
      nailsPulled: 0,
      memoriesSeen: 0,
      chenSoulFreed: false,
      chenBodySaved: false,
      doorMainOpen: false,
      doorChamberOpen: false,
      doorBossOpen: false,
      bossStarted: false,
      bossPhase2: false,
      bossRedeemStep: 0,
      purified: false,
      merit: 0,
      mercy: 0,
      clues: ['c_missing', 'c_wechat', 'c_badge'],
      hallwayPeekDone: false,
      behindScareDone: false,
      ending: ''
    };
  }

  function ensureRoot() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'fpsRoot';
    root.innerHTML = `
      <div id='fpsCanvasWrap'></div>
      <div class='fps-vhs'></div>
      <div class='fps-vig' id='fpsVig'></div>
      <div class='fps-blood' id='fpsBlood'></div>
      <div class='fps-shield' id='fpsShield'></div>
      <div class='fps-flash' id='fpsFlash'></div>
      <div class='fps-jump' id='fpsJump'><img src='assets/face_jumpscare.jpg'></div>

      <div class='fps-hud-top'>
        <div class='fps-obj'>
          <div class='act' id='fpsAct'>序幕 · 青禾大厦 4 层电梯厅</div>
          <div class='goal' id='fpsGoal'>搜查前台保安值班本，找出 4 层电子门禁密码</div>
          <div class='sub' id='fpsObjSub'>WASD 移动 · 鼠标环顾 · E 调查 · 左键桃木剑 · 右键/Q 飞符</div>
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
        <div class='bn'><span id='fpsBossName'>👻 0404 怨灵 · 李慧敏</span><span id='fpsBossTag'>怨气护体</span></div>
        <div class='row'><span>敌方怨气</span><div class='tr'><div class='fl hp' id='fpsBossHp' style='width:100%'></div></div></div>
        <div class='row'><span>感化度</span><div class='tr'><div class='fl rd' id='fpsBossRd' style='width:0%'></div></div></div>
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
          <button class='fps-sk' id='fsk1'><kbd>左键</kbd><b>🗡️ 桃木剑斩</b><small>近战破煞/斩弹幕</small></button>
          <button class='fps-sk' id='fsk2'><kbd>右/Q</kbd><b>📜 镇魂飞符</b><small>20灵 · 远程定身</small></button>
          <button class='fps-sk' id='fsk3'><kbd>R</kbd><b>⚡ 五雷正法</b><small>32灵 · 雷柱高伤</small></button>
          <button class='fps-sk' id='fsk4'><kbd>F</kbd><b>🔔 清心渡魂</b><small>15灵 · 感化/回阳</small></button>
          <button class='fps-sk' id='fsk5'><kbd>C/空</kbd><b>☯️ 护体金光</b><small>15灵 · 格挡贴脸</small></button>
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
    return root;
  }

  function say(text, cls = '', ms = 4200) {
    const el = $('#fpsSub');
    if (!el) return;
    el.textContent = text;
    el.className = 'fps-sub-inner show ' + cls;
    clearTimeout(subTimer);
    subTimer = setTimeout(() => el && el.classList.remove('show'), ms);
  }

  function flashScreen(color = '#fff', opacity = .7, dur = 260) {
    const f = $('#fpsFlash');
    if (!f) return;
    f.style.background = color; f.style.opacity = opacity;
    setTimeout(() => { if (f) f.style.opacity = 0; }, dur);
  }

  function triggerJumpscare(dur = 720) {
    const j = $('#fpsJump');
    if (!j) return;
    j.classList.add('on');
    shakeAmp = .22;
    if (window.SFX) SFX.scream();
    flashScreen('#8c0008', .65, 380);
    setTimeout(() => j && j.classList.remove('on'), dur);
  }

  function addClue(id) {
    if (!id || state.clues.includes(id)) return;
    state.clues.push(id);
    const c = window.STORY_DATA && window.STORY_DATA.clues[id];
    if (c) say(`📜 收入手记：【${c.title}】—— 按 Tab 可随时查阅详情与平面图`, 'mercy', 4500);
    if (window.SFX) SFX.pageTurn();
  }

  function updateObjectiveUI() {
    const act = $('#fpsAct'), goal = $('#fpsGoal'), sub = $('#fpsObjSub');
    if (!act) return;
    if (state.purified) {
      act.textContent = '破晓 · 功德圆满';
      goal.textContent = '青禾安全 4 层怨气已尽散，李慧敏与陈一诺已得解脱！';
      sub.textContent = `耗时 ${fmtTime(state.elapsed)} · 证物 ${state.clues.length}/14 · 功德 ${state.merit}`;
      return;
    }
    if (!state.doorMainOpen) {
      act.textContent = '第一幕 · 湿冷电梯厅（门禁封锁）';
      goal.textContent = '走近前台查看【保安值班本】找出密码，解锁北方电子玻璃门';
      sub.textContent = '移动：WASD / 冲刺：Shift / 调查：E / 地图手记：Tab';
    } else if (state.nailsPulled < 3 || !state.chenBodySaved) {
      act.textContent = `第二幕 · 4层猎杀与破阵（镇魂钉 ${state.nailsPulled}/3 · 陈一诺${state.chenBodySaved ? '已救' : '未救'}）`;
      const parts = [];
      if (state.nailsPulled < 3) parts.push(`寻并拔除剩余 ${3 - state.nailsPulled} 枚发红光的 3D 黑狗血镇魂钉（西翼档案廊 / 0404椅底 / 西北机房）`);
      if (!state.chenSoulFreed) parts.push('前往西北机房，用【Q 镇魂符 + F 清心铃】唤醒迷失的陈一诺生魂（切忌乱砍）');
      else if (!state.chenBodySaved) parts.push('北侧恒温暗间铁门已开！进去救醒昏迷的陈一诺肉身');
      goal.textContent = parts.join('；');
      sub.textContent = `记忆残影 ${state.memoriesSeen}/3 · 证物 ${state.clues.length}/14 · 功德 ${state.merit} · 警惕红衣女鬼追杀！`;
    } else if (!state.bossStarted) {
      act.textContent = '第三幕 · 404 玻璃面试间已开启！';
      goal.textContent = '沿运营中心东侧穿过已开启的【404 面试间大门】，直面 0404 怨灵李慧敏！';
      sub.textContent = `记忆共鸣 ${state.memoriesSeen}/3（越高感化越快）· 建议先整理灵力再踏入东侧红门`;
    } else if (activeBoss && !activeBoss.dead) {
      act.textContent = activeBoss.softened ? '终局 · 怨气动摇，正是感化之时！' : (state.bossPhase2 && chainPillars.length ? `终局二阶段 · 斩断室内 ${chainPillars.length} 根执念柱！` : '终局一阶段 · 走位破煞！');
      goal.textContent = activeBoss.softened
        ? '靠近流泪的李慧敏，按【F 清心渡魂铃】展开三连感化对话，渡她下班！'
        : (chainPillars.length ? '躲避女鬼扑杀，跑向房间角落用【桃木剑 / 飞符 / 五雷】击碎发光的 3D 执念柱！' : '一边 WASD 移动躲避血球与扑杀，一边用【左键剑 / 右键飞符 / R五雷 / C格挡】削弱她！');
      sub.textContent = `护体阳气 ${Math.round(player.yang)} · 灵力 ${Math.round(player.mp)} · 感化共鸣 ${Math.round(activeBoss.redeem)}%`;
    }
  }

  /* ---------- 创建 3D 幽灵实体 ---------- */
  function createGhost(cfg) {
    const grp = new THREE.Group();
    const mat = new THREE.SpriteMaterial({ map: cfg.tex, transparent: true, opacity: cfg.opacity ?? .96, color: cfg.tint || 0xffffff });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(cfg.scaleX || 1.35, cfg.scaleY || 2.25, 1);
    sp.position.y = 1.28;
    grp.add(sp);
    const aura = new THREE.PointLight(cfg.lightColor || 0xcc1818, cfg.lightInt || 1.4, 7.5);
    aura.position.y = 1.45;
    grp.add(aura);
    grp.position.set(cfg.x, 0, cfg.z);
    scene.add(grp);
    const g = Object.assign({
      grp, sp, mat, aura,
      hp: cfg.maxHp, maxHp: cfg.maxHp, redeem: cfg.initRedeem || 0,
      stunUntil: 0, atkCd: 1.5, orbCd: 2.8, lungeState: 0, lungeTimer: 0,
      lungeDir: new THREE.Vector3(), stepTimer: 0, groanTimer: 2,
      active: cfg.active !== false, dead: false, softened: false,
      homeX: cfg.x, homeZ: cfg.z, speed: cfg.speed || 2.8
    }, cfg);
    grp.visible = g.active;
    ghosts.push(g);
    return g;
  }

  /* ---------- 碰撞检测（圆形玩家 vs AABB） ---------- */
  function collidesAt(nx, nz, radius = .54) {
    for (let i = 0; i < world.colliders.length; i++) {
      const c = world.colliders[i];
      if (c.active === false) continue;
      if (nx + radius > c.x - c.hw && nx - radius < c.x + c.hw && nz + radius > c.z - c.hd && nz - radius < c.z + c.hd) {
        return true;
      }
    }
    return false;
  }

  function openDoor(id) {
    const d = world.doors[id];
    if (!d || d.isOpen) return;
    d.isOpen = true;
    d.collider.active = false;
    if (d.led) d.led.color.setHex(0x28f09c);
    if (window.SFX) SFX.ding();
  }
  function closeDoor(id) {
    const d = world.doors[id];
    if (!d || !d.isOpen) return;
    d.isOpen = false;
    d.collider.active = true;
    if (d.led) d.led.color.setHex(0xff1e1e);
    if (window.SFX) SFX.knock(2, .12, .95);
  }

  /* ---------- 初始化 3D 场景 ---------- */
  function initThree() {
    const wrap = $('#fpsCanvasWrap');
    wrap.innerHTML = '';
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    wrap.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040609);
    scene.fog = new THREE.FogExp2(0x040609, .108);

    camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 60);
    scene.add(camera);

    // 极暗环境光（全靠手电筒和闪烁荧光灯制造窒息感）
    ambientLight = new THREE.AmbientLight(0x16202a, .42);
    scene.add(ambientLight);
    hemiLight = new THREE.HemisphereLight(0x243444, 0x0b0c10, .25);
    scene.add(hemiLight);

    // 第一人称强光手电筒（附着在相机上！）
    flashlight = new THREE.SpotLight(0xfff1d6, 3.2, 22, Math.PI / 4.4, .48, 1.35);
    flashlight.position.set(.18, -.12, .05);
    flashTarget = new THREE.Object3D();
    flashTarget.position.set(0, -.05, -6);
    camera.add(flashlight);
    camera.add(flashTarget);
    flashlight.target = flashTarget;

    // 构建完整 3D 青禾安全 4 层世界
    world = window.FPS_WORLD.buildWorld(scene);
    vm = world.createViewmodel();
    camera.add(vm.root);

    // 初始化玩家状态
    player = {
      x: world.spawn.x, z: world.spawn.z, y: 1.65,
      yaw: 0, pitch: 0, // yaw=0 朝 -Z（正北）
      yang: 100, mp: 100, stamina: 100,
      shieldUntil: 0,
      cd: { sword: 0, tal: 0, thunder: 0, bell: 0, shield: 0 }
    };
    camera.position.set(player.x, player.y, player.z);

    // 重置动态数组
    projectiles = []; ghostOrbs = []; particles = []; chainPillars = []; ghosts = []; activeBoss = null;

    // 1. 走廊巡逻游煞（老周残影，门禁解开后游荡）
    const pCor = world.gridToWorld(11, 12);
    createGhost({
      id: 'g_corridor', name: '走廊游煞 · 老周残影', kind: 'patrol',
      x: pCor.x, z: pCor.z, tex: world.tex.lobbyGhost, softTex: world.tex.hrNormal,
      maxHp: 75, speed: 2.35, active: false, lightColor: 0x66bb99,
      onDefeat: () => {
        say('老周残影化作微光：“道长，小心西翼和 0404 的红衣女子……她是李总监被镇魂钉逼疯的啊……”', 'mercy', 5200);
        addClue('c_floorplan');
        state.merit += 25; state.mercy += 15;
      }
    });

    // 2. 机房受控生魂（陈一诺，必须非杀伤唤醒！）
    const pSrv = world.gridToWorld(2.5, 6.2);
    createGhost({
      id: 'g_chen', name: '受控生魂 · 陈一诺（勿下死手，用黄符+清心铃唤醒！）', kind: 'rescue',
      x: pSrv.x, z: pSrv.z, tex: world.tex.candidateNormal, softTex: world.tex.candidateNormal,
      maxHp: 90, speed: 2.1, active: false, lightColor: 0x38d8b0, scaleX: 1.25, scaleY: 2.05,
      onRescue: () => {
        state.chenSoulFreed = true;
        state.doorChamberOpen = true;
        openDoor('chamber_door');
        state.merit += 35; state.mercy += 30;
        if (window.SFX) SFX.purify();
        say('✨ 陈一诺生魂恢复清明哭喊：“道长！我肉身就在北面恒温暗间里，门开了！救救我，也求你别杀李姐！”', 'mercy', 6500);
        updateObjectiveUI();
      }
    });

    // 3. 猎杀游荡红衣女鬼（每拔掉一枚镇魂钉就会满楼追杀你！）
    const pHunt = world.gridToWorld(11, 6.5);
    createGhost({
      id: 'g_hunter', name: '红衣追猎者 · 失控李慧敏', kind: 'hunter',
      x: pHunt.x, z: pHunt.z, tex: world.tex.officeGhost, softTex: world.tex.hrNormal,
      maxHp: 85, speed: 3.35, active: false, lightColor: 0xe61414, scaleX: 1.45, scaleY: 2.35,
      onBanishWave: () => {
        if (window.SFX) SFX.bell();
        say('💥 红衣女鬼被道法击退化雾消散！走廊暂时恢复死寂……快抓紧时间继续破阵！', 'mercy', 4800);
        scene.fog.color.setHex(0x040609);
        scene.background.setHex(0x040609);
      }
    });

    // 4. 终极 404 面试间三阶段 Boss（李慧敏真身！）
    const pBoss = world.gridToWorld(20.8, 3.2);
    createGhost({
      id: 'g_boss', name: '0404 怨灵 · 李慧敏', kind: 'boss',
      x: pBoss.x, z: pBoss.z, tex: world.tex.hrGhost, softTex: world.tex.hrNormal,
      maxHp: 180, speed: 3.45, active: false, lightColor: 0xff1624, scaleX: 1.55, scaleY: 2.45
    });

    // 走廊尽头闪现吓人用静止鬼影（Peek Scare）
    const pPeek = world.gridToWorld(11, 9.5);
    const peekSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: world.tex.corridorGhost, transparent: true, opacity: .92 }));
    peekSp.scale.set(1.35, 2.3, 1); peekSp.position.set(pPeek.x, 1.3, pPeek.z); peekSp.visible = false;
    scene.add(peekSp);
    world.peekGhost = peekSp;

    // 绑定事件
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

    onPtrLockRef = () => {
      // 用户按 Esc 退出指针锁时保持可拖拽，不强行卡屏
    };
    document.addEventListener('pointerlockchange', onPtrLockRef);
  }

  /* ---------- 第一人称 5 大真实 3D 道法技能 ---------- */
  function getForwardVec() {
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
    return dir.normalize();
  }

  function spawnBurstParticles(pos, colorHex, count = 14) {
    const geo = new THREE.SphereGeometry(.055, 5, 5);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      scene.add(m);
      particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - .5) * 4.5, Math.random() * 3.5, (Math.random() - .5) * 4.5),
        life: .55 + Math.random() * .35
      });
    }
  }

  function castSword() {
    const now = performance.now();
    if (now < player.cd.sword) return;
    player.cd.sword = now + 420;
    swordAnim = 1.0;
    player.mp = Math.min(100, player.mp + 7);
    if (window.SFX) SFX.sword();

    const fwd = getForwardVec();
    const pPos = new THREE.Vector3(player.x, 1.35, player.z);
    let hitAny = false;

    // 1. 斩断飞向你的 3D 血色怨念球！
    for (let i = ghostOrbs.length - 1; i >= 0; i--) {
      const o = ghostOrbs[i];
      const d = o.mesh.position.distanceTo(pPos);
      if (d < 4.0) {
        const to = o.mesh.position.clone().sub(pPos).normalize();
        if (to.dot(fwd) > .35) {
          spawnBurstParticles(o.mesh.position, 0xffd859, 10);
          scene.remove(o.mesh); ghostOrbs.splice(i, 1);
          player.mp = Math.min(100, player.mp + 10); state.merit += 3;
          hitAny = true;
        }
      }
    }

    // 2. 斩击 404 面试间 Phase 2 执念柱！
    for (let i = chainPillars.length - 1; i >= 0; i--) {
      const cp = chainPillars[i];
      const d = cp.grp.position.distanceTo(pPos);
      if (d < 3.9) {
        const to = new THREE.Vector3(cp.grp.position.x - player.x, 0, cp.grp.position.z - player.z).normalize();
        if (to.dot(new THREE.Vector3(fwd.x, 0, fwd.z).normalize()) > .42) {
          damageChainPillar(i, 40); hitAny = true;
        }
      }
    }

    // 3. 近战劈中 3D 幽灵本体！
    ghosts.forEach(g => {
      if (!g.active || g.dead) return;
      const to = new THREE.Vector3(g.grp.position.x - player.x, 0, g.grp.position.z - player.z);
      const dist = to.length();
      if (dist < 4.2 && to.normalize().dot(new THREE.Vector3(fwd.x, 0, fwd.z).normalize()) > .48) {
        damageGhost(g, 18, 'sword');
        hitAny = true;
      }
    });

    if (hitAny) {
      const cr = $('#fpsCross'); if (cr) { cr.classList.add('hit'); setTimeout(() => cr.classList.remove('hit'), 160); }
    }
  }

  function castTalisman() {
    const now = performance.now();
    if (now < player.cd.tal || player.mp < 20) return;
    player.mp -= 20; player.cd.tal = now + 1800; leftAnim = 1.0;
    if (window.SFX) SFX.talisman();

    const fwd = getForwardVec();
    const grp = new THREE.Group();
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(.28, .52),
      new THREE.MeshBasicMaterial({ map: world.tex.talismanTex, side: THREE.DoubleSide })
    );
    grp.add(card);
    const gl = new THREE.PointLight(0xffcc33, 2.2, 8);
    grp.add(gl);
    grp.position.set(player.x, 1.48, player.z).addScaledVector(fwd, .8);
    scene.add(grp);
    projectiles.push({ grp, vel: fwd.clone().multiplyScalar(17), life: 2.2 });
  }

  function castThunder() {
    const now = performance.now();
    if (now < player.cd.thunder || player.mp < 32) return;
    // 找视野内最近的执念柱或敌对鬼
    let targetPos = new THREE.Vector3(player.x, 0, player.z).addScaledVector(getForwardVec(), 6.5);
    let targetGhost = null, bestD = 15;
    let nearPillar = chainPillars.find(cp => Math.hypot(cp.grp.position.x - player.x, cp.grp.position.z - player.z) < 5.8);
    if (nearPillar) {
      targetPos.copy(nearPillar.grp.position);
    } else {
      ghosts.forEach(g => {
        if (!g.active || g.dead || g.kind === 'rescue') return;
        const d = Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z);
        if (d < bestD) { bestD = d; targetGhost = g; targetPos.copy(g.grp.position); }
      });
    }
    // 若附近只有陈一诺生魂，警告禁用
    const nearChen = ghosts.find(g => g.active && !g.dead && g.kind === 'rescue' && Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z) < 9);
    if (!targetGhost && nearChen) {
      say('⚠️ 不可对陈一诺生魂施展五雷正法！请用【右键/Q 镇魂黄符】定身再用【F 清心铃】唤醒！', 'ghost', 3500);
      return;
    }

    player.mp -= 32; player.cd.thunder = now + 4500;
    if (window.SFX) SFX.thunder();
    flashScreen('#dff4ff', .72, 220);
    shakeAmp = .14;

    // 3D 垂直雷柱特效！
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(.18, .42, 3.6, 8),
      new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: .95 })
    );
    bolt.position.set(targetPos.x, 1.8, targetPos.z);
    const bl = new THREE.PointLight(0x8fd4ff, 8, 22);
    bl.position.set(targetPos.x, 2.0, targetPos.z);
    scene.add(bolt); scene.add(bl);
    setTimeout(() => { scene.remove(bolt); scene.remove(bl); }, 280);
    spawnBurstParticles(new THREE.Vector3(targetPos.x, 1.2, targetPos.z), 0x8fd4ff, 22);

    // 清空 8m 内所有血色弹幕
    for (let i = ghostOrbs.length - 1; i >= 0; i--) {
      if (ghostOrbs[i].mesh.position.distanceTo(new THREE.Vector3(player.x, 1.3, player.z)) < 9.5) {
        scene.remove(ghostOrbs[i].mesh); ghostOrbs.splice(i, 1);
      }
    }
    // 炸伤 3D 执念柱
    for (let i = chainPillars.length - 1; i >= 0; i--) {
      if (chainPillars[i].grp.position.distanceTo(targetPos) < 5.5) damageChainPillar(i, 55);
    }
    if (targetGhost) damageGhost(targetGhost, 36, 'thunder');
  }

  function castBell() {
    const now = performance.now();
    if (now < player.cd.bell || player.mp < 15) return;
    player.mp -= 15; player.cd.bell = now + 2200; bellAnim = 1.0;
    player.yang = Math.min(100, player.yang + 14);
    if (window.SFX) SFX.bell();

    // 3D 扩散金色渡魂音波环！
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(.5, .055, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe07d, transparent: true, opacity: .9 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(player.x, .95, player.z);
    scene.add(ring);
    let rScale = 1;
    const rIv = setInterval(() => {
      rScale += .75; ring.scale.set(rScale, rScale, 1);
      ring.material.opacity = Math.max(0, .9 - rScale * .085);
      if (rScale > 11) { clearInterval(rIv); scene.remove(ring); }
    }, 28);

    // 影响 9.5 米内的所有幽灵（唤醒陈一诺、安抚老周、或在 Phase 3 感化李慧敏！）
    let touched = false;
    ghosts.forEach(g => {
      if (!g.active || g.dead) return;
      const dist = Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z);
      if (dist > 10.5) return;
      touched = true;
      if (g.kind === 'rescue') {
        g.redeem = Math.min(100, g.redeem + 32);
        say(`🔔 清心铃声涤荡机房！陈一诺眼神渐明（生魂唤醒 ${Math.round(g.redeem)}%）`, 'mercy', 3200);
        if (g.redeem >= 100) {
          g.dead = true; g.active = false; g.grp.visible = false;
          g.onRescue && g.onRescue();
        }
      } else if (g.kind === 'patrol') {
        g.redeem = Math.min(100, g.redeem + 35);
        g.hp = Math.max(0, g.hp - 12);
        if (g.redeem >= 100 || g.hp <= 25) {
          g.dead = true; g.active = false; g.grp.visible = false;
          if (window.SFX) SFX.purify();
          g.onDefeat && g.onDefeat();
        } else say('🔔 老周残影身形一顿，嘶吼声渐弱：“道长……这铃声好暖……”', 'mercy', 3000);
      } else if (g.kind === 'boss') {
        if (g.softened && chainPillars.length === 0) {
          openBossRedeemDialogue(g);
        } else {
          g.redeem = Math.min(85, g.redeem + 12);
          say(chainPillars.length ? '🔔 铃声被室内【黑血执念柱】挡住！请先击碎角落里的 3D 执念柱！' : '🔔 清心铃削弱了她的暴戾（感化+12%），继续用桃木剑/黄符/五雷破开她的煞气护盾！', 'mercy', 3400);
        }
      }
    });
    if (!touched) say('🔔 叮铃铃——清心铜铃驱散周身寒意，护体阳气恢复 +14。', 'mercy', 2500);
  }

  function castShield() {
    const now = performance.now();
    if (now < player.cd.shield || player.mp < 15) return;
    player.mp -= 15; player.cd.shield = now + 3800;
    player.shieldUntil = now + 1800;
    if (window.SFX) SFX.shield();
    const sh = $('#fpsShield'); if (sh) { sh.classList.add('on'); setTimeout(() => sh.classList.remove('on'), 1800); }
    say('☯️ 护体金光罩开启！1.8 秒内格挡贴脸扑杀与血球并反震回灵！', 'mercy', 2200);
  }

  function damageChainPillar(idx, dmg) {
    const cp = chainPillars[idx];
    if (!cp) return;
    cp.hp -= dmg;
    if (window.SFX) SFX.hitFlesh();
    spawnBurstParticles(cp.grp.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xff8c42, 14);
    if (cp.hp <= 0) {
      scene.remove(cp.grp);
      chainPillars.splice(idx, 1);
      if (window.SFX) SFX.thunder();
      flashScreen('#ffbd59', .45, 240);
      state.merit += 18; state.mercy += 10;
      say(`⛓️ ${cp.title} 轰然碎裂！“${cp.cry}”`, 'mercy', 4800);
      if (activeBoss) {
        activeBoss.redeem = Math.min(92, activeBoss.redeem + 15);
        activeBoss.hp = Math.max(25, activeBoss.hp - 15);
        checkBossSoftened(activeBoss);
      }
      updateObjectiveUI();
    } else {
      say(`⚔️ 砍中【${cp.title}】！（剩余耐久 ${cp.hp}）`, '', 1800);
    }
  }

  function damageGhost(g, dmg, kind) {
    if (!g || !g.active || g.dead) return;
    if (window.SFX) SFX.hitFlesh();
    spawnBurstParticles(g.grp.position.clone().add(new THREE.Vector3(0, 1.4, 0)), kind === 'thunder' ? 0x99d8ff : 0xffd859, 15);

    if (g.kind === 'rescue') {
      // 非杀伤剥离黑气
      g.redeem = Math.min(100, g.redeem + (kind === 'tal' ? 28 : 14));
      if (kind === 'tal') g.stunUntil = performance.now() + 2600;
      say(`✨ 斩断陈一诺身上黑丝！（唤醒度 ${Math.round(g.redeem)}%——快按 F 摇响清心铃！）`, 'mercy', 2800);
      if (g.redeem >= 100) {
        g.dead = true; g.active = false; g.grp.visible = false;
        g.onRescue && g.onRescue();
      }
      return;
    }

    let realDmg = dmg;
    if (g.kind === 'boss' && chainPillars.length > 0) realDmg = Math.round(dmg * .4);
    // 蓄力突袭时击中打断暴击！
    if (g.lungeState === 1 || g.lungeState === 2) {
      g.lungeState = 0; g.lungeTimer = 0; realDmg += 14;
      g.stunUntil = performance.now() + 1800;
      // 击退
      const push = new THREE.Vector3(g.grp.position.x - player.x, 0, g.grp.position.z - player.z).normalize();
      const tx = g.grp.position.x + push.x * 2.2, tz = g.grp.position.z + push.z * 2.2;
      if (!collidesAt(tx, tz, .45)) { g.grp.position.x = tx; g.grp.position.z = tz; }
      say('💥 完美破招！硬生生一击打断女鬼贴脸突袭！', 'mercy', 2600);
    }
    if (kind === 'tal') g.stunUntil = performance.now() + 2400;

    g.hp = Math.max(0, g.hp - realDmg);
    g.redeem = Math.min(92, g.redeem + (kind === 'tal' ? 8 : 4));
    state.merit += 4;

    if (g.kind === 'patrol' && g.hp <= 0) {
      g.dead = true; g.active = false; g.grp.visible = false;
      g.onDefeat && g.onDefeat();
    } else if (g.kind === 'hunter' && g.hp <= 0) {
      g.active = false; g.grp.visible = false; g.hp = g.maxHp;
      g.onBanishWave && g.onBanishWave();
    } else if (g.kind === 'boss') {
      if (!state.bossPhase2 && g.hp <= 122) spawnBossChainPillars();
      checkBossSoftened(g);
      if (g.hp <= 0) {
        g.hp = 1;
        openBossZeroHpChoice(g);
      }
    }
  }

  function spawnBossChainPillars() {
    state.bossPhase2 = true;
    if (window.SFX) SFX.scareSting();
    flashScreen('#9a0010', .55, 320);
    say('⚠️ 面试间四壁渗血！三根【3D 黑血执念柱】在房间角落升起，不斩断锁链便无法彻底破她心魔！', 'ghost', 5600);
    const spots = [
      { gx: 18.8, gz: 2.2, title: '执念柱【未竟之责】', cry: '我明明把所有凌晨告警都处理完了……为什么还是没能等到换班……' },
      { gx: 22.8, gz: 2.2, title: '执念柱【不甘枉死】', cry: '拼命干活的人死在工位，设邪阵的赵明坤却高枕无忧……' },
      { gx: 22.6, gz: 8.4, title: '执念柱【孤守寒夜】', cry: '整整一年……四层没有开过一盏暖灯，我好冷……' }
    ];
    spots.forEach(sp => {
      const p = world.gridToWorld(sp.gx, sp.gz);
      const grp = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(.32, .38, 2.7, 8),
        new THREE.MeshStandardMaterial({ color: 0x260508, emissive: 0xd91818, emissiveIntensity: .85, roughness: .4 })
      );
      cyl.position.y = 1.35; grp.add(cyl);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .05, 8, 20), new THREE.MeshBasicMaterial({ color: 0xff9b42 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 1.5; grp.add(ring);
      const pl = new THREE.PointLight(0xff2828, 1.8, 7); pl.position.y = 1.8; grp.add(pl);
      grp.position.set(p.x, 0, p.z);
      scene.add(grp);
      chainPillars.push({ grp, ring, hp: 75, title: sp.title, cry: sp.cry });
    });
    updateObjectiveUI();
  }

  function checkBossSoftened(g) {
    if (!g.softened && chainPillars.length === 0 && (g.hp <= 62 || g.redeem >= 65)) {
      g.softened = true;
      g.mat.map = g.softTex; g.mat.needsUpdate = true;
      g.aura.color.setHex(0xffc966);
      scene.fog.color.setHex(0x1f140a); scene.background.setHex(0x1f140a);
      if (window.SFX) SFX.bell();
      say('✨ 怨气彻底松动！李慧敏血色退去、掩面低泣：“道长别打了……我只是太累了……”——快走近她按【F 清心渡魂铃】感化她！', 'mercy', 7000);
      $('#fpsBossBar').classList.add('soft');
      $('#fsk4').classList.add('glow');
      updateObjectiveUI();
    }
  }

  /* ---------- 3D 物理交互（按 E 调查证物、开密码门、拔镇魂钉、触碰记忆、救陈一诺） ---------- */
  function findNearestInteract() {
    const fwd = getForwardVec();
    const f2 = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
    let best = null, bestD = 3.2;

    // 检查三扇门
    Object.values(world.doors).forEach(d => {
      if (d.isOpen) return;
      const dist = Math.hypot(d.closedX - player.x, d.closedZ - player.z);
      if (dist < 3.0 && dist < bestD) {
        bestD = dist; best = { type: 'door', obj: d, label: d.label };
      }
    });
    // 检查所有 3D 道具
    world.interactables.forEach(it => {
      if (it.done) return;
      const dist = Math.hypot(it.x - player.x, it.z - player.z);
      if (dist < 3.1 && dist < bestD) {
        const to = new THREE.Vector3(it.x - player.x, 0, it.z - player.z).normalize();
        if (to.dot(f2) > .2 || dist < 1.6) {
          bestD = dist; best = { type: 'prop', obj: it, label: it.label };
        }
      }
    });
    return best;
  }

  function tryInteract() {
    const near = findNearestInteract();
    if (!near) return;
    if (near.type === 'door') {
      const d = near.obj;
      if (d.id === 'main_door') {
        openKeypadModal();
      } else if (d.id === 'chamber_door') {
        say('🔒 铁门被阴气死死锁住！请先在机房内用【Q 镇魂符 + F 清心铃】唤醒陈一诺的生魂！', 'ghost', 4500);
      } else if (d.id === 'boss_door') {
        if (state.nailsPulled < 3 || !state.chenBodySaved) {
          say(`🔒 面试间血雾封门！需先拔除 3 枚镇魂钉（当前 ${state.nailsPulled}/3）并救醒恒温暗间内的陈一诺！`, 'ghost', 4800);
        } else {
          openDoor('boss_door');
          say('🚪 404 玻璃面试间缓缓开启……里面冷得像冰窖。请迈步进去直面李慧敏！', 'ghost', 4500);
        }
      }
      return;
    }

    const it = near.obj;
    it.done = true;
    if (it.kind !== 'body') it.grp.visible = false;
    if (it.clue) addClue(it.clue);

    if (it.kind === 'nail') {
      state.nailsPulled++;
      state.merit += 25;
      if (window.SFX) SFX.nailPull();
      blackoutUntil = performance.now() + 1800; // 全层骤黑 1.8 秒！
      shakeAmp = .2;
      flashScreen('#96000c', .7, 360);
      say(`🩸 强行拔除第 ${state.nailsPulled}/3 枚【黑狗血镇魂钉】！整栋楼骤然停电——红衣女鬼感应到阵眼受损，正在向你狂奔而来！！`, 'ghost', 6000);
      // 激活猎杀追逐！
      const hunter = ghosts.find(g => g.id === 'g_hunter');
      if (hunter) {
        // 生成在距离玩家约 12-16m 的走廊处追杀！
        const sp = state.nailsPulled === 1 ? world.gridToWorld(7, 12) : (state.nailsPulled === 2 ? world.gridToWorld(11, 10) : world.gridToWorld(7, 6));
        hunter.grp.position.set(sp.x, 0, sp.z);
        hunter.hp = hunter.maxHp; hunter.active = true; hunter.dead = false; hunter.grp.visible = true;
        scene.fog.color.setHex(0x160306); scene.background.setHex(0x160306);
      }
      checkUnlockBossDoor();
      updateObjectiveUI();
    } else if (it.kind === 'memory') {
      state.memoriesSeen++;
      state.mercy += 22; state.merit += 15;
      if (window.SFX) SFX.bell();
      flashScreen('#ffe2a8', .38, 350);
      say(it.memText + `（已收集本心微光 ${state.memoriesSeen}/3）`, 'mercy', 7500);
      updateObjectiveUI();
    } else if (it.kind === 'body') {
      state.chenBodySaved = true;
      state.merit += 35; state.mercy += 25;
      if (window.SFX) SFX.purify();
      say('☀️ 暖阳护身符生效！陈一诺缓缓睁眼虚弱地说：“道长……我活过来了……李姐就在东侧 404 面试间，求你一定要渡化她！”', 'mercy', 6800);
      checkUnlockBossDoor();
      updateObjectiveUI();
    } else {
      state.merit += 8;
      say(it.note || '你仔细记下了这条线索。', '', 5600);
      if (it.scareAfter && !state.behindScareDone) {
        state.behindScareDone = true;
        setTimeout(() => {
          if (!running || paused) return;
          if (window.SFX) { SFX.ghostGroan(0, .42); SFX.scareSting(); }
          say('👻 耳后突然传来冰冷呼吸：“道长……你在翻我的保密协议吗？……回头看看我……”', 'ghost', 4500);
          // 游煞瞬间贴到玩家身后 4 米处突袭！
          const cor = ghosts.find(g => g.id === 'g_corridor');
          if (cor && !cor.dead) {
            const back = getForwardVec().multiplyScalar(-3.8);
            const bx = player.x + back.x, bz = player.z + back.z;
            if (!collidesAt(bx, bz, .45)) { cor.grp.position.set(bx, 0, bz); cor.active = true; cor.grp.visible = true; }
          }
        }, 1800);
      }
      updateObjectiveUI();
    }
  }

  function checkUnlockBossDoor() {
    if (state.nailsPulled >= 3 && state.chenBodySaved && !state.doorBossOpen) {
      state.doorBossOpen = true;
      openDoor('boss_door');
      if (window.SFX) SFX.bell();
      say('🔔 三枚镇魂钉全破、陈一诺已获救！东侧【404 玻璃面试间】大门已然洞开，进去与李慧敏做最后了断吧！', 'mercy', 6500);
    }
  }

  /* ---------- 模态框管理（暂停、密码锁、手记+小地图、Boss三连感化、画符台、结局） ---------- */
  function releasePointer() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) { } }
  function closeSubModal() {
    $('#fpsModalHost').innerHTML = '';
    paused = false;
  }

  function showPauseMenu(isIntro = false) {
    paused = true; releasePointer();
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel'>
      <h2>${isIntro ? '青禾夜谈 · 0404 渡魂录（3D 第一人称恐怖版）' : '⏸ 暂 停 · 茅 山 夜 巡'}</h2>
      <p style='font-size:14px;line-height:1.8;color:#d6ccb8;margin:6px 0 12px'>
        ${isIntro ? '深夜 23:45，你受陈母委托踏入阴气森森的 <b>青禾安全 4 层</b>。<br>这里不再是纯文字点击——你需要<b>手举手电筒在全 3D 黑暗办公楼中亲自探索</b>，承受突然断电与背后鬼影追杀，破解门禁、拔除三枚镇魂钉、在机房迷雾中救出陈一诺，并在 404 面试间与厉鬼李慧敏展开<b>真第一人称走位斗法</b>，最终以清心渡魂铃感化她准点下班！' : '可随时调整道号或按 Tab 查看平面罗盘地图与全部证物手记。'}
      </p>
      <div class='fps-keys'>
        <div><kbd>W A S D</kbd> 第一人称移动</div>
        <div><kbd>鼠标</kbd> 360° 环顾与瞄准</div>
        <div><kbd>Shift</kbd> 消耗体力疾跑闪避</div>
        <div><kbd>E</kbd> 调查证物 / 开门 / 拔钉</div>
        <div><kbd>左键</kbd> 3D 桃木剑连斩 / 斩血球</div>
        <div><kbd>右键 / Q</kbd> 发射发光 3D 镇魂飞符</div>
        <div><kbd>R</kbd> 茅山五雷正法（3D雷柱）</div>
        <div><kbd>F</kbd> 清心渡魂铃（唤醒/感化）</div>
        <div><kbd>C / 空格</kbd> 护体金光罩（格挡贴脸）</div>
        <div><kbd>Tab</kbd> 暂停看 4 层平面图与手记</div>
      </div>
      <div style='display:flex;gap:10px;flex-wrap:wrap;justify-content:center'>
        <button class='btn tao' id='fpsResumeBtn' style='padding:11px 26px;font-size:15px'>☯️ ${isIntro ? '点亮手电 · 踏入青禾 4 层' : '继续探索 / 锁定视角'}</button>
        <button class='btn mercy' id='fpsOpenMapFromPause' style='padding:11px 18px'>📜 查看 4 层平面地图与证物</button>
        <button class='btn line' id='fpsQuitToSite' style='padding:11px 16px;color:#ccc;border-color:#555'>返回大厂直聘网页</button>
      </div>
    </div></div>`;
    $('#fpsResumeBtn').onclick = () => {
      if (window.SFX) { SFX.init(); SFX.droneOn(.65); SFX.rainOn(.03); }
      closeSubModal();
      const cv = renderer && renderer.domElement;
      if (cv && cv.requestPointerLock) { try { cv.requestPointerLock(); } catch (_) { } }
      if (isIntro) say('手电筒已点亮……先走近前台查看【保安值班本】，找出 4 层玻璃门密码。', '', 5000);
    };
    $('#fpsOpenMapFromPause').onclick = openNotebookModal;
    $('#fpsQuitToSite').onclick = () => closeGame(false);
  }

  function openKeypadModal() {
    paused = true; releasePointer();
    let code = '';
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel' style='max-width:420px'>
      <h3>🔐 4 层电子门禁密码锁</h3>
      <p style='font-size:13px;color:#a8b2c2'>请输入 4 位内部维护密码（提示：就在大厅前台的【保安值班本】里）。</p>
      <div class='keypad-display' id='fkpDisp'>____</div>
      <div class='keypad-grid' id='fkpGrid'>
        ${['1','2','3','4','5','6','7','8','9','清空','0','确认'].map(k => `<button data-k='${k}'>${k}</button>`).join('')}
      </div>
      <p id='fkpMsg' style='text-align:center;font-size:13px;min-height:20px;color:#ff9090;margin:10px 0 0'></p>
      <div style='display:flex;justify-content:space-between;margin-top:12px'>
        <button class='fps-btn' id='fkpHint'>看提示</button>
        <button class='fps-btn' id='fkpClose'>退回大厅</button>
      </div>
    </div></div>`;
    const disp = $('#fkpDisp'), msg = $('#fkpMsg');
    const sync = () => disp.textContent = code.padEnd(4, '_');
    const check = () => {
      if (code === '1125') {
        state.doorMainOpen = true;
        openDoor('main_door');
        // 激活走廊游煞与机房陈一诺
        ghosts.forEach(g => { if (g.id === 'g_corridor' || g.id === 'g_chen') { g.active = true; g.grp.visible = true; } });
        if (world.peekGhost) world.peekGhost.visible = true;
        closeSubModal();
        say('🔓 门禁验证通过！玻璃门缓缓滑开——前方漆黑长廊深处，似乎有什么正站在阴影里盯着你……', 'ghost', 5600);
        updateObjectiveUI();
      } else {
        if (window.SFX) SFX.knock(2, .15, .6);
        msg.textContent = '密码错误！请查看前台桌上的【保安值班本】';
        code = ''; sync();
      }
    };
    $('#fkpGrid').querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === '清空') { code = ''; sync(); }
      else if (k === '确认') check();
      else if (code.length < 4) { code += k; sync(); if (code.length === 4) check(); }
    });
    $('#fkpHint').onclick = () => { msg.style.color = '#ffd86b'; msg.textContent = '提示：2025年【11月25日】封层维护码 → 1125'; };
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
      <h3>📜 道士手记 & 青禾 4 层实时罗盘平面图</h3>
      <p style='font-size:12.5px;color:#aeb8c8;margin:0 0 8px'>蓝点=你的位置 · 红星=未拔镇魂钉 · 琥珀点=记忆残影 · 绿点=陈一诺方向 · 紫红门=锁住的门</p>
      <canvas class='fps-minimap' id='fpsMiniMap' width='350' height='322'></canvas>
      <div class='st-clue-grid'>${clueHtml}</div>
      <div style='margin-top:16px;text-align:right'><button class='btn tao' id='closeNb' style='padding:8px 20px'>合上手记继续探索</button></div>
    </div></div>`;
    drawMiniMap();
    $('#closeNb').onclick = closeSubModal;
  }

  function drawMiniMap() {
    const cv = $('#fpsMiniMap'); if (!cv) return;
    const c = cv.getContext('2d'), sz = 14;
    c.fillStyle = '#070a0f'; c.fillRect(0, 0, cv.width, cv.height);
    for (let z = 0; z < world.rows; z++) {
      for (let x = 0; x < world.cols; x++) {
        const ch = world.grid[z][x];
        if (ch === '#') c.fillStyle = '#2e3644';
        else if (ch === 'D' || ch === 'S' || ch === 'B') c.fillStyle = '#a82230';
        else if (ch === 'C' || ch === 'K') c.fillStyle = '#1d3c4a';
        else if (ch === '4') c.fillStyle = '#78181f';
        else c.fillStyle = '#10151e';
        c.fillRect(x * sz, z * sz, sz - 1, sz - 1);
      }
    }
    // 标注未完成道具
    world.interactables.forEach(it => {
      if (it.done) return;
      c.fillStyle = it.kind === 'nail' ? '#ff3030' : (it.kind === 'memory' ? '#ffbe4d' : (it.kind === 'body' ? '#4df5b8' : '#e5d283'));
      c.beginPath(); c.arc((it.x / world.CELL + .5) * sz, (it.z / world.CELL + .5) * sz, it.kind === 'nail' ? 4.5 : 3.2, 0, Math.PI * 2); c.fill();
    });
    // 玩家位置与朝向
    const px = (player.x / world.CELL + .5) * sz, pz = (player.z / world.CELL + .5) * sz;
    c.fillStyle = '#4ad8ff'; c.beginPath(); c.arc(px, pz, 4.8, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#9eeeff'; c.lineWidth = 2; c.beginPath();
    c.moveTo(px, pz); c.lineTo(px - Math.sin(player.yaw) * 14, pz - Math.cos(player.yaw) * 14); c.stroke();
  }

  /* ---------- 终局三连感化对话 + 亲手画最后一道往生金莲符 ---------- */
  const BOSS_REDEEM = [
    {
      title: '第一渡 · 斩断 0404 霸王卖身契',
      cry: '李慧敏瘫坐在残破的会议桌旁，眼中血红尽褪，声音颤抖：“道长……那三根钉子扎了我一整年，赵总说找不到替班我就不准离职……我真的可以下班吗？”',
      opts: [
        '🗡️「三枚黑狗血镇魂钉已被我亲手拔除，0404 卖身契亦已被桃木剑斩碎！从今晚起，你不欠青禾安全半分！」',
        '📜「黑心资本家的卖身契在茅山律令前连废纸都不如！慧敏居士，今夜贫道准你正式打卡下班！」'
      ]
    },
    {
      title: '第二渡 · 铁证如山，天亮即昭雪',
      cry: '她抬起泪眼：“可赵明坤还活在外面……他还会用 44K 骗更多像陈一诺这样刚毕业的孩子来顶夜班……”',
      opts: [
        '💾「你看——撕碎的《善后保密协议》、SIEM 锁魂脚本和 4 层监控录像我都已拷入加密 U 盘！天一亮我亲手交给警方，定让赵明坤与邪师把牢底坐穿！」'
      ]
    },
    {
      title: '第三渡 · 未寄出的晚安与米白羽绒服',
      cry: '落地窗外渐渐透出一线微白。李慧敏轻声哽咽：“道长，我最后只放不下我女儿心心……电脑草稿箱里那句晚安没来得及发，柜子里还有给她买的新羽绒服……”',
      opts: [
        '☀️「北侧暗间里的陈一诺已被我救醒！她答应替你亲手把羽绒服和那句晚安送到心心手里，并告诉女儿：她的妈妈直到最后一刻都在保护别人。」'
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
      state.bossRedeemStep++;
      state.merit += 30; state.mercy += 30;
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
      <p style='font-size:13px;color:#dfd4be;margin:0 0 10px'>亲手画下最后一道渡魂金符，迎来青禾大厦 4 层的日出！</p>
      <div class='talisman-board'>
        <div class='talisman-paper'><canvas id='fTalCv' width='250' height='340'></canvas></div>
        <div class='tal-progress'><i id='fTalPr'></i></div>
        <div style='display:flex;gap:10px;justify-content:center'>
          <button class='btn tao' id='fTalGo' style='padding:8px 20px;display:none'>☀️ 敕令成符 · 送她入晨光！</button>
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
    function finishLotus(boss) {
      if (done) return; done = true;
      closeSubModal();
      triggerSunriseEnding(boss);
    }
  }

  function triggerSunriseEnding(boss) {
    state.purified = true; state.ending = 'true_redeem';
    boss.dead = true; boss.softened = true; boss.redeem = 100;
    ghostOrbs.forEach(o => scene.remove(o.mesh)); ghostOrbs = [];
    openDoor('boss_door');
    if (window.SFX) { SFX.stopAll(); SFX.purify(); SFX.bell(); }

    // 实时 3D 破晓日出演出！！整座漆黑 3D 办公楼瞬间沐浴在温暖耀眼的清晨金光中！
    scene.background.setHex(0xf5d69b);
    scene.fog = new THREE.FogExp2(0xf5d69b, .022);
    ambientLight.color.setHex(0xffe7b8); ambientLight.intensity = 1.65;
    hemiLight.color.setHex(0xfff4d4); hemiLight.intensity = 1.1;
    world.lights.forEach(l => { l.light.color.setHex(0xfff0c8); l.light.intensity = 1.1; l.tube.material.color.setHex(0xfff5d6); });
    spawnBurstParticles(boss.grp.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffe484, 55);
    $('#fpsBossBar').classList.remove('show');
    $('#fpsBlood').classList.remove('pulse'); $('#fpsBlood').style.opacity = 0;

    say('☀️ 金莲绽放，朝阳照透 4 层玻璃！李慧敏微笑着向你深深一礼：“谢谢道长……原来准点下班看日出，这么暖和。”', 'mercy', 7000);
    if (window.SFX) SFX.speak('谢谢道长，原来准点下班看日出，这么暖和。', { rate: .9, pitch: 1.12, volume: .85 });
    // 女鬼缓缓升起化光消散
    let fade = 1;
    const fIv = setInterval(() => {
      fade -= .03;
      boss.grp.position.y += .045;
      boss.mat.opacity = Math.max(0, fade);
      if (fade <= 0) {
        clearInterval(fIv); boss.grp.visible = false;
        showFinalReportModal(true);
      }
    }, 65);
    updateObjectiveUI();
    if (window.onDaoshiPurified) window.onDaoshiPurified({ merit: state.merit, daoName: state.daoName }, false);
  }

  function openBossZeroHpChoice(g) {
    paused = true; releasePointer();
    $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel'>
      <h3>☯️ 怨气已尽散 · 道长请定夺</h3>
      <p style='font-size:14.5px;line-height:1.85;color:#e4dac7'>李慧敏浑身煞气已被你彻底击溃，无力地跪倒在 404 面试间中央：“道长好道法……你是要彻底打散我，还是听我说完最后几句话？”</p>
      <div class='st-choices'>
        <button class='st-choice mercy' id='zRedeem'><span>🌟 收剑摇铃，以道感化她（迎来 3D 破晓真结局 · 推荐）</span></button>
        <button class='st-choice' id='zSlay' style='border-color:#d9534f'><span>⚡ 毫不留情，五雷彻底诛灭（除魔支线结局）</span></button>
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
        <p style='text-align:center;font-size:13.5px;opacity:.85'>${isTrue ? '真结局：你在全 3D 黑暗办公楼中破除三枚镇魂钉、救醒陈一诺，并最终以清心渡魂铃感化李慧敏披光下班！' : '你以雷法彻底打散了 0404 怨灵，救出了陈一诺，但没能以道感化她生前的执念。'}</p>
        <div style='background:${isTrue ? '#fcf5e2' : 'rgba(255,255,255,.06)'};border:1px dashed #c9922c;border-radius:10px;padding:13px 16px;font-size:13.5px;line-height:1.9;margin:14px 0'>
          <div><b>道长法号：</b>${esc(state.daoName)}　|　<b>探索耗时：</b>${fmtTime(state.elapsed)}</div>
          <div><b>收集证物：</b>${state.clues.length} / 14　|　<b>记忆残影：</b>${state.memoriesSeen} / 3　|　<b>镇魂钉：</b>${state.nailsPulled} / 3</div>
          <div><b>累计功德：</b>${state.merit}　|　<b>慈悲共鸣：</b>${state.mercy}</div>
        </div>
        <div style='display:flex;gap:12px;justify-content:center;flex-wrap:wrap'>
          <button class='btn tao' id='finBackSite' style='padding:10px 22px'>${isTrue ? '☀️ 返回已净化的「大厂直聘·阳气版」' : '返回招聘网页'}</button>
          <button class='btn mercy' id='finReplay' style='padding:10px 18px'>🔄 重新开始 3D 夜探</button>
        </div>
      </div>
    </div>`;
    $('#finBackSite').onclick = () => closeGame(isTrue);
    $('#finReplay').onclick = () => { closeSubModal(); restartGame(); };
  }

  /* ---------- 主循环：物理移动 + 手电闪烁 + 恐怖导演 + 3D 幽灵 AI + 战斗 ---------- */
  let lastT = 0;
  function tick(now) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - lastT) / 1000 || .016);
    lastT = now;

    if (!paused) {
      state.elapsed += dt;
      updatePlayer(dt, now);
      updateDoors(dt);
      updateLightsAndHorror(dt, now);
      updateProjectilesAndOrbs(dt, now);
      updateGhostsAI(dt, now);
      updateParticles(dt);
      updateViewmodel(dt);
      updateHUD(now);
    }
    renderer.render(scene, camera);
  }

  function updatePlayer(dt, now) {
    // 键盘辅助转向（兼容无鼠标锁操作）
    if (keys['arrowleft']) player.yaw += 1.9 * dt;
    if (keys['arrowright']) player.yaw -= 1.9 * dt;
    if (keys['arrowup']) player.pitch = Math.min(1.0, player.pitch + 1.4 * dt);
    if (keys['arrowdown']) player.pitch = Math.max(-1.0, player.pitch - 1.4 * dt);

    let mx = 0, mz = 0;
    if (keys['w']) mz -= 1;
    if (keys['s']) mz += 1;
    if (keys['a']) mx -= 1;
    if (keys['d']) mx += 1;
    const moving = mx !== 0 || mz !== 0;
    const sprinting = moving && keys['shift'] && player.stamina > 5;
    if (sprinting) player.stamina = Math.max(0, player.stamina - 24 * dt);
    else player.stamina = Math.min(100, player.stamina + 16 * dt);
    player.mp = Math.min(100, player.mp + 5.5 * dt);

    if (moving) {
      const len = Math.hypot(mx, mz); mx /= len; mz /= len;
      const spd = sprinting ? 6.2 : 3.7;
      const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
      const vx = (mx * cos + mz * sin) * spd * dt;
      const vz = (-mx * sin + mz * cos) * spd * dt;
      if (!collidesAt(player.x + vx, player.z)) player.x += vx;
      if (!collidesAt(player.x, player.z + vz)) player.z += vz;

      stepAcc += dt * (sprinting ? 10.5 : 6.8);
      if (stepAcc > Math.PI) { stepAcc -= Math.PI; if (window.SFX) SFX.footstep(sprinting); }
      player.y = 1.65 + Math.sin(stepAcc * 2) * (sprinting ? .085 : .048);
    } else {
      player.y += (1.65 - player.y) * 8 * dt;
    }

    // 屏幕震动衰减
    shakeAmp = Math.max(0, shakeAmp - dt * .55);
    const sx = (Math.random() - .5) * shakeAmp, sy = (Math.random() - .5) * shakeAmp;
    camera.position.set(player.x + sx, player.y + sy, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // 触发走廊尽头凝视惊吓（Hallway Peek Scare）
    if (world.peekGhost && world.peekGhost.visible && !state.hallwayPeekDone) {
      const dist = Math.hypot(world.peekGhost.position.x - player.x, world.peekGhost.position.z - player.z);
      if (dist < 11.5) {
        state.hallwayPeekDone = true;
        if (window.SFX) SFX.scareSting();
        blackoutUntil = now + 520;
        say('👻 走廊尽头站着一个白惨惨的身影死死盯着你……灯一闪，她瞬间消失了！！', 'ghost', 4500);
        setTimeout(() => { if (world.peekGhost) world.peekGhost.visible = false; }, 520);
      }
    }

    // 检查是否步入 404 玻璃面试间触发终极 Boss 战！
    if (state.doorBossOpen && !state.bossStarted && player.x > 17.8 * world.CELL && player.z < 9.8 * world.CELL) {
      state.bossStarted = true;
      closeDoor('boss_door'); // 身后大门轰然反锁！
      // 遣散走廊追猎分身，专心决战面试间真身
      const hunter = ghosts.find(g => g.id === 'g_hunter');
      if (hunter) { hunter.active = false; hunter.grp.visible = false; }
      if (window.SFX) { SFX.scareSting(); SFX.droneOn(1.1); }
      scene.fog.color.setHex(0x190307); scene.background.setHex(0x190307);
      const boss = ghosts.find(g => g.id === 'g_boss');
      if (boss) {
        boss.active = true; boss.grp.visible = true;
        boss.redeem = Math.min(35, state.memoriesSeen * 10);
        activeBoss = boss;
      }
      $('#fpsBossBar').classList.add('show');
      say('🚪 “砰——！”身后 404 玻璃门死死反锁！血雾中红衣怨灵李慧敏现身：“道士，今天你签也得签，不签也得签！！”', 'ghost', 6200);
      updateObjectiveUI();
    }
  }

  function updateDoors(dt) {
    Object.values(world.doors).forEach(d => {
      const targetX = d.isOpen && !d.vertical ? d.closedX + world.CELL * .95 : d.closedX;
      const targetZ = d.isOpen && d.vertical ? d.closedZ + world.CELL * .95 : d.closedZ;
      d.mesh.position.x += (targetX - d.mesh.position.x) * 6 * dt;
      d.mesh.position.z += (targetZ - d.mesh.position.z) * 6 * dt;
    });
    // 道具轻微旋转悬浮
    world.interactables.forEach(it => {
      if (it.done) return;
      if (it.floatMesh) it.floatMesh.rotation.y += 2.2 * dt;
      if (it.kind === 'nail') it.mesh.rotation.y += 1.6 * dt;
    });
    chainPillars.forEach(cp => { cp.ring.rotation.z += 2.5 * dt; });
  }

  function updateLightsAndHorror(dt, now) {
    if (state.purified) return;
    // 找最近的活跃敌对鬼距离，决定手电筒狂闪与心跳频率！
    let nearestDist = 99, nearestGhost = null;
    ghosts.forEach(g => {
      if (!g.active || g.dead || g.softened) return;
      const d = Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z);
      if (d < nearestDist) { nearestDist = d; nearestGhost = g; }
    });

    const isBlackout = now < blackoutUntil;
    if (isBlackout) {
      flashlight.intensity = Math.random() < .18 ? .8 : 0;
    } else if (nearestDist < 9.5) {
      // 鬼越近，手电筒越狂闪、滋滋电流声！
      const flick = Math.random() < (.12 + (9.5 - nearestDist) * .045);
      flashlight.intensity = flick ? .25 : 3.2;
      if (flick && Math.random() < .12 && window.SFX) SFX.flickerBuzz();
    } else {
      flashlight.intensity = 3.2 + Math.sin(now * .005) * .12;
    }

    // 走廊天花板灯管随机抽搐闪烁
    world.lights.forEach(l => {
      l.phase += dt * 7;
      if (isBlackout) { l.light.intensity = 0; l.tube.material.color.setHex(0x111111); return; }
      const fl = Math.random() < l.flicker * .08 ? .04 : l.base + Math.sin(l.phase) * .06;
      l.light.intensity = fl;
      l.tube.material.color.setHex(fl < .1 ? 0x1a1a1a : l.color);
    });

    // 探索期间的随机环境惊吓导演（耳畔低语 + 短暂灯闪）
    scareCooldown -= dt;
    if (state.doorMainOpen && !state.bossStarted && scareCooldown <= 0 && nearestDist > 9) {
      scareCooldown = 24 + Math.random() * 18;
      const pan = Math.random() < .5 ? -.9 : .9;
      if (window.SFX) { SFX.ghostGroan(pan, .22); SFX.flickerBuzz(); }
      blackoutUntil = now + 260;
      say(Math.random() < .5 ? '（黑暗深处传来微弱哭声……似乎有人在轻轻敲击玻璃）' : '（耳侧掠过一阵阴冷呼吸：“……别坐靠窗第四把椅子……”）', 'ghost', 3600);
    }

    // 心脏狂跳 & 屏幕边缘血雾脉动
    const blood = $('#fpsBlood');
    if (nearestDist < 11) {
      blood.classList.add('pulse');
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        heartbeatTimer = Math.max(.34, nearestDist * .085);
        if (window.SFX) SFX.knock(1, .15, Math.min(.75, .25 + (11 - nearestDist) * .05));
      }
    } else {
      blood.classList.remove('pulse');
      blood.style.opacity = Math.max(0, (100 - player.yang) / 140);
    }

    // 罗盘指针实时指向最近的鬼（或最近的未拔镇魂钉！）
    let compTarget = nearestGhost ? { x: nearestGhost.grp.position.x, z: nearestGhost.grp.position.z, danger: true } : null;
    if (!compTarget) {
      const nextNail = world.interactables.find(it => !it.done && it.kind === 'nail');
      if (nextNail) compTarget = { x: nextNail.x, z: nextNail.z, danger: false };
    }
    const comp = $('#fpsCompass'), needle = $('#fpsNeedle'), ctxt = $('#fpsCompTxt');
    if (compTarget) {
      const worldAngle = Math.atan2(compTarget.x - player.x, -(compTarget.z - player.z));
      const relDeg = (worldAngle + player.yaw) * 180 / Math.PI + (compTarget.danger && nearestDist < 8 ? (Math.random() - .5) * 32 : 0);
      needle.style.transform = `rotate(${relDeg}deg)`;
      comp.classList.toggle('danger', compTarget.danger && nearestDist < 10);
      ctxt.textContent = compTarget.danger ? (nearestDist < 6 ? '⚠️ 就在身旁!!' : `阴煞 ${Math.round(nearestDist)}m`) : '指向：镇魂钉';
    } else {
      comp.classList.remove('danger');
      ctxt.textContent = '前往404面试间';
    }
  }

  function updateProjectilesAndOrbs(dt, now) {
    // 我方飞符
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.grp.position.addScaledVector(p.vel, dt);
      p.grp.rotation.z += 12 * dt;
      let remove = p.life <= 0 || collidesAt(p.grp.position.x, p.grp.position.z, .15);
      // 命中执念柱
      for (let k = chainPillars.length - 1; k >= 0 && !remove; k--) {
        if (chainPillars[k].grp.position.distanceTo(p.grp.position) < 1.2) {
          damageChainPillar(k, 38); remove = true;
        }
      }
      // 命中 3D 幽灵
      for (let k = 0; k < ghosts.length && !remove; k++) {
        const g = ghosts[k];
        if (!g.active || g.dead) continue;
        if (Math.hypot(g.grp.position.x - p.grp.position.x, g.grp.position.z - p.grp.position.z) < 1.15) {
          damageGhost(g, 24, 'tal'); remove = true;
        }
      }
      if (remove) {
        spawnBurstParticles(p.grp.position, 0xffd24d, 10);
        scene.remove(p.grp); projectiles.splice(i, 1);
      }
    }

    // 敌方 3D 血色怨念火球
    const pPos = new THREE.Vector3(player.x, 1.35, player.z);
    for (let i = ghostOrbs.length - 1; i >= 0; i--) {
      const o = ghostOrbs[i];
      o.life -= dt;
      o.mesh.position.addScaledVector(o.vel, dt);
      let rem = o.life <= 0 || collidesAt(o.mesh.position.x, o.mesh.position.z, .12);
      if (!rem && o.mesh.position.distanceTo(pPos) < .95) {
        rem = true;
        hurtPlayer(o.dmg || 12, '血色怨念球');
      }
      if (rem) { scene.remove(o.mesh); ghostOrbs.splice(i, 1); }
    }
  }

  function hurtPlayer(dmg, src, jumpscare = false) {
    if (performance.now() < player.shieldUntil) {
      if (window.SFX) SFX.shield();
      player.mp = Math.min(100, player.mp + 20);
      say('☯️ 护体金光完美挡下袭击并反震回灵 +20！', 'mercy', 2400);
      return true;
    }
    player.yang = Math.max(0, player.yang - dmg);
    shakeAmp = Math.max(shakeAmp, .16);
    if (jumpscare) triggerJumpscare(760);
    else { if (window.SFX) SFX.staticBurst(.3, .35); flashScreen('#8c0008', .5, 220); }

    if (player.yang <= 0) {
      paused = true; releasePointer();
      $('#fpsModalHost').innerHTML = `<div class='fps-overlay'><div class='fps-panel' style='text-align:center'>
        <h3 style='color:#ff6b6b'>💀 护体阳气耗尽 · 被拖入 0404 黑夜</h3>
        <p style='font-size:14px;color:#d6cbb8;line-height:1.8'>“道长，你的血好冷啊……不如留下陪我值夜班吧？”<br>（不会丢失任何证物与已拔镇魂钉进度！善用 Shift 闪避、左键斩血球、C 护体金光格挡扑杀！）</p>
        <button class='btn tao' id='fpsRespawn' style='padding:10px 24px'>☯️ 重聚阳气，就地再战！</button>
      </div></div>`;
      $('#fpsRespawn').onclick = () => {
        player.yang = 100; player.mp = 100;
        // 退回安全距离
        ghosts.forEach(g => {
          if (g.active && !g.dead && Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z) < 5) {
            g.grp.position.set(g.homeX, 0, g.homeZ); g.lungeState = 0;
          }
        });
        ghostOrbs.forEach(o => scene.remove(o.mesh)); ghostOrbs = [];
        closeSubModal();
      };
    }
    return false;
  }

  function updateGhostsAI(dt, now) {
    ghosts.forEach(g => {
      if (!g.active || g.dead) return;
      const dx = player.x - g.grp.position.x, dz = player.z - g.grp.position.z;
      const dist = Math.hypot(dx, dz) || .001;
      // 计算相对玩家左右耳的立体声声像 pan (-1左 ~ +1右)
      const rightX = Math.cos(player.yaw), rightZ = -Math.sin(player.yaw);
      const pan = Math.max(-1, Math.min(1, (dx / dist) * rightX + (dz / dist) * rightZ));

      // 虚弱感化阶段：停止追杀，漂浮哭泣等待按 F
      if (g.softened) {
        g.grp.position.y = Math.sin(now * .003) * .08;
        return;
      }
      if (now < g.stunUntil) {
        g.sp.material.color.setHex(0xffe07d);
        return;
      } else {
        g.sp.material.color.setHex(g.lungeState === 1 ? 0xff4444 : 0xffffff);
      }

      // 恐怖音效（立体声脚步与背后低语）
      g.stepTimer -= dt;
      if (g.stepTimer <= 0 && dist < 15) {
        g.stepTimer = g.lungeState === 2 ? .22 : .56;
        if (window.SFX) SFX.ghostStep(pan, Math.min(.38, .08 + (15 - dist) * .02));
      }
      g.groanTimer -= dt;
      if (g.groanTimer <= 0 && dist < 14) {
        g.groanTimer = 5.5 + Math.random() * 4.5;
        if (window.SFX) SFX.ghostGroan(pan, .25);
      }

      // 仅在感应范围内行动（boss/hunter 全场追踪）
      const aggroRange = (g.kind === 'boss' || g.kind === 'hunter') ? 45 : 13;
      if (dist > aggroRange) return;

      // 蓄力突脸扑杀逻辑（Boss 与 Hunter 专属超吓人机制！）
      if (g.kind === 'boss' && g.lungeState === 0 && !g.softened && dist > 3.5 && Math.random() < dt * .09) {
        // 终极恐怖：熄灯 0.5 秒闪现到玩家盲区身后！
        const back = getForwardVec().multiplyScalar(-4.2);
        const bx = player.x + back.x, bz = player.z + back.z;
        if (bx > 18.2 * world.CELL && bx < 23.2 * world.CELL && bz > 1.2 * world.CELL && bz < 9.2 * world.CELL && !collidesAt(bx, bz, .45)) {
          blackoutUntil = now + 450;
          g.grp.position.set(bx, 0, bz);
          if (window.SFX) SFX.ghostGroan(Math.random() < .5 ? -.8 : .8, .44);
          say('👻 灯光骤灭！背后传来冰冷耳语：“你在看哪里呀……道长？回头！”', 'ghost', 2800);
        }
      }
      if ((g.kind === 'boss' || g.kind === 'hunter') && g.lungeState === 0 && dist < 11 && dist > 3.2 && g.atkCd <= 0) {
        g.lungeState = 1; g.lungeTimer = 1.05; g.atkCd = 5.2;
        if (window.SFX) SFX.scareSting();
        say('⚠️ 警告！女鬼发出尖啸正在蓄力高速扑脸！快侧移闪避、挥剑打断或按【C 护体金光】！', 'ghost', 2200);
        return;
      }
      if (g.lungeState === 1) {
        g.lungeTimer -= dt;
        g.grp.position.y = Math.sin(now * .04) * .09;
        if (g.lungeTimer <= 0) {
          g.lungeState = 2; g.lungeTimer = .85;
          g.lungeDir.set(dx / dist, 0, dz / dist);
        }
        return;
      }
      if (g.lungeState === 2) {
        g.lungeTimer -= dt;
        const spd = 11.2;
        const nx = g.grp.position.x + g.lungeDir.x * spd * dt;
        const nz = g.grp.position.z + g.lungeDir.z * spd * dt;
        if (!collidesAt(nx, nz, .36)) { g.grp.position.x = nx; g.grp.position.z = nz; }
        else g.lungeState = 0;
        if (Math.hypot(player.x - g.grp.position.x, player.z - g.grp.position.z) < 1.75) {
          g.lungeState = 0;
          const parried = hurtPlayer(24, '女鬼贴脸扑杀', true);
          if (parried) { g.stunUntil = now + 2200; damageGhost(g, 16, 'sword'); }
          else {
            // 扑完瞬移拉开避免死循环贴身
            g.grp.position.x -= g.lungeDir.x * 3.5; g.grp.position.z -= g.lungeDir.z * 3.5;
          }
        }
        if (g.lungeTimer <= 0) g.lungeState = 0;
        return;
      }

      // 常规 3D 追击走位（带左右诡异飘移绕侧！）
      g.atkCd = Math.max(0, g.atkCd - dt);
      const strafe = Math.sin(now * .0022 + g.homeX) * .55;
      const mx = (dx / dist + (-dz / dist) * strafe) * g.speed * dt;
      const mz = (dz / dist + (dx / dist) * strafe) * g.speed * dt;
      if (dist > 1.75) {
        if (!collidesAt(g.grp.position.x + mx, g.grp.position.z, .38)) g.grp.position.x += mx;
        if (!collidesAt(g.grp.position.x, g.grp.position.z + mz, .38)) g.grp.position.z += mz;
      } else if (g.atkCd <= 0) {
        g.atkCd = 2.0;
        hurtPlayer(g.kind === 'rescue' ? 10 : 18, g.name, g.kind !== 'rescue');
      }

      // 远程发射 3D 血色怨念火球（可 WASD 走位闪避或左键桃木剑劈碎！）
      g.orbCd -= dt;
      if (g.orbCd <= 0 && dist < 14 && dist > 3.2) {
        g.orbCd = g.kind === 'boss' ? 2.4 : 3.4;
        const orbMesh = new THREE.Mesh(
          new THREE.SphereGeometry(.22, 10, 10),
          new THREE.MeshBasicMaterial({ color: g.kind === 'rescue' ? 0x38e5c5 : 0xff2432 })
        );
        const ol = new THREE.PointLight(g.kind === 'rescue' ? 0x38e5c5 : 0xff1e2a, 1.5, 5);
        orbMesh.add(ol);
        orbMesh.position.set(g.grp.position.x, 1.4, g.grp.position.z);
        scene.add(orbMesh);
        const vel = new THREE.Vector3(player.x - g.grp.position.x, -.05, player.z - g.grp.position.z).normalize().multiplyScalar(g.kind === 'boss' ? 7.8 : 6.2);
        ghostOrbs.push({ mesh: orbMesh, vel, life: 3.0, dmg: g.kind === 'rescue' ? 9 : 13 });
      }
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 4.2 * dt;
      p.mesh.scale.setScalar(Math.max(.01, p.life));
      if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
    }
  }

  function updateViewmodel(dt) {
    if (!vm) return;
    // 桃木剑挥斩动画
    if (swordAnim > 0) {
      swordAnim = Math.max(0, swordAnim - dt * 4.2);
      const a = Math.sin(swordAnim * Math.PI);
      vm.sword.position.set(.44 - a * .48, -.34 + a * .18, -.66 - a * .22);
      vm.sword.rotation.set(.18 - a * 1.15, -.32 + a * 1.1, .12 + a * .85);
    } else {
      vm.sword.position.set(.44, -.34 + Math.sin(stepAcc * 2) * .02, -.66);
      vm.sword.rotation.set(.18, -.32, .12);
    }
    // 左手铜铃/飞符动画
    if (bellAnim > 0) {
      bellAnim = Math.max(0, bellAnim - dt * 2.5);
      vm.left.position.set(-.34, -.24 + Math.sin(bellAnim * Math.PI) * .12, -.56);
      vm.left.rotation.z = Math.sin(bellAnim * Math.PI * 6) * .45;
    } else if (leftAnim > 0) {
      leftAnim = Math.max(0, leftAnim - dt * 4.0);
      vm.left.position.set(-.42 + Math.sin(leftAnim * Math.PI) * .25, -.32, -.62 - Math.sin(leftAnim * Math.PI) * .22);
      vm.left.rotation.z = -.1;
    } else {
      vm.left.position.set(-.42, -.36 - Math.sin(stepAcc * 2) * .018, -.62);
      vm.left.rotation.z = -.1;
    }
  }

  function updateHUD(now) {
    $('#fpsYg').style.width = player.yang + '%';
    $('#fpsMp').style.width = player.mp + '%';
    $('#fpsSt').style.width = player.stamina + '%';
    [['fsk1', 'sword', 0], ['fsk2', 'tal', 20], ['fsk3', 'thunder', 32], ['fsk4', 'bell', 15], ['fsk5', 'shield', 15]].forEach(([id, k, cost]) => {
      const el = $('#' + id);
      if (el) el.classList.toggle('cd', now < player.cd[k] || player.mp < cost);
    });
    // 交互提示
    const near = findNearestInteract();
    const box = $('#fpsInteract'), cr = $('#fpsCross');
    if (near) {
      $('#fpsInteractTxt').textContent = near.label;
      box.classList.add('show'); cr.classList.add('interact');
    } else {
      box.classList.remove('show'); cr.classList.remove('interact');
    }
    // 更新 Boss 血条（仅激活 Boss 或追猎者出现时显示）
    const shown = activeBoss && !activeBoss.dead ? activeBoss : ghosts.find(g => g.active && !g.dead && (g.kind === 'hunter' || g.kind === 'rescue') && Math.hypot(g.grp.position.x - player.x, g.grp.position.z - player.z) < 16);
    const bar = $('#fpsBossBar');
    if (shown) {
      bar.classList.add('show');
      $('#fpsBossName').textContent = '👻 ' + shown.name;
      $('#fpsBossTag').textContent = shown.softened ? '✨ 怨气已破！快按 F 感化！' : (shown.kind === 'rescue' ? `生魂唤醒 ${Math.round(shown.redeem)}%` : (chainPillars.length ? `护盾中（剩 ${chainPillars.length} 根执念柱）` : `HP ${Math.round(shown.hp)}/${shown.maxHp}`));
      $('#fpsBossHp').style.width = (shown.hp / shown.maxHp * 100) + '%';
      $('#fpsBossRd').style.width = shown.redeem + '%';
    } else {
      bar.classList.remove('show');
    }
  }

  function restartGame() {
    cleanupEngine();
    state = freshState();
    initThree();
    updateObjectiveUI();
    running = true; paused = false; lastT = performance.now();
    tick(lastT);
  }

  function cleanupEngine() {
    running = false; cancelAnimationFrame(rafId);
    releasePointer();
    if (onKeyDownRef) document.removeEventListener('keydown', onKeyDownRef);
    if (onKeyUpRef) document.removeEventListener('keyup', onKeyUpRef);
    if (onMouseMoveRef) document.removeEventListener('mousemove', onMouseMoveRef);
    if (onResizeRef) window.removeEventListener('resize', onResizeRef);
    if (onPtrLockRef) document.removeEventListener('pointerlockchange', onPtrLockRef);
    if (renderer) { renderer.dispose(); renderer = null; }
  }

  function openGame() {
    ensureRoot();
    root.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (!renderer) {
      state = freshState();
      initThree();
      updateObjectiveUI();
      running = true; lastT = performance.now();
      tick(lastT);
      showPauseMenu(true);
    } else {
      showPauseMenu(false);
    }
  }

  function closeGame(purifiedJump = false) {
    paused = true; releasePointer();
    if (window.SFX) SFX.stopAll();
    if (root) root.classList.remove('open');
    document.body.style.overflow = '';
    if (purifiedJump && window.onDaoshiPurified) window.onDaoshiPurified({ merit: state.merit, daoName: state.daoName }, true);
  }

  // 暴露给自动测试/调试的只读句柄
  return {
    open: openGame,
    close: closeGame,
    getDebug: () => ({ state, player, ghosts, chainPillars, doors: world && world.doors }),
    // 供外部触发技能或交互测试
    actions: { castSword, castTalisman, castThunder, castBell, castShield, tryInteract, openDoor }
  };
})();
