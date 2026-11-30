/* 《青禾夜谈 · 0404 渡魂录》3D 第一人称恐怖办公楼世界构建器（Three.js） */
window.FPS_WORLD = (() => {
  const CELL = 2.6;
  const WALL_H = 3.5;

  // 25列 x 23行 青禾安全4层 3D 地图（#墙 .通道 D密码门1125 S暗间门 B终面门）
  const MAP_ROWS = [
    '#########################', // 0
    '#....#...........#......#', // 1  NW:恒温暗间(1-4,1-2) | N:运营中心(6-16,1-9) | NE:404面试间(18-23,1-9)
    '#....#...........#......#', // 2
    '##S###..C..4..C..#......#', // 3  S(2,3) 4=0404工位(11,3)
    '#....#...........#......#', // 4
    '#K..K#..C.....C..#......#', // 5  K=机房机柜
    '#....#...........#......#', // 6
    '#K..K#...........B......#', // 7  B(17,7) 404面试间大门
    '#....#..C.....C..#......#', // 8
    '#....#...........#......#', // 9
    '###.###..##.##..#########', // 10 机房入口(3,10) 运营中心入口(7,8,11,14,15) 面试间南墙封死!
    '#.....#.........#.......#', // 11
    '#.......................#', // 12 主长廊(完整贯通西翼档案廊 <-> 运营中心 <-> 东翼茶水记忆厅!)
    '#.....#.........#.......#', // 13
    '#.....#####D#####.#.....#', // 14 D(11,14) 唯一电梯厅密码门(1125)! 东翼(19-23)在z=12连通!
    '#..#..#.........#.#.....#', // 15 西翼:档案镜廊(1-5,11-21) | 中下:电梯前台大厅(7-15,15-21) | 东翼:茶水间与记忆厅(19-23,11-21)
    '#.....#.........#.#.....#', // 16
    '#.....#.........#.#.....#', // 17
    '#.....#...C.....#.#.....#', // 18 前台桌(10,18)
    '#.....#.........#.#.....#', // 19
    '#.....#....E....#.#.....#', // 20 E(11,20) 玩家出生点(朝北)
    '#.....#.........#.#.....#', // 21
    '#########################'  // 22
  ];

  // 程序化生成逼真阴森写字楼贴图（零外链依赖）
  function makeCanvasTex(w, h, fn, repeatX = 1, repeatY = 1) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    fn(cv.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  function createTextures() {
    const loader = new THREE.TextureLoader();
    const loadImg = name => loader.load('assets/' + name + '.jpg');

    const wallTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#31363d'; c.fillRect(0, 0, w, h);
      // 潮湿发霉水渍与墙板拼缝
      for (let i = 0; i < 420; i++) {
        c.fillStyle = `rgba(${20 + Math.random() * 25},${24 + Math.random() * 26},${26 + Math.random() * 28},${Math.random() * .22})`;
        c.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 28, 12 + Math.random() * 44);
      }
      c.fillStyle = '#1b1e23'; c.fillRect(0, h - 26, w, 26); // 踢脚线
      c.fillStyle = '#404850'; c.fillRect(0, h - 29, w, 3);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
      // 墙角暗红霉斑
      const g = c.createRadialGradient(w * .3, h * .82, 4, w * .3, h * .82, 62);
      g.addColorStop(0, 'rgba(62,14,14,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });

    const bloodWallTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#2d2f36'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#17191d'; c.fillRect(0, h - 26, w, 26);
      c.fillStyle = 'rgba(128,12,16,.78)';
      c.font = 'bold 34px SimSun,serif'; c.textAlign = 'center';
      c.fillText('别 回 头', w / 2, 108);
      c.font = 'bold 24px SimSun,serif';
      c.fillText('0 4 0 4 永 不 离 职', w / 2, 154);
      for (let i = 0; i < 18; i++) {
        const rx = 32 + Math.random() * 192;
        c.fillStyle = 'rgba(110,8,12,.55)';
        c.fillRect(rx, 108, 3, 24 + Math.random() * 90);
      }
    });

    const floorTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#232830'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#14171c'; c.lineWidth = 3;
      for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let i = 0; i < 160; i++) {
        c.fillStyle = `rgba(12,15,20,${Math.random() * .28})`;
        c.fillRect(Math.random() * w, Math.random() * h, 10 + Math.random() * 30, 10 + Math.random() * 30);
      }
    }, 26, 24);

    const ceilTex = makeCanvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#1b1f25'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#101318'; c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);
      c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    }, 26, 24);

    const serverTex = makeCanvasTex(128, 256, (c, w, h) => {
      c.fillStyle = '#10141a'; c.fillRect(0, 0, w, h);
      for (let y = 12; y < h - 12; y += 22) {
        c.fillStyle = '#1b222c'; c.fillRect(10, y, w - 20, 15);
        c.fillStyle = y % 44 === 12 ? '#ff2a2a' : '#24d8ff';
        c.fillRect(16, y + 5, 6, 5);
        c.fillStyle = '#47ff9c'; c.fillRect(28, y + 5, 4, 5);
        c.fillStyle = '#0c1016'; c.fillRect(42, y + 4, w - 58, 7);
      }
    });

    const screenBlueTex = makeCanvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#061522'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#18b4d6'; c.font = '13px monospace';
      c.fillText('QINGHE SIEM MONITOR v4.04', 12, 24);
      c.fillStyle = '#4ef2b8';
      for (let i = 0; i < 6; i++) c.fillText(`[04:04:0${i}] NODE_OK :: WATCHING`, 12, 48 + i * 18);
    });

    const screenRedTex = makeCanvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#240407'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ff3838'; c.font = 'bold 16px monospace';
      c.fillText('CRITICAL: 0404 锁魂阵', 16, 36);
      c.font = '13px monospace'; c.fillStyle = '#ff9999';
      c.fillText('RESIGNATION -> DENY ALL', 16, 68);
      c.fillText('PID 0404: 李慧敏 (LOCKED)', 16, 96);
      c.fillText('// 看到快跑 —— LHM', 16, 128);
    });

    const talismanTex = makeCanvasTex(128, 256, (c, w, h) => {
      c.fillStyle = '#f6cc3e'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#9c140c'; c.lineWidth = 7; c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#a8130b'; c.font = 'bold 34px SimSun,serif'; c.textAlign = 'center';
      c.fillText('敕令', w / 2, 58);
      c.font = 'bold 42px SimSun,serif';
      c.fillText('镇', w / 2, 118); c.fillText('魂', w / 2, 170); c.fillText('符', w / 2, 222);
    });

    return {
      wallTex, bloodWallTex, floorTex, ceilTex, serverTex, screenBlueTex, screenRedTex, talismanTex,
      hrGhost: loadImg('hr_ghost'),
      hrNormal: loadImg('hr_normal'),
      candidateNormal: loadImg('candidate_normal'),
      lobbyGhost: loadImg('lobby_ghost'),
      officeGhost: loadImg('office_ghost'),
      corridorGhost: loadImg('corridor_ghost'),
      faceJumpscare: loadImg('face_jumpscare')
    };
  }

  function gridToWorld(gx, gz) {
    return { x: gx * CELL, z: gz * CELL };
  }

  function buildWorld(scene) {
    const tex = createTextures();
    const rows = MAP_ROWS.length, cols = MAP_ROWS[0].length;
    const grid = MAP_ROWS.map(r => r.split(''));

    // 地板与天花板
    const floorW = cols * CELL, floorD = rows * CELL;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(floorW, floorD),
      new THREE.MeshStandardMaterial({ map: tex.floorTex, roughness: .58, metalness: .18 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(floorW / 2 - CELL / 2, 0, floorD / 2 - CELL / 2);
    scene.add(floor);

    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(floorW, floorD),
      new THREE.MeshStandardMaterial({ map: tex.ceilTex, roughness: .92, metalness: .05 })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(floorW / 2 - CELL / 2, WALL_H, floorD / 2 - CELL / 2);
    scene.add(ceil);

    const wallGeo = new THREE.BoxGeometry(CELL, WALL_H, CELL);
    const wallMat = new THREE.MeshStandardMaterial({ map: tex.wallTex, roughness: .88 });
    const bloodWallMat = new THREE.MeshStandardMaterial({ map: tex.bloodWallTex, roughness: .85 });

    const colliders = []; // { x, z, hw, hd, doorId? }
    const doors = {};     // doorId -> { mesh, closedX, closedZ, openOffset, isOpen, collider, label, gx, gz }
    const lights = [];    // 走廊与房间闪烁灯管
    const interactables = []; // 可按 E 交互的 3D 物体
    let spawn = { x: 11 * CELL, z: 20 * CELL };

    // 辅助函数：放工位桌+发光显示器
    function addDesk(gx, gz, is0404 = false) {
      const p = gridToWorld(gx, gz);
      const grp = new THREE.Group();
      grp.position.set(p.x, 0, p.z);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, .1, .9), new THREE.MeshStandardMaterial({ color: is0404 ? 0x3b1f1f : 0x2c323b, roughness: .7 }));
      top.position.y = .78; grp.add(top);
      const legGeo = new THREE.BoxGeometry(.09, .78, .09);
      const legMat = new THREE.MeshStandardMaterial({ color: 0x171a20 });
      [[-.75, -.36], [.75, -.36], [-.75, .36], [.75, .36]].forEach(([lx, lz]) => {
        const l = new THREE.Mesh(legGeo, legMat); l.position.set(lx, .39, lz); grp.add(l);
      });
      // 发光电脑屏
      const scr = new THREE.Mesh(
        new THREE.BoxGeometry(.78, .48, .05),
        new THREE.MeshBasicMaterial({ map: is0404 ? tex.screenRedTex : tex.screenBlueTex })
      );
      scr.position.set(0, 1.12, -.16); grp.add(scr);
      const scrLight = new THREE.PointLight(is0404 ? 0xff2222 : 0x1680a8, is0404 ? 1.9 : .55, is0404 ? 7.5 : 4.2);
      scrLight.position.set(0, 1.25, .2); grp.add(scrLight);

      if (is0404) {
        // 靠窗第四把椅子
        const seat = new THREE.Mesh(new THREE.BoxGeometry(.56, .08, .56), new THREE.MeshStandardMaterial({ color: 0x3a0f12 }));
        seat.position.set(0, .48, .66); grp.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(.56, .75, .08), new THREE.MeshStandardMaterial({ color: 0x2c0a0d }));
        back.position.set(0, .86, .92); grp.add(back);
      }
      scene.add(grp);
      colliders.push({ x: p.x, z: p.z, hw: .92, hd: .55 });
      return grp;
    }

    function addServerRack(gx, gz) {
      const p = gridToWorld(gx, gz);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 2.55, 1.15),
        new THREE.MeshStandardMaterial({ map: tex.serverTex, roughness: .45, metalness: .55, emissive: 0x0a141c })
      );
      mesh.position.set(p.x, 1.275, p.z);
      scene.add(mesh);
      colliders.push({ x: p.x, z: p.z, hw: .66, hd: .66 });
    }

    function addDoor(id, gx, gz, vertical, colorHex, label) {
      const p = gridToWorld(gx, gz);
      const geo = vertical ? new THREE.BoxGeometry(.24, WALL_H, CELL) : new THREE.BoxGeometry(CELL, WALL_H, .24);
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: .32, metalness: .5, transparent: true, opacity: .88, emissive: colorHex, emissiveIntensity: .18 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(p.x, WALL_H / 2, p.z);
      scene.add(mesh);
      const col = { x: p.x, z: p.z, hw: vertical ? .35 : CELL / 2, hd: vertical ? CELL / 2 : .35, active: true, doorId: id };
      colliders.push(col);
      const dObj = { id, mesh, closedX: p.x, closedZ: p.z, vertical, isOpen: false, collider: col, label, gx, gz };
      doors[id] = dObj;
      // 门锁红绿指示灯
      const led = new THREE.PointLight(0xff2020, .8, 4.5);
      led.position.set(p.x, 2.2, p.z); scene.add(led);
      dObj.led = led;
    }

    // 遍历地图建墙与陈设
    for (let z = 0; z < rows; z++) {
      for (let x = 0; x < cols; x++) {
        const ch = grid[z][x];
        const p = gridToWorld(x, z);
        if (ch === '#') {
          const isBlood = (x === 1 && z === 16) || (x === 11 && z === 1) || (x === 23 && z === 5) || (x === 6 && z === 13);
          const m = new THREE.Mesh(wallGeo, isBlood ? bloodWallMat : wallMat);
          m.position.set(p.x, WALL_H / 2, p.z);
          scene.add(m);
          colliders.push({ x: p.x, z: p.z, hw: CELL / 2, hd: CELL / 2 });
        } else if (ch === 'E') {
          spawn = { x: p.x, z: p.z };
        } else if (ch === 'C') {
          addDesk(x, z, false);
        } else if (ch === '4') {
          addDesk(x, z, true);
        } else if (ch === 'K') {
          addServerRack(x, z);
        } else if (ch === 'D') {
          addDoor('main_door', x, z, false, 0x16444b, '4 层电子门禁玻璃门（需密码 1125）');
        } else if (ch === 'S') {
          addDoor('chamber_door', x, z, false, 0x3b171b, '北侧恒温暗间铁门（需破除生魂封锁）');
        } else if (ch === 'B') {
          addDoor('boss_door', x, z, true, 0x5c1118, '404 玻璃面试间（需先拔除三枚镇魂钉并救出陈一诺）');
        }
      }
    }

    // 404 面试间内放一张长条会议桌（留出宽敞绕柱走位空间！）
    const bossTbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, .82, 4.4), new THREE.MeshStandardMaterial({ color: 0x261214, roughness: .65 }));
    bossTbl.position.set(20.8 * CELL, .41, 5.2 * CELL);
    scene.add(bossTbl);
    colliders.push({ x: 20.8 * CELL, z: 5.2 * CELL, hw: .78, hd: 2.25 });

    // 走廊和主要区域天花板闪烁荧光灯（极暗恐怖氛围，全靠手电筒+忽明忽暗的冷白/血红应急灯！）
    const lightSpots = [
      { gx: 11, gz: 19, color: 0x99ccbb, base: .55, dist: 11, flicker: .12 }, // 电梯厅
      { gx: 11, gz: 12, color: 0x9ab8c8, base: .48, dist: 12, flicker: .35 }, // 中央长廊(声控剧烈闪烁)
      { gx: 3, gz: 16, color: 0xcc3333, base: .42, dist: 10, flicker: .45 },  // 西翼血镜档案廊
      { gx: 21, gz: 16, color: 0xbba47a, base: .40, dist: 10, flicker: .18 }, // 东翼茶水间
      { gx: 11, gz: 6, color: 0x4488aa, base: .45, dist: 14, flicker: .28 },  // 安全运营中心
      { gx: 2.5, gz: 7, color: 0xcc2222, base: .35, dist: 10, flicker: .5 },  // 机房重地
      { gx: 20.5, gz: 5, color: 0xaa1a22, base: .52, dist: 15, flicker: .32 } // 404 面试间
    ];
    lightSpots.forEach(ls => {
      const p = gridToWorld(ls.gx, ls.gz);
      const pl = new THREE.PointLight(ls.color, ls.base, ls.dist, 1.6);
      pl.position.set(p.x, WALL_H - .32, p.z);
      scene.add(pl);
      const tube = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, .07, .18),
        new THREE.MeshBasicMaterial({ color: ls.color })
      );
      tube.position.set(p.x, WALL_H - .05, p.z);
      scene.add(tube);
      lights.push({ light: pl, tube, base: ls.base, color: ls.color, flicker: ls.flicker, phase: Math.random() * 10 });
    });

    // 创建 3D 可交互发光道具（证物、三枚黑狗血镇魂钉、陈一诺肉身、三处记忆残影）
    function addProp(cfg) {
      const p = gridToWorld(cfg.gx, cfg.gz);
      const grp = new THREE.Group();
      grp.position.set(p.x, cfg.y || 0, p.z);

      let mesh;
      if (cfg.kind === 'nail') {
        // 诡异渗血发红光的3D镇魂钉 + 飘浮阴气符阵环
        mesh = new THREE.Mesh(
          new THREE.ConeGeometry(.14, .75, 6),
          new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: 0xd91616, emissiveIntensity: .9, metalness: .7 })
        );
        mesh.rotation.x = Math.PI; mesh.position.y = .45;
        grp.add(mesh);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(.42, .035, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0xff2b2b })
        );
        ring.rotation.x = Math.PI / 2; ring.position.y = .06; grp.add(ring);
        const pl = new THREE.PointLight(0xff1e1e, 1.4, 6); pl.position.y = .7; grp.add(pl);
      } else if (cfg.kind === 'memory') {
        // 暖琥珀色悬浮记忆残影光球 + 李慧敏半透明肖像
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.hrNormal, transparent: true, opacity: .78, color: 0xffd599 }));
        sp.scale.set(1.15, 1.5, 1); sp.position.y = 1.45; grp.add(sp);
        const pl = new THREE.PointLight(0xffb84d, 1.3, 6.5); pl.position.y = 1.5; grp.add(pl);
        mesh = sp;
      } else if (cfg.kind === 'body') {
        // 恒温暗间昏迷的陈一诺（肖像看板+暖色护盾光）
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.candidateNormal, transparent: true, opacity: .94 }));
        sp.scale.set(1.15, 1.4, 1); sp.position.y = 1.1; grp.add(sp);
        const pl = new THREE.PointLight(0x52e5b5, 1.2, 6); pl.position.y = 1.3; grp.add(pl);
        mesh = sp;
      } else {
        // 证物文件夹 / 物品 + 微弱金光标记（不突兀、黑暗中用手电扫到会微微反光）
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(.42, .08, .32),
          new THREE.MeshStandardMaterial({ color: 0xd9c28a, emissive: 0xc99626, emissiveIntensity: .45, roughness: .6 })
        );
        mesh.position.y = cfg.onDesk ? .88 : .18;
        grp.add(mesh);
        const beam = new THREE.Mesh(
          new THREE.OctahedronGeometry(.11),
          new THREE.MeshBasicMaterial({ color: 0xffe07d, transparent: true, opacity: .82 })
        );
        beam.position.y = (cfg.onDesk ? .88 : .18) + .42;
        grp.add(beam);
        cfg.floatMesh = beam;
      }

      scene.add(grp);
      const item = Object.assign({ grp, mesh, x: p.x, z: p.z, done: false }, cfg);
      interactables.push(item);
      return item;
    }

    // 放置 12 处真实 3D 物理交互点（遍布 7 个区域！）
    addProp({ id: 'p_logbook', gx: 10.1, gz: 17.6, onDesk: true, label: '查看【前台保安值班本】', clue: 'c_logbook', note: '值班本停在 2025-11-25：“赵总带黑袍先生上 4 层封楼，仅凭内部维护码【1125】开放电子门禁……”' });
    addProp({ id: 'p_umbrella', gx: 13.8, gz: 19.3, label: '拾取【陈一诺的折叠雨伞】', clue: 'c_umbrella', note: '伞柄贴着蓝色小熊贴纸，伞骨缠着一缕冰冷湿发——一诺确实来过这里，往北边走了！' });
    addProp({ id: 'p_nda', gx: 2.2, gz: 18.8, label: '撬开消防栓拿取【撕碎的保密协议】', clue: 'c_nda', note: '《员工猝死善后保密协议》：2025-11-25 凌晨，李慧敏连续值守14个通宵猝死在0404工位！赵总为了C轮融资勾结邪师封楼锁魂！', scareAfter: true });
    addProp({ id: 'p_coffee', gx: 21.4, gz: 18.2, label: '查看茶水间【陈一诺求救杯垫】', clue: 'c_coffee', note: '杯垫背面急促写着：“李姐没有害我！她把我藏进北侧恒温暗间躲避邪阵，求好心人救救李姐，别杀她！”' });
    addProp({ id: 'p_photo', gx: 21.6, gz: 13.5, label: '拂去灰尘看【2025年会旧合影】', clue: 'c_photo', note: '合影里 47 岁的李慧敏笑得温和，正给实习生递热牛奶。活人的贪婪把她活生生钉死成了鬼。' });
    addProp({ id: 'p_draft', gx: 11.1, gz: 3.7, onDesk: true, label: '查看 0404 主机【未发出的微信草稿】', clue: 'c_draft', note: '收件人【心心（闺女）】：“妈顶完最后几个夜班发了薪水就请假去看你，带件羽绒服……别熬夜早点睡。”发送键停在 04:03。' });
    addProp({ id: 'p_siem', gx: 8.2, gz: 3.5, onDesk: true, label: '拷取【SIEM 锁魂脚本与赵总铁证 U 盘】', clue: 'c_usb', note: '已将赵明坤与邪师勾结的日志、录像全部拷入加密 U 盘！底部留着李慧敏手工敲的注释：“// 看到快跑 —— LHM”。' });

    // 三枚散布在不同阴森区域、必须亲脚走过去拔除的 3D 黑狗血镇魂钉！
    addProp({ id: 'nail_1', kind: 'nail', gx: 2.4, gz: 12.2, label: '拔除【镇魂钉 · 巽位（西翼档案廊）】', clue: 'c_nails', nailNum: 1 });
    addProp({ id: 'nail_2', kind: 'nail', gx: 11.0, gz: 4.3, label: '拔除【镇魂钉 · 离位（0404 靠窗第四椅底）】', nailNum: 2 });
    addProp({ id: 'nail_3', kind: 'nail', gx: 1.8, gz: 8.6, label: '拔除【镇魂钉 · 坤位（机房西侧配电柜）】', nailNum: 3 });

    // 三处 3D 记忆残影（走近按 E 触发第一人称沉浸闪回，大幅增强感化力！）
    addProp({ id: 'mem_1', kind: 'memory', gx: 20.6, gz: 15.2, label: '触碰记忆残影【11月18日 · 被拒的请假】', memText: '【记忆闪回】赵总笑着按住李慧敏的肩：“慧敏，C轮最关键的半个月，夜班先顶上，现在请假？那女儿的助学补贴可没法批。”她攥紧手机，咽下了所有委屈。' });
    addProp({ id: 'mem_2', kind: 'memory', gx: 14.4, gz: 6.8, label: '触碰记忆残影【11月25日 · 凌晨 04:04】', memText: '【记忆闪回】连续第十四个通宵，她捂着胸口倒在0404工位。门外传来赵总与邪师冰冷的声音：“别报警，钉三枚镇魂钉把她留在0404帮公司压运。”' });
    addProp({ id: 'mem_3', kind: 'memory', gx: 4.2, gz: 4.5, label: '触碰记忆残影【11月26日 · 暗间护人】', memText: '【记忆闪回】李慧敏在半鬼半人的剧痛中，把自己的西装披在吓哭的陈一诺身上推进恒温暗间：“快躲好，别出来……姐姐撑不住了……”' });

    // 恒温暗间里的陈一诺肉身
    addProp({ id: 'p_chen_body', kind: 'body', gx: 2.6, gz: 1.6, label: '贴上暖阳护身符，救醒【昏迷的陈一诺】' });

    // 创建手持第一人称 3D 法器模型组（挂在 camera 上！）
    function createViewmodel() {
      const vm = new THREE.Group();

      // 右手：百年雷击桃木剑（木纹剑身 + 铜护手 + 朱砂剑柄 + 红穗）
      const swordGrp = new THREE.Group();
      swordGrp.position.set(.44, -.34, -.66);
      swordGrp.rotation.set(.18, -.32, .12);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(.055, .74, .016),
        new THREE.MeshStandardMaterial({ color: 0x8a4f24, emissive: 0x3b1f06, roughness: .55, metalness: .15 })
      );
      blade.position.y = .34; swordGrp.add(blade);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(.038, .12, 4), new THREE.MeshStandardMaterial({ color: 0xc27b34, emissive: 0x6b3a08 }));
      tip.position.y = .76; tip.rotation.y = Math.PI / 4; swordGrp.add(tip);
      // 剑身七星金钉
      for (let i = 0; i < 5; i++) {
        const star = new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe270 }));
        star.position.set(0, .16 + i * .12, .01); swordGrp.add(star);
      }
      const guard = new THREE.Mesh(new THREE.BoxGeometry(.18, .035, .04), new THREE.MeshStandardMaterial({ color: 0xd4a438, metalness: .7, roughness: .3 }));
      guard.position.y = -.03; swordGrp.add(guard);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(.02, .022, .18, 8), new THREE.MeshStandardMaterial({ color: 0x7c1610 }));
      hilt.position.y = -.13; swordGrp.add(hilt);
      vm.add(swordGrp);

      // 左手：清心渡魂铜铃 + 发光黄符
      const leftGrp = new THREE.Group();
      leftGrp.position.set(-.42, -.36, -.62);
      leftGrp.rotation.set(.1, .28, -.1);
      const bellCup = new THREE.Mesh(new THREE.ConeGeometry(.075, .13, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xe3b848, metalness: .8, roughness: .25, side: THREE.DoubleSide }));
      bellCup.position.y = .02; leftGrp.add(bellCup);
      const bellHandle = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .13, 8), new THREE.MeshStandardMaterial({ color: 0xc49228, metalness: .7 }));
      bellHandle.position.y = .13; leftGrp.add(bellHandle);
      const talCard = new THREE.Mesh(new THREE.PlaneGeometry(.12, .22), new THREE.MeshBasicMaterial({ map: tex.talismanTex, side: THREE.DoubleSide }));
      talCard.position.set(.1, .08, -.02); talCard.rotation.z = -.18; leftGrp.add(talCard);
      vm.add(leftGrp);

      return { root: vm, sword: swordGrp, left: leftGrp };
    }

    return { CELL, WALL_H, rows, cols, grid, spawn, colliders, doors, lights, interactables, tex, gridToWorld, createViewmodel };
  }

  return { CELL, WALL_H, MAP_ROWS, buildWorld };
})();
