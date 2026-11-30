/* 《青禾夜谈 · 0404 渡魂录》A+B 写实 3D PBR 恐怖办公楼世界 + 体积光 + 环境叙事 + 写实 Boss 实体构建器 */
window.FPS_WORLD = (() => {
  const CELL = 2.6;
  const WALL_H = 3.7;

  // 25列 x 32行（南部户外雨夜大门 → 1F大堂与电梯 → 4F中式冥婚纸廊、运营中心0404、机房暗间、404玻璃面试间）
  const MAP_ROWS = [
    '#########################', // 0
    '#....#...........#......#', // 1
    '#....#...........#......#', // 2
    '##S###..C..4..C..#......#', // 3
    '#....#...........#......#', // 4
    '#K..K#..C.....C..#......#', // 5
    '#....#...........#......#', // 6
    '#K..K#...........B......#', // 7
    '#....#..C.....C..#......#', // 8
    '#....#...........#......#', // 9
    '###.###..##.##..#########', // 10
    '#.....#.........#.......#', // 11
    '#.......................#', // 12
    '#.....#.........#.......#', // 13
    '#.....####...####.#.....#', // 14
    '##########VVV############', // 15
    '#########################', // 16
    '#.........#.#...........#', // 17
    '#.........#.#...........#', // 18
    '#.....C.........C.......#', // 19
    '#.......................#', // 20
    '#...#...............#...#', // 21
    '#.......................#', // 22
    '###########G#############', // 23
    'O.......................O', // 24
    'O.......................O', // 25
    'O....T...........W......O', // 26
    'O.......................O', // 27
    'O.......................O', // 28
    'O..........E............O', // 29
    'O.......................O', // 30
    'OOOOOOOOOOOOOOOOOOOOOOOOO'  // 31
  ];

  function makeCanvasTex(w, h, fn, rx = 1, ry = 1) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    fn(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    return t;
  }

  function createTextures() {
    const loader = new THREE.TextureLoader();
    const loadTex = (path, rx = 1, ry = 1, isSRGB = true) => {
      const t = loader.load('assets/' + path);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      if (isSRGB) t.encoding = THREE.sRGBEncoding;
      return t;
    };

    const wallReal = loadTex('tex_wall_real.jpg', 1, 1, true);
    const wallBump = loadTex('tex_wall_bump.jpg', 1, 1, false);
    const floorReal = loadTex('tex_floor_real.jpg', 20, 26, true);
    const floorBump = loadTex('tex_floor_bump.jpg', 20, 26, false);
    const funeralWall = loadTex('tex_funeral_wall.jpg', 1, 1, true);
    const funeralBump = loadTex('tex_funeral_bump.jpg', 1, 1, false);

    const signTex = makeCanvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#0e0507'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c4181e'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8);
      c.shadowColor = '#ff2222'; c.shadowBlur = 18;
      c.fillStyle = '#ff3838'; c.font = 'bold 50px SimSun,serif'; c.textAlign = 'center';
      c.fillText('青 禾 安 全 大 厦', w / 2, 64);
      c.shadowBlur = 6; c.fillStyle = '#f5cb73'; c.font = 'bold 21px sans-serif';
      c.fillText('夜间安全运营急招 44K · 今晚 00:00 入职终面', w / 2, 102);
    });
    signTex.encoding = THREE.sRGBEncoding;

    const serverTex = makeCanvasTex(256, 512, (c, w, h) => {
      c.fillStyle = '#0b0e14'; c.fillRect(0, 0, w, h);
      for (let y = 16; y < h - 16; y += 36) {
        c.fillStyle = '#151b24'; c.fillRect(14, y, w - 28, 26);
        c.fillStyle = '#0a0d12'; c.fillRect(72, y + 6, w - 96, 14);
        c.fillStyle = y % 72 === 16 ? '#ff2424' : '#24d8ff'; c.fillRect(24, y + 9, 10, 8);
        c.fillStyle = '#47ff9c'; c.fillRect(42, y + 9, 7, 8);
      }
    });
    serverTex.encoding = THREE.sRGBEncoding;

    const screenBlueTex = makeCanvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#04121d'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#20c4e8'; c.font = '13px monospace'; c.fillText('QINGHE SIEM SOC v4.04', 12, 24);
      c.fillStyle = '#4ef2b8'; for (let i = 0; i < 6; i++) c.fillText(`[04:04:0${i}] ACTIVE :: MONITOR`, 12, 48 + i * 18);
    });
    const screenRedTex = makeCanvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#240307'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ff3838'; c.font = 'bold 16px monospace'; c.fillText('CRITICAL: 0404 阴亲锁魂阵', 14, 34);
      c.font = '13px monospace'; c.fillStyle = '#ff9999';
      c.fillText('RESIGNATION -> DENY ALL', 14, 66);
      c.fillText('PID 0404: 李慧敏 (LOCKED)', 14, 96);
      c.fillText('// 看到快跑 —— LHM', 14, 128);
    });
    const talismanTex = makeCanvasTex(128, 256, (c, w, h) => {
      c.fillStyle = '#f6cc3e'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#9c140c'; c.lineWidth = 7; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#a8130b'; c.font = 'bold 34px SimSun,serif'; c.textAlign = 'center';
      c.fillText('敕令', w / 2, 58); c.font = 'bold 42px SimSun,serif';
      c.fillText('镇', w / 2, 118); c.fillText('魂', w / 2, 170); c.fillText('符', w / 2, 222);
    });
    talismanTex.encoding = THREE.sRGBEncoding;

    const bannerTex = makeCanvasTex(128, 384, (c, w, h) => {
      c.fillStyle = '#dcd5c4'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#38342e'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#1b1916'; c.font = 'bold 42px SimSun,serif'; c.textAlign = 'center';
      ['引', '魂', '归', '位', '莫', '回', '头'].forEach((ch, i) => c.fillText(ch, w / 2, 56 + i * 48));
    });
    bannerTex.encoding = THREE.sRGBEncoding;

    const resumeTex = makeCanvasTex(128, 160, (c, w, h) => {
      c.fillStyle = '#d8d2c4'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#333'; c.font = 'bold 16px sans-serif'; c.fillText('求职简历', 28, 28);
      c.fillStyle = '#666'; for (let y = 44; y < 140; y += 14) c.fillRect(16, y, 92, 5);
      c.fillStyle = 'rgba(135,12,18,.55)'; c.beginPath(); c.arc(88, 115, 22, 0, Math.PI * 2); c.fill();
    });

    const ceilTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#090b0f'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#040508'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8);
    }, 26, 24);

    return {
      wallReal, wallBump, floorReal, floorBump, funeralWall, funeralBump,
      signTex, serverTex, screenBlueTex, screenRedTex, talismanTex, bannerTex, resumeTex, ceilTex,
      bossGuard: loadTex('boss_guard.png', 1, 1, true),
      bossBride: loadTex('boss_bride.png', 1, 1, true),
      bossPriest: loadTex('boss_priest.png', 1, 1, true),
      bossLi: loadTex('boss_li.png', 1, 1, true),
      npcChen: loadTex('npc_chen.png', 1, 1, true),
      liPeace: loadTex('cg_li_peace.jpg', 1, 1, true)
    };
  }

  function gridToWorld(gx, gz) { return { x: gx * CELL, z: gz * CELL }; }

  /* ---------- 高写实动态受光 3D 立体幽灵实体（彻底取代方块积木！） ---------- */
  function createPhotorealGhost(type, tex) {
    const root = new THREE.Group();
    const mapByType = {
      guard: { map: tex.bossGuard, w: 1.05, h: 2.38, glow: 0x45ff98 },
      paper: { map: tex.bossBride, w: 1.12, h: 2.28, glow: 0xff2233 },
      minion: { map: tex.bossBride, w: .72, h: 1.52, glow: 0xff3b3b },
      chen: { map: tex.npcChen, w: .86, h: 2.15, glow: 0x3ee8c4 },
      priest: { map: tex.bossPriest, w: 1.24, h: 2.42, glow: 0xc22bff },
      boss: { map: tex.bossLi, w: 1.12, h: 2.45, glow: 0xff1624 }
    };
    const spec = mapByType[type] || mapByType.boss;

    // 躯干容器（支持 3D 倾身扑杀、歪头抽搐、呼吸浮动与鞠躬动画！）
    const torsoGrp = new THREE.Group();
    torsoGrp.position.y = 0;
    root.add(torsoGrp);

    // 双面动态受光 PBR 写实人物平面（真实响应你的 3D 手电筒与闪烁红灯，带轮廓微发光！）
    const bodyMat = new THREE.MeshStandardMaterial({
      map: spec.map,
      transparent: true,
      alphaTest: .3,
      roughness: .72,
      metalness: .04,
      emissive: new THREE.Color(spec.glow),
      emissiveIntensity: .035,
      side: THREE.DoubleSide
    });
    const figureMesh = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), bodyMat);
    figureMesh.position.y = spec.h / 2 + (type === 'boss' ? .12 : 0);
    torsoGrp.add(figureMesh);

    // 脚下柔和幽暗投影圆环（去掉死板几何套环，保留真实地面压迫光影）
    const mistRing = new THREE.Mesh(
      new THREE.CircleGeometry(.68, 24),
      new THREE.MeshBasicMaterial({ color: 0x050203, transparent: true, opacity: .52, side: THREE.DoubleSide })
    );
    mistRing.rotation.x = -Math.PI / 2; mistRing.position.y = .03;
    root.add(mistRing);

    const wisp1 = new THREE.Group(); const wisp2 = new THREE.Group();
    wisp1.material = mistRing.material;
    return { root, torsoGrp, figureMesh, bodyMat, mistRing, wisp1, wisp2, spec };
  }

  function buildWorld(scene) {
    const tex = createTextures();
    const rows = MAP_ROWS.length, cols = MAP_ROWS[0].length;
    const grid = MAP_ROWS.map(r => r.split(''));

    // 真实 PBR 湿冷石砖地板（带凹凸法线 + 潮湿反光 + 接收实时阴影！）
    const floorW = cols * CELL, floorD = rows * CELL;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(floorW, floorD),
      new THREE.MeshStandardMaterial({
        map: tex.floorReal, bumpMap: tex.floorBump, bumpScale: .065,
        roughness: .36, metalness: .24
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(floorW / 2 - CELL / 2, 0, floorD / 2 - CELL / 2);
    floor.receiveShadow = true;
    scene.add(floor);

    const inDepth = 24 * CELL;
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(floorW, inDepth),
      new THREE.MeshStandardMaterial({ map: tex.ceilTex, roughness: .92 })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(floorW / 2 - CELL / 2, WALL_H, inDepth / 2 - CELL / 2);
    scene.add(ceil);

    // 户外高耸青禾大厦外立面 + 血红霓虹招牌
    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(cols * CELL, 14, .4),
      new THREE.MeshStandardMaterial({ map: tex.wallReal, bumpMap: tex.wallBump, bumpScale: .07, color: 0x707c8a, roughness: .75 })
    );
    facade.position.set(12 * CELL, WALL_H + 7, 23 * CELL);
    scene.add(facade);
    const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 2.9), new THREE.MeshBasicMaterial({ map: tex.signTex }));
    signBoard.position.set(11 * CELL, WALL_H + 2.0, 23.28 * CELL);
    scene.add(signBoard);
    const signGlow = new THREE.PointLight(0xff2828, 2.6, 20);
    signGlow.position.set(11 * CELL, WALL_H + 1.8, 24.4 * CELL);
    scene.add(signGlow);

    const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
    const fenceGeo = new THREE.BoxGeometry(CELL, 2.2, CELL);
    const wallMat = new THREE.MeshStandardMaterial({ map: tex.wallReal, bumpMap: tex.wallBump, bumpScale: .085, roughness: .82, metalness: .06 });
    const funeralMat = new THREE.MeshStandardMaterial({ map: tex.funeralWall, bumpMap: tex.funeralBump, bumpScale: .095, roughness: .78 });
    const fenceMat = new THREE.MeshStandardMaterial({ map: tex.wallReal, color: 0x3b414a, roughness: .9 });

    const colliders = [], doors = {}, lights = [], interactables = [], banners = [];
    let dustParticles = null, spawn = { x: 11 * CELL, z: 29 * CELL };

    function addLantern(gx, gz, colorHex, y = 2.95, scale = 1) {
      const p = gridToWorld(gx, gz);
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(.26 * scale, 12, 12), new THREE.MeshBasicMaterial({ color: colorHex }));
      body.scale.set(1, 1.38, 1); grp.add(body);
      const capMat = new THREE.MeshStandardMaterial({ color: 0x1a1410 });
      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(.14, .18, .08, 10), capMat); topCap.position.y = .35; grp.add(topCap);
      const botCap = new THREE.Mesh(new THREE.CylinderGeometry(.16, .12, .08, 10), capMat); botCap.position.y = -.35; grp.add(botCap);
      const pl = new THREE.PointLight(colorHex, 1.45, 10.5, 1.5); grp.add(pl);
      grp.position.set(p.x, y, p.z); scene.add(grp);
      lights.push({ light: pl, tube: body, base: 1.45, color: colorHex, flicker: .24, phase: Math.random() * 10 });
    }

    function addDesk(gx, gz, is0404 = false) {
      const p = gridToWorld(gx, gz);
      const grp = new THREE.Group(); grp.position.set(p.x, 0, p.z);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, .09, .92), new THREE.MeshStandardMaterial({ color: is0404 ? 0x3b1c1c : 0x262b33, roughness: .62, metalness: .15 }));
      top.position.y = .78; top.castShadow = true; top.receiveShadow = true; grp.add(top);
      const legGeo = new THREE.BoxGeometry(.07, .78, .07);
      const legMat = new THREE.MeshStandardMaterial({ color: 0x12151a, metalness: .6 });
      [[-.78, -.38], [.78, -.38], [-.78, .38], [.78, .38]].forEach(([lx, lz]) => { const l = new THREE.Mesh(legGeo, legMat); l.position.set(lx, .39, lz); grp.add(l); });
      const scr = new THREE.Mesh(new THREE.BoxGeometry(.82, .5, .05), new THREE.MeshBasicMaterial({ map: is0404 ? tex.screenRedTex : tex.screenBlueTex }));
      scr.position.set(0, 1.12, -.16); grp.add(scr);
      const scrLight = new THREE.PointLight(is0404 ? 0xff2222 : 0x188cb8, is0404 ? 2.2 : .65, is0404 ? 8.5 : 4.8);
      scrLight.position.set(0, 1.25, .25); grp.add(scrLight);

      // 办公椅（部分倾斜倒地增强恐怖废墟感！）
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(.54, .08, .54), new THREE.MeshStandardMaterial({ color: is0404 ? 0x4a0e12 : 0x1e2228 }));
      seat.position.y = .48; chair.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(.54, .74, .07), new THREE.MeshStandardMaterial({ color: is0404 ? 0x36080b : 0x181b20 }));
      back.position.set(0, .86, .24); chair.add(back);
      chair.position.set(0, 0, .68);
      if (!is0404 && (gx + gz) % 2 === 0) { chair.rotation.z = .85; chair.position.y = .22; } // 踢倒的转椅！
      grp.add(chair);

      scene.add(grp);
      colliders.push({ x: p.x, z: p.z, hw: .92, hd: .55 });
    }

    function addServerRack(gx, gz) {
      const p = gridToWorld(gx, gz);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.7, 1.18), new THREE.MeshStandardMaterial({ map: tex.serverTex, roughness: .42, metalness: .62 }));
      mesh.position.set(p.x, 1.35, p.z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
      colliders.push({ x: p.x, z: p.z, hw: .66, hd: .66 });
    }

    function addDoor(id, gx, gz, vertical, colorHex, label) {
      const p = gridToWorld(gx, gz);
      const geo = vertical ? new THREE.BoxGeometry(.26, WALL_H, CELL) : new THREE.BoxGeometry(CELL, WALL_H, .26);
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: .25, metalness: .6, transparent: true, opacity: .88, emissive: colorHex, emissiveIntensity: .2 });
      const mesh = new THREE.Mesh(geo, mat); mesh.position.set(p.x, WALL_H / 2, p.z); scene.add(mesh);
      const col = { x: p.x, z: p.z, hw: vertical ? .35 : CELL / 2, hd: vertical ? CELL / 2 : .35, active: true, doorId: id };
      colliders.push(col);
      const led = new THREE.PointLight(0xff2020, 1.2, 6); led.position.set(p.x, 2.35, p.z); scene.add(led);
      doors[id] = { id, mesh, closedX: p.x, closedZ: p.z, vertical, isOpen: false, collider: col, label, gx, gz, led };
    }

    for (let z = 0; z < rows; z++) {
      for (let x = 0; x < cols; x++) {
        const ch = grid[z][x], p = gridToWorld(x, z);
        if (ch === '#' || ch === 'V') {
          // 4F 走廊(Row 10-15)及 404 面试间墙面贴中式冥婚囍字纸墙 PBR 材质！
          const isFuneralZone = (z >= 10 && z <= 15) || (x >= 17 && z <= 9);
          const m = new THREE.Mesh(wallGeo, isFuneralZone ? funeralMat : wallMat);
          m.position.set(p.x, WALL_H / 2, p.z); m.receiveShadow = true; scene.add(m);
          colliders.push({ x: p.x, z: p.z, hw: CELL / 2, hd: CELL / 2 });
        } else if (ch === 'O') {
          const m = new THREE.Mesh(fenceGeo, fenceMat); m.position.set(p.x, 1.1, p.z); scene.add(m);
          colliders.push({ x: p.x, z: p.z, hw: CELL / 2, hd: CELL / 2 });
        } else if (ch === 'E') { spawn = { x: p.x, z: p.z }; }
        else if (ch === 'C') addDesk(x, z, false);
        else if (ch === '4') addDesk(x, z, true);
        else if (ch === 'K') addServerRack(x, z);
        else if (ch === 'G') addDoor('front_gate', x, z, false, 0x1a3e44, '青禾大厦正大门（先到左侧签到亭登记入职）');
        else if (ch === 'S') addDoor('chamber_door', x, z, false, 0x3b171b, '北侧恒温暗间铁门（需唤醒机房陈一诺生魂）');
        else if (ch === 'B') addDoor('boss_door', x, z, true, 0x6e1018, '404 玻璃面试间（需破3钉、灭纸扎新娘与判官并救陈一诺）');
        else if (ch === 'T') {
          const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.5, 1.5), wallMat);
          kiosk.position.set(p.x, 1.25, p.z); kiosk.castShadow = true; scene.add(kiosk);
          colliders.push({ x: p.x, z: p.z, hw: 1.0, hd: .85 });
          addLantern(x, z + .7, 0xeae5d2, 2.6, .95);
        } else if (ch === 'W') {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(.7, 2.7, .7), wallMat);
          pil.position.set(p.x, 1.35, p.z); scene.add(pil);
          colliders.push({ x: p.x, z: p.z, hw: .45, hd: .45 });
          addLantern(x, z, 0xeae5d2, 2.9, .95);
        }
      }
    }

    // 中式恐怖环境叙事细节：4F 冥婚红灯笼 + 摇曳招魂白幡 + 满地散落染血简历 + 香炉三根燃香！
    [[4, 12], [8, 12], [14, 12], [20, 12], [3, 14]].forEach(([gx, gz]) => addLantern(gx, gz, 0xe01b22, 3.0, 1.0));
    addLantern(9.2, 22.3, 0xdce6dc, 2.9, .9);
    addLantern(12.8, 22.3, 0xdce6dc, 2.9, .9);

    // 摇曳悬垂的 3D 中式招魂白幡
    [[6.5, 12.2], [15.5, 12.2], [11, 8.8], [20.5, 8.6]].forEach(([gx, gz]) => {
      const p = gridToWorld(gx, gz);
      const b = new THREE.Mesh(
        new THREE.PlaneGeometry(.52, 1.75),
        new THREE.MeshStandardMaterial({ map: tex.bannerTex, side: THREE.DoubleSide, transparent: true, opacity: .9, roughness: .85 })
      );
      b.position.set(p.x, WALL_H - .95, p.z); scene.add(b);
      banners.push({ mesh: b, phase: Math.random() * 6 });
    });

    // 满地散落的染血求职简历纸张（打破死板瓷砖！）
    const paperGeo = new THREE.PlaneGeometry(.34, .44);
    const paperMat = new THREE.MeshStandardMaterial({ map: tex.resumeTex, roughness: .8, side: THREE.DoubleSide });
    [[10.5, 20.4], [11.8, 19.2], [9.4, 12.4], [12.6, 11.7], [3.5, 12.6], [11.4, 5.4], [12.1, 4.9], [19.4, 6.2], [21.5, 4.3]].forEach(([gx, gz]) => {
      const p = gridToWorld(gx, gz);
      const m = new THREE.Mesh(paperGeo, paperMat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * Math.PI * 2;
      m.position.set(p.x, .02, p.z); scene.add(m);
    });

    // 1F 电梯门框
    const elevP = gridToWorld(11, 16.58);
    const elevDoor = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.85, .18), new THREE.MeshStandardMaterial({ color: 0x2a333d, metalness: .75, roughness: .32 }));
    elevDoor.position.set(elevP.x, 1.42, elevP.z); scene.add(elevDoor);
    const elevLight = new THREE.PointLight(0x38e59b, 1.5, 7.5); elevLight.position.set(elevP.x, 2.95, elevP.z + .7); scene.add(elevLight);

    // 404 面试间长桌
    const bossTbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, .82, 4.4), new THREE.MeshStandardMaterial({ color: 0x241012, roughness: .55, metalness: .15 }));
    bossTbl.position.set(20.8 * CELL, .41, 5.2 * CELL); bossTbl.castShadow = true; bossTbl.receiveShadow = true; scene.add(bossTbl);
    colliders.push({ x: 20.8 * CELL, z: 5.2 * CELL, hw: .78, hd: 2.25 });

    // 室内冷白/血红荧光灯
    [
      { gx: 11, gz: 20, color: 0x8fb8ad, base: .58, dist: 15, flicker: .22 },
      { gx: 11, gz: 6, color: 0x3c84a8, base: .52, dist: 15, flicker: .30 },
      { gx: 2.5, gz: 7, color: 0xd41e22, base: .42, dist: 12, flicker: .48 },
      { gx: 20.5, gz: 5, color: 0xb81a24, base: .58, dist: 16, flicker: .32 }
    ].forEach(ls => {
      const p = gridToWorld(ls.gx, ls.gz);
      const pl = new THREE.PointLight(ls.color, ls.base, ls.dist, 1.5); pl.position.set(p.x, WALL_H - .3, p.z); scene.add(pl);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.25, .07, .18), new THREE.MeshBasicMaterial({ color: ls.color }));
      tube.position.set(p.x, WALL_H - .05, p.z); scene.add(tube);
      lights.push({ light: pl, tube, base: ls.base, color: ls.color, flicker: ls.flicker, phase: Math.random() * 10 });
    });

    // 260 颗漂浮在暗黑写字楼空气中的 3D 尘埃粒子（手电光下超有电影氛围！）
    const dPos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) {
      dPos[i * 3] = (1 + Math.random() * 23) * CELL;
      dPos[i * 3 + 1] = .3 + Math.random() * (WALL_H - .6);
      dPos[i * 3 + 2] = (1 + Math.random() * 29) * CELL;
    }
    const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dustParticles = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xffe8c2, size: .048, transparent: true, opacity: .45 }));
    scene.add(dustParticles);

    // 创建交互物
    function addProp(cfg) {
      const p = gridToWorld(cfg.gx, cfg.gz);
      const grp = new THREE.Group(); grp.position.set(p.x, cfg.y || 0, p.z);
      let mesh;
      if (cfg.kind === 'nail') {
        mesh = new THREE.Mesh(new THREE.ConeGeometry(.14, .82, 6), new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xe61919, emissiveIntensity: 1.0, metalness: .75 }));
        mesh.rotation.x = Math.PI; mesh.position.y = .48; grp.add(mesh);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.48, .035, 8, 24), new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
        ring.rotation.x = Math.PI / 2; ring.position.y = .06; grp.add(ring);
        const pl = new THREE.PointLight(0xff1e1e, 1.6, 7); pl.position.y = .7; grp.add(pl);
      } else if (cfg.kind === 'memory') {
        mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.28), new THREE.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: .88 }));
        mesh.position.y = 1.4; grp.add(mesh);
        const pl = new THREE.PointLight(0xffb84d, 1.6, 7); pl.position.y = 1.4; grp.add(pl);
      } else if (cfg.kind === 'body') {
        const bodyMat = new THREE.MeshStandardMaterial({ map: tex.npcChen, transparent: true, alphaTest: .3, side: THREE.DoubleSide });
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.0), bodyMat);
        mesh.rotation.x = -Math.PI / 2.2; mesh.position.set(0, .42, -.2); grp.add(mesh);
        const pl = new THREE.PointLight(0x52e5b5, 1.5, 6.5); pl.position.y = 1.2; grp.add(pl);
      } else if (cfg.kind === 'elevator') {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(.26, .42, .12), new THREE.MeshBasicMaterial({ color: 0x45f2a8 }));
        mesh.position.y = 1.35; grp.add(mesh);
      } else {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(.44, .1, .34), new THREE.MeshStandardMaterial({ color: 0xdcc58d, emissive: 0xc99626, emissiveIntensity: .55 }));
        mesh.position.y = cfg.onDesk ? .9 : .25; grp.add(mesh);
        const beam = new THREE.Mesh(new THREE.OctahedronGeometry(.11), new THREE.MeshBasicMaterial({ color: 0xffe07d, transparent: true, opacity: .9 }));
        beam.position.y = mesh.position.y + .42; grp.add(beam); cfg.floatMesh = beam;
      }
      scene.add(grp);
      const item = Object.assign({ grp, mesh, x: p.x, z: p.z, done: false }, cfg);
      interactables.push(item);
      return item;
    }

    // 户外 → 1F → 4F 全部探索交互点
    addProp({ id: 'p_checkin', gx: 6.2, gz: 26.2, label: '在门卫签到亭登记入职，领取【0404 夜间面试牌】', note: '你在沾满水汽的签到簿签下道号，领到一枚冰凉的临时工牌——白事灯笼骤然渗血转红，青禾大厦正大门“吱呀”滑开！' });
    addProp({ id: 'p_notice_out', gx: 15.8, gz: 26.5, label: '查看白事灯笼下的【陈一诺寻人启事与三根燃香】', clue: 'c_missing', note: '柱底裂缝插着三根冒着青烟的祭香！寻人启事写着陈一诺 11 月 25 日走进此门后再未出来。' });
    addProp({ id: 'p_logbook', gx: 6.2, gz: 19.6, onDesk: true, label: '翻看 1F 前台【保安值班本】', clue: 'c_logbook', note: '最后一页发抖地写着：“2025-11-25 赵总带黑袍邪师封锁 4 层，仅凭维护密码【1125】可乘电梯上 4 层……”' });
    addProp({ id: 'p_umbrella', gx: 15.8, gz: 19.6, label: '拾取 1F 大堂【陈一诺的小熊透明伞】', clue: 'c_umbrella', note: '伞柄贴着蓝色小熊贴纸，伞骨缠着冷湿黑发，说明她确实乘这部电梯上了 4 层！' });
    addProp({ id: 'p_elevator_1f', kind: 'elevator', gx: 11.0, gz: 17.0, label: '操作 1F 电梯门禁面板（输入密码上 4 层）' });

    addProp({ id: 'p_nda', gx: 2.2, gz: 13.4, label: '撬开西翼消防栓拿取【员工猝死保密协议】', clue: 'c_nda', note: '铁证：李慧敏连续通宵 14 天猝死在 0404 工位，法人赵明坤怕影响 C 轮融资，请邪师摆“阴亲锁魂阵”压魂！' });
    addProp({ id: 'p_coffee', gx: 21.5, gz: 13.5, label: '查看东翼茶水间【陈一诺求救杯垫】', clue: 'c_coffee', note: '杯垫写着：“李姐没有害我！她趁阵法松动把我推进北侧恒温暗间，道长求你救救李姐，别杀她！”' });
    addProp({ id: 'p_photo', gx: 19.2, gz: 11.4, label: '查看文化墙【2025 年会李慧敏合影】', clue: 'c_photo', note: '47 岁的李慧敏笑得温和，正在给刚入职的实习生递热牛奶。' });
    addProp({ id: 'p_draft', gx: 11.1, gz: 3.7, onDesk: true, label: '查看 0404 主机【未发出的微信草稿】', clue: 'c_draft', note: '给女儿心心的草稿停在 04:03：“发了薪水就请假带羽绒服去看你，别熬夜早点睡。”' });
    addProp({ id: 'p_siem', gx: 8.2, gz: 3.5, onDesk: true, label: '拷取【SIEM 锁魂日志与赵总铁证加密 U 盘】', clue: 'c_usb', note: '全部证据已封入加密 U 盘！日志最底行是李慧敏偷敲的警告：“// 看到快跑 —— LHM”。' });

    addProp({ id: 'nail_1', kind: 'nail', gx: 2.2, gz: 11.4, label: '拔除【镇魂钉 · 巽位（惊醒红衣纸扎新娘！）】', clue: 'c_nails', nailNum: 1 });
    addProp({ id: 'nail_2', kind: 'nail', gx: 11.0, gz: 4.3, label: '拔除【镇魂钉 · 离位（0404 靠窗第四椅底）】', nailNum: 2 });
    addProp({ id: 'nail_3', kind: 'nail', gx: 2.0, gz: 8.6, label: '拔除【镇魂钉 · 坤位（惊动血契判官邪师分魂！）】', nailNum: 3 });

    addProp({ id: 'mem_1', kind: 'memory', gx: 21.8, gz: 11.5, label: '触碰记忆微光【11月18日 · 被拒的请假】', memText: '【记忆闪回】赵总冷笑按住她肩膀：“现在请假看女儿？那助学补贴和年终奖可批不下来。”' });
    addProp({ id: 'mem_2', kind: 'memory', gx: 14.5, gz: 6.8, label: '触碰记忆微光【11月25日 · 04:03 的心跳骤停】', memText: '【记忆闪回】连续 14 个通宵，她手指悬在发送键上方一厘米倒下；门外赵总与邪师冷漠商议钉魂封楼。' });
    addProp({ id: 'mem_3', kind: 'memory', gx: 4.1, gz: 4.4, label: '触碰记忆微光【11月26日 · 暗间披衣护人】', memText: '【记忆闪回】李慧敏在半鬼半人的剧痛中，把西装披在陈一诺身上推进恒温暗间：“快躲好……姐姐撑不住了……”' });
    addProp({ id: 'p_chen_body', kind: 'body', gx: 2.5, gz: 1.6, label: '贴上暖阳护身符，救醒【昏迷的陈一诺】' });

    // 手电筒柔和体积光柱 + 3D 旋转八卦护盾（挂在相机上）
    function createCameraGear() {
      const grp = new THREE.Group();
      // 柔和体积光锥（真实模拟手电筒在浓雾里打出的丁达尔光束！）
      const coneGeo = new THREE.ConeGeometry(2.1, 8.5, 20, 1, true);
      coneGeo.translate(0, -4.25, 0);
      coneGeo.rotateX(Math.PI / 2);
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xffeacc, transparent: true, opacity: .022,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      const volCone = new THREE.Mesh(coneGeo, coneMat);
      volCone.position.set(.18, -.16, -.4);
      grp.add(volCone);

      const bagua = new THREE.Mesh(
        new THREE.TorusGeometry(.36, .018, 6, 8),
        new THREE.MeshBasicMaterial({ color: 0xffdc6b, transparent: true, opacity: .85 })
      );
      bagua.position.set(0, -.04, -.55); bagua.visible = false;
      grp.add(bagua);
      return { root: grp, volCone, bagua };
    }

    return { CELL, WALL_H, rows, cols, grid, spawn, colliders, doors, lights, interactables, banners, dustParticles, tex, gridToWorld, createCameraGear, createPhotorealGhost };
  }

  return { CELL, WALL_H, MAP_ROWS, buildWorld };
})();
