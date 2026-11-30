/* 《青禾夜谈 · 0404 渡魂录》3D 中式恐怖写字楼世界（户外雨夜大门 → 1F大堂 → 4F全区）与 3D 立体人形怪物构建器 */
window.FPS_WORLD = (() => {
  const CELL = 2.6;
  const WALL_H = 3.6;

  // 25列 x 33行 完整贯通地图：
  // 南部 Row 24-31：户外雨夜广场 & 青禾大厦正大门（真正从大楼外面步入！）
  // 中南 Row 16-23：1F 阴森大堂 & 供台前台 & 电梯厅（Boss 1 守门阴差老周）
  // 北部 Row 1-14 ：4F 中式纸廊、西翼血镜档案廊（Boss 2 纸扎新娘）、安全运营中心 0404、西北机房与暗间（陈一诺 & Boss 3 血契判官）、东侧 404 面试间（Final Boss 4 李慧敏）
  const MAP_ROWS = [
    '#########################', // 0
    '#....#...........#......#', // 1  NW恒温暗间(1-4,1-2) | SOC运营中心(6-16,1-9) | NE 404面试间(18-23,1-9)
    '#....#...........#......#', // 2
    '##S###..C..4..C..#......#', // 3  S(2,3)暗间门 | 4(11,3)=0404工位
    '#....#...........#......#', // 4
    '#K..K#..C.....C..#......#', // 5  西北机房重地(1-4,4-9)
    '#....#...........#......#', // 6
    '#K..K#...........B......#', // 7  B(17,7)=404玻璃面试间大门
    '#....#..C.....C..#......#', // 8
    '#....#...........#......#', // 9
    '###.###..##.##..#########', // 10 机房口(3,10) 运营中心口(7,8,11,14,15)
    '#.....#.........#.......#', // 11
    '#.......................#', // 12 4F 冥婚纸廊主长廊(贯通西翼档案 <-> 中央 <-> 东翼茶水记忆厅)
    '#.....#.........#.......#', // 13
    '#.....####...####.#.....#', // 14 4F 电梯出入口(10-12,14) 宽敞进入4F!
    '##########VVV############', // 15 4F 电梯南壁隔断
    '#########################', // 16 1F 电梯井北实墙（彻底封死，避免穿模到电梯背面！）
    '#.........#.#...........#', // 17 1F 电梯轿厢门框(11,17)
    '#.........#.#...........#', // 18
    '#.....C.........C.......#', // 19 1F 阴森大堂前台与供台
    '#.......................#', // 20
    '#...#...............#...#', // 21 1F 大堂石柱
    '#.......................#', // 22
    '###########G#############', // 23 G(11,23)=青禾大厦正大门（需户外签到领面试牌开门！）
    'O.......................O', // 24 户外雨夜台阶与大厦外墙广场（O=户外围栏墙）
    'O.......................O', // 25
    'O....T...........W......O', // 26 T(5,26)=户外保安签到亭 | W(17,26)=白事纸灯笼柱
    'O.......................O', // 27
    'O.......................O', // 28
    'O..........E............O', // 29 E(11,29)=玩家出生点：青禾大厦铁门外雨夜街头！
    'O.......................O', // 30
    'OOOOOOOOOOOOOOOOOOOOOOOOO'  // 31
  ];

  function makeCanvasTex(w, h, fn, rx = 1, ry = 1) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    fn(cv.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    return tex;
  }

  function createTextures() {
    const loader = new THREE.TextureLoader();
    const loadImg = name => loader.load('assets/' + name + '.jpg');

    const wallTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#2d3138'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        c.fillStyle = `rgba(${18 + Math.random() * 24},${20 + Math.random() * 24},${22 + Math.random() * 26},${Math.random() * .25})`;
        c.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 28, 12 + Math.random() * 44);
      }
      c.fillStyle = '#16181d'; c.fillRect(0, h - 26, w, 26);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
      const g = c.createRadialGradient(w * .3, h * .82, 4, w * .3, h * .82, 68);
      g.addColorStop(0, 'rgba(72,12,12,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });

    const bloodWallTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#292930'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#15171b'; c.fillRect(0, h - 26, w, 26);
      c.fillStyle = 'rgba(138,10,14,.85)';
      c.font = 'bold 36px SimSun,serif'; c.textAlign = 'center';
      c.fillText('莫 回 头', w / 2, 96);
      c.font = 'bold 26px SimSun,serif';
      c.fillText('生 人 勿 入 四 层', w / 2, 142);
      for (let i = 0; i < 22; i++) {
        c.fillStyle = 'rgba(115,8,12,.58)';
        c.fillRect(28 + Math.random() * 200, 96, 3, 24 + Math.random() * 105);
      }
    });

    const chineseDoorWall = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#1f2329'; c.fillRect(0, 0, w, h);
      // 户外大厦外墙玻璃幕墙格纹
      c.strokeStyle = '#0e1116'; c.lineWidth = 5;
      for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.fillStyle = 'rgba(30,65,78,.28)'; c.fillRect(4, 4, w - 8, h - 8);
    });

    const signTex = makeCanvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#12080a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#b81d1d'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ff3b3b'; c.font = 'bold 48px SimSun,serif'; c.textAlign = 'center';
      c.fillText('青 禾 安 全 大 厦', w / 2, 62);
      c.fillStyle = '#f5c76b'; c.font = 'bold 22px sans-serif';
      c.fillText('夜间安全运营急招 44K · 今晚 00:00 入职面试', w / 2, 102);
    });

    const xiPaperTex = makeCanvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#9e1115'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffd56b'; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = '#ffe18a'; c.font = 'bold 74px SimSun,serif'; c.textAlign = 'center';
      c.fillText('囍', w / 2, 92);
    });

    const floorTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#1f232b'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#11141a'; c.lineWidth = 3;
      for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let i = 0; i < 160; i++) {
        c.fillStyle = `rgba(10,12,16,${Math.random() * .32})`;
        c.fillRect(Math.random() * w, Math.random() * h, 10 + Math.random() * 28, 10 + Math.random() * 28);
      }
    }, 26, 33);

    const ceilTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#181b21'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#0e1015'; c.lineWidth = 4; c.strokeRect(4, 4, w - 8, h - 8);
    }, 26, 24);

    const serverTex = makeCanvasTex(128, 256, (c, w, h) => {
      c.fillStyle = '#0e1218'; c.fillRect(0, 0, w, h);
      for (let y = 12; y < h - 12; y += 22) {
        c.fillStyle = '#1a212b'; c.fillRect(10, y, w - 20, 15);
        c.fillStyle = y % 44 === 12 ? '#ff2424' : '#24d8ff'; c.fillRect(16, y + 5, 6, 5);
        c.fillStyle = '#47ff9c'; c.fillRect(28, y + 5, 4, 5);
      }
    });

    const screenBlueTex = makeCanvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#051420'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#18b4d6'; c.font = '13px monospace'; c.fillText('QINGHE SIEM MONITOR v4.04', 12, 24);
      c.fillStyle = '#4ef2b8'; for (let i = 0; i < 6; i++) c.fillText(`[04:04:0${i}] NODE_OK :: WATCHING`, 12, 48 + i * 18);
    });

    const screenRedTex = makeCanvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#240407'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ff3838'; c.font = 'bold 16px monospace'; c.fillText('CRITICAL: 0404 阴亲锁魂阵', 14, 36);
      c.font = '13px monospace'; c.fillStyle = '#ff9999';
      c.fillText('RESIGNATION -> DENY ALL', 14, 68);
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

    // 3D 人形怪物面部贴图（中式纸人惨白腮红脸 / 怨鬼苍白渗血脸 / 邪师阴鸷脸 / 清明温柔脸）
    const faceGhostTex = makeCanvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#c8c4be'; c.fillRect(0, 0, w, h);
      // 深陷黑眼眶与血瞳
      c.fillStyle = '#090708';
      c.beginPath(); c.ellipse(42, 54, 13, 9, 0, 0, Math.PI * 2); c.ellipse(86, 54, 13, 9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ff2222';
      c.beginPath(); c.arc(42, 54, 3.2, 0, Math.PI * 2); c.arc(86, 54, 3.2, 0, Math.PI * 2); c.fill();
      // 眼角血泪
      c.fillStyle = '#8a0a10'; c.fillRect(40, 62, 4, 28); c.fillRect(84, 62, 4, 22);
      // 惨白嘴裂
      c.strokeStyle = '#2e0608'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(42, 96); c.quadraticCurveTo(64, 108, 86, 94); c.stroke();
    });

    const facePaperTex = makeCanvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#f2ede2'; c.fillRect(0, 0, w, h);
      // 中式纸扎新娘：两点鲜红圆腮红 + 细黑柳眉 + 诡异红唇笑！
      c.fillStyle = 'rgba(218,30,36,.72)';
      c.beginPath(); c.arc(30, 74, 14, 0, Math.PI * 2); c.arc(98, 74, 14, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#111';
      c.beginPath(); c.ellipse(42, 52, 10, 5, 0, 0, Math.PI * 2); c.ellipse(86, 52, 10, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c4121a';
      c.beginPath(); c.moveTo(42, 92); c.quadraticCurveTo(64, 108, 86, 92); c.quadraticCurveTo(64, 98, 42, 92); c.fill();
    });

    const faceSoftTex = makeCanvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#ebd4be'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2d2420';
      c.beginPath(); c.arc(43, 55, 5, 0, Math.PI * 2); c.arc(85, 55, 5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#8c4b42'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(48, 92); c.quadraticCurveTo(64, 100, 80, 92); c.stroke();
    });

    return {
      wallTex, bloodWallTex, chineseDoorWall, signTex, xiPaperTex, floorTex, ceilTex, serverTex,
      screenBlueTex, screenRedTex, talismanTex, faceGhostTex, facePaperTex, faceSoftTex,
      hrNormal: loadImg('hr_normal'), candidateNormal: loadImg('candidate_normal')
    };
  }

  function gridToWorld(gx, gz) { return { x: gx * CELL, z: gz * CELL }; }

  /* ---------- 3D 立体关节人形怪物构造器（绝不用 2D 纸片！） ---------- */
  function createHumanoidRig(type, tex) {
    const root = new THREE.Group();
    const skinColor = type === 'paper' ? 0xf2ece0 : (type === 'chen' ? 0xd9d2c9 : 0xb9b4ae);
    const faceMap = type === 'paper' ? tex.facePaperTex : (type === 'chen' ? tex.faceSoftTex : tex.faceGhostTex);

    let outfitColor = 0x1e2b3e, skirt = false, hat = '', prop = '', hairLong = true, scale = 1.0;
    if (type === 'guard') { outfitColor = 0x1b2b42; hat = 'cap'; prop = 'lantern'; hairLong = false; scale = 1.04; }
    else if (type === 'paper') { outfitColor = 0xa81018; skirt = true; hat = 'phoenix'; prop = 'fan'; hairLong = true; scale = 1.0; }
    else if (type === 'minion') { outfitColor = 0x8c1820; skirt = true; prop = ''; hairLong = false; scale = .72; }
    else if (type === 'chen') { outfitColor = 0xb8aa96; skirt = true; prop = 'badge'; hairLong = true; scale = .94; }
    else if (type === 'priest') { outfitColor = 0x14121a; skirt = true; hat = 'dao'; prop = 'banner'; hairLong = false; scale = 1.12; }
    else if (type === 'boss') { outfitColor = 0x5c0c14; skirt = true; prop = 'claws'; hairLong = true; scale = 1.1; }

    const bodyMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: .72, emissive: type === 'boss' ? 0x260408 : 0x050507 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: .65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0b0a0c, roughness: .9 });
    const headMats = [skinMat, skinMat, darkMat, skinMat, new THREE.MeshStandardMaterial({ map: faceMap, roughness: .55 }), darkMat];

    // 骨盆/躯干中心
    const torsoGrp = new THREE.Group();
    torsoGrp.position.y = 1.05;
    root.add(torsoGrp);

    // 躯干与中式长袍/西装裙摆
    const chest = new THREE.Mesh(new THREE.BoxGeometry(.48, .66, .26), bodyMat);
    chest.position.y = .33; torsoGrp.add(chest);

    if (skirt) {
      const robe = new THREE.Mesh(new THREE.ConeGeometry(.38, .98, 8), bodyMat);
      robe.position.y = -.46; torsoGrp.add(robe);
    }
    // 胸前饰物：邪师倒八卦镜 / 纸人金喜带 / 陈一诺工牌
    if (type === 'priest') {
      const mirror = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .04, 8), new THREE.MeshBasicMaterial({ color: 0xff2c2c }));
      mirror.rotation.x = Math.PI / 2; mirror.position.set(0, .38, .15); torsoGrp.add(mirror);
    } else if (type === 'paper') {
      const sash = new THREE.Mesh(new THREE.BoxGeometry(.5, .12, .28), new THREE.MeshStandardMaterial({ color: 0xdba832, metalness: .4 }));
      sash.position.y = .12; torsoGrp.add(sash);
    } else if (type === 'chen') {
      const rope = new THREE.Mesh(new THREE.TorusGeometry(.32, .025, 6, 16), new THREE.MeshBasicMaterial({ color: 0xd91822 }));
      rope.rotation.x = Math.PI / 2; rope.position.y = .32; torsoGrp.add(rope);
    }

    // 头颅与披散长发（支持中式恐怖歪头 60° 动画！）
    const headGrp = new THREE.Group();
    headGrp.position.y = .72;
    torsoGrp.add(headGrp);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.30, .33, .30), headMats);
    head.position.y = .16; headGrp.add(head);

    if (hairLong) {
      const hairBack = new THREE.Mesh(new THREE.BoxGeometry(.34, .68, .12), darkMat);
      hairBack.position.set(0, -.04, -.12); headGrp.add(hairBack);
      const hairL = new THREE.Mesh(new THREE.BoxGeometry(.08, .56, .18), darkMat);
      hairL.position.set(-.15, .02, .02); headGrp.add(hairL);
      const hairR = new THREE.Mesh(new THREE.BoxGeometry(.08, .56, .18), darkMat);
      hairR.position.set(.15, .02, .02); headGrp.add(hairR);
    }
    if (hat === 'cap') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(.19, .18, .11, 10), new THREE.MeshStandardMaterial({ color: 0x101826 }));
      cap.position.y = .35; cap.rotation.z = .22; headGrp.add(cap);
    } else if (hat === 'phoenix') {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(.22, .16, .18, 6), new THREE.MeshStandardMaterial({ color: 0xe3b338, emissive: 0x521010, metalness: .6 }));
      crown.position.y = .38; headGrp.add(crown);
    } else if (hat === 'dao') {
      const brim = new THREE.Mesh(new THREE.ConeGeometry(.38, .18, 10), darkMat);
      brim.position.y = .38; headGrp.add(brim);
    }

    // 左右手臂（可抬举扑杀、提灯笼、摇招魂幡！）
    function makeArm(side) {
      const armGrp = new THREE.Group();
      armGrp.position.set(side * .31, .58, 0);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(.14, .58, .14), bodyMat);
      upper.position.y = -.26; armGrp.add(upper);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(.11, .14, .11), skinMat);
      hand.position.y = -.58; armGrp.add(hand);
      if (prop === 'claws') {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(.045, .2, 5), new THREE.MeshBasicMaterial({ color: 0x260205 }));
        claw.rotation.x = Math.PI; claw.position.y = -.7; armGrp.add(claw);
      }
      torsoGrp.add(armGrp);
      return armGrp;
    }
    const armL = makeArm(-1), armR = makeArm(1);

    // 专属中式恐怖手持道具
    if (prop === 'lantern') {
      const lant = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .26, 8), new THREE.MeshBasicMaterial({ color: 0x62ff9e }));
      lant.position.set(0, -.76, .16); armR.add(lant);
      const ll = new THREE.PointLight(0x4eff96, 1.5, 6); ll.position.copy(lant.position); armR.add(ll);
    } else if (prop === 'banner') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 2.2, 6), darkMat);
      pole.position.set(0, -.2, .18); armR.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.34, .95), new THREE.MeshBasicMaterial({ color: 0xf0ead8, side: THREE.DoubleSide }));
      cloth.position.set(.18, .35, .18); armR.add(cloth);
    }

    // 左右双腿
    function makeLeg(side) {
      const legGrp = new THREE.Group();
      legGrp.position.set(side * .14, 1.0, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(.16, .95, .16), darkMat);
      leg.position.y = -.48; legGrp.add(leg);
      root.add(legGrp);
      return legGrp;
    }
    const legL = makeLeg(-1), legR = makeLeg(1);

    root.scale.setScalar(scale);
    return { root, torsoGrp, headGrp, armL, armR, legL, legR, bodyMat, head, headMats };
  }

  function buildWorld(scene) {
    const tex = createTextures();
    const rows = MAP_ROWS.length, cols = MAP_ROWS[0].length;
    const grid = MAP_ROWS.map(r => r.split(''));

    const floorW = cols * CELL, floorD = rows * CELL;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(floorW, floorD),
      new THREE.MeshStandardMaterial({ map: tex.floorTex, roughness: .52, metalness: .22 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(floorW / 2 - CELL / 2, 0, floorD / 2 - CELL / 2);
    scene.add(floor);

    // 仅室内（Row 0..23）加天花板，Row 24..31 为户外露雨夜空！
    const inDepth = 24 * CELL;
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(floorW, inDepth),
      new THREE.MeshStandardMaterial({ map: tex.ceilTex, roughness: .92 })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(floorW / 2 - CELL / 2, WALL_H, inDepth / 2 - CELL / 2);
    scene.add(ceil);

    // 户外高耸青禾大厦外立面与血红霓虹招牌（面向玩家出生点！）
    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(cols * CELL, 14, .4),
      new THREE.MeshStandardMaterial({ map: tex.chineseDoorWall, roughness: .6 })
    );
    facade.position.set(12 * CELL, WALL_H + 7, 23 * CELL);
    scene.add(facade);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 2.8),
      new THREE.MeshBasicMaterial({ map: tex.signTex })
    );
    signBoard.position.set(11 * CELL, WALL_H + 2.0, 23.28 * CELL);
    scene.add(signBoard);
    const signGlow = new THREE.PointLight(0xff2828, 2.2, 18);
    signGlow.position.set(11 * CELL, WALL_H + 1.8, 24.4 * CELL);
    scene.add(signGlow);

    const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
    const fenceGeo = new THREE.BoxGeometry(CELL, 2.2, CELL);
    const wallMat = new THREE.MeshStandardMaterial({ map: tex.wallTex, roughness: .88 });
    const bloodWallMat = new THREE.MeshStandardMaterial({ map: tex.bloodWallTex, roughness: .85 });
    const facadeWallMat = new THREE.MeshStandardMaterial({ map: tex.chineseDoorWall, roughness: .7 });
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: .9 });

    const colliders = [], doors = {}, lights = [], interactables = [];
    let spawn = { x: 11 * CELL, z: 29 * CELL };

    function addLantern(gx, gz, colorHex, y = 2.85, scale = 1) {
      const p = gridToWorld(gx, gz);
      const grp = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(.26 * scale, 10, 10),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      body.scale.set(1, 1.35, 1); grp.add(body);
      const pl = new THREE.PointLight(colorHex, 1.35, 9.5); grp.add(pl);
      grp.position.set(p.x, y, p.z);
      scene.add(grp);
      lights.push({ light: pl, tube: body, base: 1.35, color: colorHex, flicker: .24, phase: Math.random() * 10 });
    }

    function addDesk(gx, gz, is0404 = false) {
      const p = gridToWorld(gx, gz);
      const grp = new THREE.Group(); grp.position.set(p.x, 0, p.z);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, .1, .9), new THREE.MeshStandardMaterial({ color: is0404 ? 0x3b1f1f : 0x2c323b, roughness: .7 }));
      top.position.y = .78; grp.add(top);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(.78, .48, .05), new THREE.MeshBasicMaterial({ map: is0404 ? tex.screenRedTex : tex.screenBlueTex }));
      scr.position.set(0, 1.12, -.16); grp.add(scr);
      const scrLight = new THREE.PointLight(is0404 ? 0xff2222 : 0x1680a8, is0404 ? 2.0 : .55, is0404 ? 8 : 4.2);
      scrLight.position.set(0, 1.25, .2); grp.add(scrLight);
      if (is0404) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(.56, .08, .56), new THREE.MeshStandardMaterial({ color: 0x3a0f12 }));
        seat.position.set(0, .48, .66); grp.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(.56, .75, .08), new THREE.MeshStandardMaterial({ color: 0x2c0a0d }));
        back.position.set(0, .86, .92); grp.add(back);
      }
      scene.add(grp);
      colliders.push({ x: p.x, z: p.z, hw: .92, hd: .55 });
    }

    function addServerRack(gx, gz) {
      const p = gridToWorld(gx, gz);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.6, 1.15), new THREE.MeshStandardMaterial({ map: tex.serverTex, roughness: .45, metalness: .55 }));
      mesh.position.set(p.x, 1.3, p.z); scene.add(mesh);
      colliders.push({ x: p.x, z: p.z, hw: .66, hd: .66 });
    }

    function addDoor(id, gx, gz, vertical, colorHex, label) {
      const p = gridToWorld(gx, gz);
      const geo = vertical ? new THREE.BoxGeometry(.26, WALL_H, CELL) : new THREE.BoxGeometry(CELL, WALL_H, .26);
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: .32, metalness: .5, transparent: true, opacity: .9, emissive: colorHex, emissiveIntensity: .2 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.x, WALL_H / 2, p.z); scene.add(mesh);
      const col = { x: p.x, z: p.z, hw: vertical ? .35 : CELL / 2, hd: vertical ? CELL / 2 : .35, active: true, doorId: id };
      colliders.push(col);
      const led = new THREE.PointLight(0xff2020, 1.1, 5.5); led.position.set(p.x, 2.3, p.z); scene.add(led);
      doors[id] = { id, mesh, closedX: p.x, closedZ: p.z, vertical, isOpen: false, collider: col, label, gx, gz, led };
    }

    for (let z = 0; z < rows; z++) {
      for (let x = 0; x < cols; x++) {
        const ch = grid[z][x], p = gridToWorld(x, z);
        if (ch === '#' || ch === 'V') {
          const isBlood = (x === 1 && z === 13) || (x === 11 && z === 1) || (x === 23 && z === 5);
          const m = new THREE.Mesh(wallGeo, z === 23 ? facadeWallMat : (isBlood ? bloodWallMat : wallMat));
          m.position.set(p.x, WALL_H / 2, p.z); scene.add(m);
          colliders.push({ x: p.x, z: p.z, hw: CELL / 2, hd: CELL / 2 });
        } else if (ch === 'O') {
          const m = new THREE.Mesh(fenceGeo, fenceMat);
          m.position.set(p.x, 1.1, p.z); scene.add(m);
          colliders.push({ x: p.x, z: p.z, hw: CELL / 2, hd: CELL / 2 });
        } else if (ch === 'E') {
          spawn = { x: p.x, z: p.z };
        } else if (ch === 'C') {
          addDesk(x, z, false);
        } else if (ch === '4') {
          addDesk(x, z, true);
        } else if (ch === 'K') {
          addServerRack(x, z);
        } else if (ch === 'G') {
          addDoor('front_gate', x, z, false, 0x1a3e44, '青禾大厦正大门（先到左侧签到亭登记入职）');
        } else if (ch === 'S') {
          addDoor('chamber_door', x, z, false, 0x3b171b, '北侧恒温暗间铁门（需唤醒机房陈一诺生魂）');
        } else if (ch === 'B') {
          addDoor('boss_door', x, z, true, 0x6e1018, '404 玻璃面试间（需破除3钉、灭邪师分魂并救出陈一诺）');
        } else if (ch === 'T') {
          // 户外保安签到亭
          const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.4, 1.5), new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: .7 }));
          kiosk.position.set(p.x, 1.2, p.z); scene.add(kiosk);
          colliders.push({ x: p.x, z: p.z, hw: 1.0, hd: .85 });
          addLantern(x, z + .7, 0xe8e4d0, 2.55, .95); // 白事阴灯笼！
        } else if (ch === 'W') {
          // 户外另一侧白事灯笼石柱
          const pil = new THREE.Mesh(new THREE.BoxGeometry(.7, 2.6, .7), new THREE.MeshStandardMaterial({ color: 0x2a2d33 }));
          pil.position.set(p.x, 1.3, p.z); scene.add(pil);
          colliders.push({ x: p.x, z: p.z, hw: .45, hd: .45 });
          addLantern(x, z, 0xe8e4d0, 2.85, .95);
        }
      }
    }

    // 4F 冥婚纸廊喜丧红灯笼 + 囍字贴纸（中式民俗恐怖拉满！）
    [[4, 12], [8, 12], [14, 12], [20, 12], [3, 14]].forEach(([gx, gz]) => addLantern(gx, gz, 0xe01b22, 2.95, 1.0));
    [[7, 11.4], [15, 11.4]].forEach(([gx, gz]) => {
      const p = gridToWorld(gx, gz);
      const xi = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: tex.xiPaperTex, side: THREE.DoubleSide }));
      xi.position.set(p.x, 2.1, p.z); scene.add(xi);
    });

    // 1F 大堂入口两盏惨白/红交替吊灯 + 倒头香供桌
    addLantern(9.2, 22.3, 0xdbe6dc, 2.8, .9);
    addLantern(12.8, 22.3, 0xdbe6dc, 2.8, .9);
    // 1F 电梯门视觉装饰框（11, 16.5）
    const elevP = gridToWorld(11, 16.6);
    const elevDoor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, .2), new THREE.MeshStandardMaterial({ color: 0x2f3842, metalness: .7, roughness: .35 }));
    elevDoor.position.set(elevP.x, 1.4, elevP.z); scene.add(elevDoor);
    const elevLight = new THREE.PointLight(0x38e59b, 1.4, 7); elevLight.position.set(elevP.x, 2.9, elevP.z + .6); scene.add(elevLight);

    // 404 面试间长桌
    const bossTbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, .82, 4.4), new THREE.MeshStandardMaterial({ color: 0x261214, roughness: .65 }));
    bossTbl.position.set(20.8 * CELL, .41, 5.2 * CELL); scene.add(bossTbl);
    colliders.push({ x: 20.8 * CELL, z: 5.2 * CELL, hw: .78, hd: 2.25 });

    // 室内闪烁荧光灯
    [
      { gx: 11, gz: 20, color: 0x8fb8ad, base: .52, dist: 14, flicker: .22 }, // 1F大堂
      { gx: 11, gz: 6, color: 0x3c84a8, base: .46, dist: 14, flicker: .30 },  // 4F运营中心
      { gx: 2.5, gz: 7, color: 0xd41e22, base: .38, dist: 11, flicker: .48 }, // 4F机房
      { gx: 20.5, gz: 5, color: 0xb81a24, base: .55, dist: 15, flicker: .32 } // 404面试间
    ].forEach(ls => {
      const p = gridToWorld(ls.gx, ls.gz);
      const pl = new THREE.PointLight(ls.color, ls.base, ls.dist, 1.6); pl.position.set(p.x, WALL_H - .3, p.z); scene.add(pl);
      const tube = new THREE.Mesh(new THREE.BoxGeometry(1.2, .07, .18), new THREE.MeshBasicMaterial({ color: ls.color }));
      tube.position.set(p.x, WALL_H - .05, p.z); scene.add(tube);
      lights.push({ light: pl, tube, base: ls.base, color: ls.color, flicker: ls.flicker, phase: Math.random() * 10 });
    });

    // 创建 3D 物理交互点
    function addProp(cfg) {
      const p = gridToWorld(cfg.gx, cfg.gz);
      const grp = new THREE.Group(); grp.position.set(p.x, cfg.y || 0, p.z);
      let mesh;
      if (cfg.kind === 'nail') {
        mesh = new THREE.Mesh(new THREE.ConeGeometry(.14, .78, 6), new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xe61919, emissiveIntensity: .95, metalness: .7 }));
        mesh.rotation.x = Math.PI; mesh.position.y = .46; grp.add(mesh);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.45, .035, 8, 24), new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
        ring.rotation.x = Math.PI / 2; ring.position.y = .06; grp.add(ring);
        const pl = new THREE.PointLight(0xff1e1e, 1.5, 6.5); pl.position.y = .7; grp.add(pl);
      } else if (cfg.kind === 'memory') {
        mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.28), new THREE.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: .88 }));
        mesh.position.y = 1.4; grp.add(mesh);
        const pl = new THREE.PointLight(0xffb84d, 1.5, 6.5); pl.position.y = 1.4; grp.add(pl);
      } else if (cfg.kind === 'body') {
        // 3D 人形蜷缩的陈一诺肉身！
        const rig = createHumanoidRig('chen', tex);
        rig.root.rotation.x = -Math.PI / 2.2; rig.root.position.set(0, .35, -.4);
        grp.add(rig.root);
        const pl = new THREE.PointLight(0x52e5b5, 1.4, 6); pl.position.y = 1.2; grp.add(pl);
        mesh = rig.root;
      } else if (cfg.kind === 'elevator') {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(.25, .4, .12), new THREE.MeshBasicMaterial({ color: 0x45f2a8 }));
        mesh.position.y = 1.35; grp.add(mesh);
      } else {
        mesh = new THREE.Mesh(new THREE.BoxGeometry(.44, .1, .34), new THREE.MeshStandardMaterial({ color: 0xdcc58d, emissive: 0xc99626, emissiveIntensity: .5 }));
        mesh.position.y = cfg.onDesk ? .9 : .25; grp.add(mesh);
        const beam = new THREE.Mesh(new THREE.OctahedronGeometry(.11), new THREE.MeshBasicMaterial({ color: 0xffe07d, transparent: true, opacity: .88 }));
        beam.position.y = mesh.position.y + .42; grp.add(beam);
        cfg.floatMesh = beam;
      }
      scene.add(grp);
      const item = Object.assign({ grp, mesh, x: p.x, z: p.z, done: false }, cfg);
      interactables.push(item);
      return item;
    }

    // 户外 → 1F → 4F 完整一步一步探索点！
    addProp({ id: 'p_checkin', gx: 6.2, gz: 26.2, label: '在门卫签到亭登记入职，领取【0404 夜间面试牌】', note: '你在沾满水汽的签到簿上签下道号，领到一枚冰凉的临时工牌——头顶的白事灯笼骤然转红，青禾大厦正大门“吱呀”滑开！' });
    addProp({ id: 'p_notice_out', gx: 15.8, gz: 26.5, label: '查看灯笼柱下的【陈一诺寻人启事与倒头香】', clue: 'c_missing', note: '柱底插着三根两短一长的倒头香！启事上写着陈一诺 11 月 25 日走进此门后音讯全无。' });
    addProp({ id: 'p_logbook', gx: 6.2, gz: 19.6, onDesk: true, label: '翻看 1F 前台【保安值班本】', clue: 'c_logbook', note: '最后一页发抖地写着：“2025-11-25 赵总带黑袍邪师封锁 4 层，仅凭维护密码【1125】可乘电梯上 4 层……”' });
    addProp({ id: 'p_umbrella', gx: 15.8, gz: 19.6, label: '拾取 1F 大堂【陈一诺的小熊透明伞】', clue: 'c_umbrella', note: '伞柄贴着蓝色小熊贴纸，伞骨缠着冷湿黑发，说明她确实乘这部电梯上了 4 层！' });
    addProp({ id: 'p_elevator_1f', kind: 'elevator', gx: 11.0, gz: 17.0, label: '操作 1F 电梯门禁面板（输入密码上 4 层）' });

    // 4F 完整探索点
    addProp({ id: 'p_nda', gx: 2.2, gz: 13.4, label: '撬开西翼消防栓拿取【员工猝死保密协议】', clue: 'c_nda', note: '铁证：李慧敏连续通宵 14 天猝死在 0404 工位，法人赵明坤怕影响 C 轮融资，请邪师摆“阴亲锁魂阵”压魂！' });
    addProp({ id: 'p_coffee', gx: 21.5, gz: 13.5, label: '查看东翼茶水间【陈一诺求救杯垫】', clue: 'c_coffee', note: '杯垫写着：“李姐没有害我！她趁阵法松动把我推进北侧恒温暗间，道长求你救救李姐，别杀她！”' });
    addProp({ id: 'p_photo', gx: 19.2, gz: 11.4, label: '查看文化墙【2025 年会李慧敏合影】', clue: 'c_photo', note: '47 岁的李慧敏笑得温和，正在给刚入职的实习生递热牛奶。' });
    addProp({ id: 'p_draft', gx: 11.1, gz: 3.7, onDesk: true, label: '查看 0404 主机【未发出的微信草稿】', clue: 'c_draft', note: '给女儿心心的草稿停在 04:03：“发了薪水就请假带羽绒服去看你，别熬夜早点睡。”' });
    addProp({ id: 'p_siem', gx: 8.2, gz: 3.5, onDesk: true, label: '拷取【SIEM 锁魂日志与赵总铁证加密 U 盘】', clue: 'c_usb', note: '全部证据已封入加密 U 盘，天亮直交警方！日志最底行是李慧敏偷敲的警告：“// 看到快跑 —— LHM”。' });

    // 3 枚散布全区的黑狗血镇魂钉（各触发不同中式恐怖 Boss！）
    addProp({ id: 'nail_1', kind: 'nail', gx: 2.2, gz: 11.4, label: '拔除【镇魂钉 · 巽位（唤醒红衣纸扎新娘！）】', clue: 'c_nails', nailNum: 1 });
    addProp({ id: 'nail_2', kind: 'nail', gx: 11.0, gz: 4.3, label: '拔除【镇魂钉 · 离位（0404 靠窗第四椅底）】', nailNum: 2 });
    addProp({ id: 'nail_3', kind: 'nail', gx: 2.0, gz: 8.6, label: '拔除【镇魂钉 · 坤位（惊动血契判官邪师分魂！）】', nailNum: 3 });

    // 3 处记忆残影
    addProp({ id: 'mem_1', kind: 'memory', gx: 21.8, gz: 11.5, label: '触碰记忆微光【11月18日 · 被拒的请假】', memText: '【记忆闪回】赵总冷笑按住她肩膀：“现在请假看女儿？那助学补贴和年终奖可批不下来。”' });
    addProp({ id: 'mem_2', kind: 'memory', gx: 14.5, gz: 6.8, label: '触碰记忆微光【11月25日 · 04:03 的心跳骤停】', memText: '【记忆闪回】连续 14 个通宵，她手指悬在发送键上方一厘米倒下；门外赵总与邪师冷漠商议钉魂封楼。' });
    addProp({ id: 'mem_3', kind: 'memory', gx: 4.1, gz: 4.4, label: '触碰记忆微光【11月26日 · 暗间披衣护人】', memText: '【记忆闪回】李慧敏在半鬼半人的剧痛中，把西装披在陈一诺身上推进恒温暗间：“快躲好……姐姐撑不住了……”' });

    // 恒温暗间陈一诺肉身
    addProp({ id: 'p_chen_body', kind: 'body', gx: 2.5, gz: 1.6, label: '贴上暖阳护身符，救醒【昏迷的陈一诺】' });

    // 第一人称 3D 双手法器与旋转八卦护盾
    function createViewmodel() {
      const vm = new THREE.Group();
      const swordGrp = new THREE.Group();
      swordGrp.position.set(.44, -.34, -.64); swordGrp.rotation.set(.18, -.32, .12);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(.058, .78, .018), new THREE.MeshStandardMaterial({ color: 0x8f5022, emissive: 0x452006, roughness: .5 }));
      blade.position.y = .36; swordGrp.add(blade);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(.042, .14, 4), new THREE.MeshStandardMaterial({ color: 0xd48b36, emissive: 0x7d4408 }));
      tip.position.y = .8; tip.rotation.y = Math.PI / 4; swordGrp.add(tip);
      for (let i = 0; i < 6; i++) {
        const star = new THREE.Mesh(new THREE.SphereGeometry(.01, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe478 }));
        star.position.set(0, .14 + i * .11, .012); swordGrp.add(star);
      }
      const guard = new THREE.Mesh(new THREE.BoxGeometry(.2, .038, .045), new THREE.MeshStandardMaterial({ color: 0xe0ae38, metalness: .75, roughness: .25 }));
      guard.position.y = -.03; swordGrp.add(guard);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.021, .024, .19, 8), new THREE.MeshStandardMaterial({ color: 0x8a140e }));
      hilt.position.y = -.14; swordGrp.add(hilt);
      vm.add(swordGrp);

      const leftGrp = new THREE.Group();
      leftGrp.position.set(-.42, -.36, -.6); leftGrp.rotation.set(.1, .28, -.1);
      const bellCup = new THREE.Mesh(new THREE.ConeGeometry(.08, .14, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8bc48, metalness: .82, roughness: .22, side: THREE.DoubleSide }));
      bellCup.position.y = .02; leftGrp.add(bellCup);
      const bellHandle = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .14, 8), new THREE.MeshStandardMaterial({ color: 0xc99628, metalness: .7 }));
      bellHandle.position.y = .14; leftGrp.add(bellHandle);
      const talCard = new THREE.Mesh(new THREE.PlaneGeometry(.13, .24), new THREE.MeshBasicMaterial({ map: tex.talismanTex, side: THREE.DoubleSide }));
      talCard.position.set(.11, .09, -.02); talCard.rotation.z = -.18; leftGrp.add(talCard);
      vm.add(leftGrp);

      // 3D 旋转八卦护盾（按 C/空格 格挡时亮出在眼前！）
      const bagua = new THREE.Mesh(
        new THREE.TorusGeometry(.36, .018, 6, 8),
        new THREE.MeshBasicMaterial({ color: 0xffdc6b, transparent: true, opacity: .82 })
      );
      bagua.position.set(0, -.04, -.55); bagua.visible = false;
      vm.add(bagua);

      return { root: vm, sword: swordGrp, left: leftGrp, bagua };
    }

    return { CELL, WALL_H, rows, cols, grid, spawn, colliders, doors, lights, interactables, tex, gridToWorld, createViewmodel, createHumanoidRig };
  }

  return { CELL, WALL_H, MAP_ROWS, buildWorld };
})();
