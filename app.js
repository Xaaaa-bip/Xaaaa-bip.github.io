/* 大厂直聘 · 原创网页恐怖游戏主逻辑（BOSS 直聘风格原创复刻，不使用目标站素材与代码） */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app'), body = document.body;
const KEY = 'dachang_zhipin_daoshi_v2';
const pad = n => String(n).padStart(2, '0');
const nowStr = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const rnd = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[<>&\"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '\"': '&quot;', "'": '&#39;' }[c]));
const A = n => 'assets/' + n + '.jpg';
const fresh = () => ({ lv: 0, acts: 0, name: '', from: '', applied: false, chat: 0, clues: [], views: 0, ended: false, tip: false, forced: false, dialogs: 0, white: false, start: Date.now(), lvAt: Date.now(), actsAt: 0, city: '北京', nudged: false, taoist: true, merit: 0, preDmg: 0, preRedeem: 0, purified: false, endingType: '' });
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (_) { S = fresh(); }
const fromUrl = (new URLSearchParams(location.search).get('from') || '').replace(/[<>'\"&]/g, '').trim().slice(0, 10);
if (fromUrl && fromUrl !== S.from) { S = fresh(); S.from = fromUrl; }
if (location.hash === '#reset') { S = fresh(); S.from = fromUrl; location.hash = '#/'; }
if (S.lv === 4) S.lv = 3;
if (S.lv === 5) { S.lv = 0; S.ended = true; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { } };
const sinceLv = () => (Date.now() - S.lvAt) / 1000;
const playerName = () => S.name ? (S.taoist && !/道长|天师|真人/.test(S.name) ? S.name + '道长' : S.name) : (S.taoist ? '清风道长' : '新同事');

/* ---------- 道士法术视觉特效与法器袋 ---------- */
function fxTalisman(text = '急急如律令', x = innerWidth / 2, y = innerHeight / 2) {
  const el = document.createElement('div');
  el.className = 'fly-talisman';
  el.style.left = x + 'px'; el.style.top = y + 'px';
  el.innerHTML = text.split('').slice(0, 5).join('<br>');
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 980);
}
function fxSlash(x = innerWidth / 2, y = innerHeight / 2) {
  const el = document.createElement('div');
  el.className = 'slash-fx';
  el.style.left = x + 'px'; el.style.top = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 420);
}
function fxThunder() {
  const el = document.createElement('div');
  el.className = 'thunder-fx';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 620);
}
function fxPop(txt, cls = 'atk', x = innerWidth / 2, y = innerHeight * .38) {
  const el = document.createElement('div');
  el.className = 'dmg-pop ' + cls;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  el.textContent = txt;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
function updateTaoBanner() {
  const tb = $('#taoBannerText'), dot = $('#taoDot');
  if (!tb) return;
  if (S.purified) {
    tb.innerHTML = `✨ <b>青禾安全 4 层已彻底超度净化！</b> ${esc(playerName())} 功德 <b>${S.merit}</b> · 李慧敏与陈一诺已含笑下班归去。`;
    if (dot) dot.classList.remove('on');
    return;
  }
  if (!S.taoist) {
    tb.innerHTML = `当前为「普通求职者模式」——如需体验打鬼与感化路线，点右侧打开法器袋重新亮出道牒。`;
    return;
  }
  tb.innerHTML = `身份：<b>${esc(playerName())}</b> · 功德 <b>${S.merit}</b> · 已削弱女鬼怨气 <b>-${S.preDmg}</b> · 初始感化 <b>+${S.preRedeem}%</b>（可随时直上 4 层打鬼感化！）`;
  if (dot) dot.classList.add('on');
}
function taoistModal() {
  SFX.init();
  const m = modal(`<span class='m-x'>×</span><div class='m-h' style='color:#8f4d00'>☯️ 茅山道长法器袋 · 除祟与感化线</div><div class='m-b'>
    <p style='font-size:13px;color:#555;line-height:1.7;margin:0 0 10px'>青禾安全 4 层怨气未散：先以<b>桃木剑 / 镇魂黄符 / 五雷正法</b>攻破女鬼煞气护盾，待其执念动摇后，再以<b>清心渡魂铃</b>三连开解，感化渡她准点下班！</p>
    <div style='background:#fff8e4;border:1px solid #e6c263;border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.8;margin-bottom:12px'>
      <div><b>当前道号：</b>${esc(playerName())}　|　<b>功德值：</b><span style='color:#b06500'>${S.merit}</span></div>
      <div><b>预削怨气：</b>-${S.preDmg} HP（网页反击/探索可削弱 Boss）　|　<b>预积感化：</b>+${S.preRedeem}%</div>
      <div><b>随身法宝：</b>🗡️ 百年桃木剑 · 📜 天师镇魂符 · ⚡ 五雷掌印 · 🔔 清心渡魂铃</div>
    </div>
    <label style='display:block;font-size:12px;color:#666;margin-bottom:4px'>自定义道号（可选）</label>
    <div style='display:flex;gap:8px;margin-bottom:14px'><input id='daoInput' maxlength='10' value='${esc(S.name)}' placeholder='例如：九叔 / 清风 / 张天师' style='flex:1;padding:7px 10px;border:1px solid #ddd;border-radius:6px'><a class='btn line' id='daoSave'>保存道号</a></div>
    <div class='m-btns' style='flex-wrap:wrap'>
      <a class='btn tao' id='taoGoBattle'>⚡ 立即上 4 层开坛打鬼 / 感化</a>
      <a class='btn mercy' id='taoCleanPage'>🧹 甩符净化当前页面阴气</a>
      <a class='btn line' id='taoToggleMode'>${S.taoist ? '收起法器（切回原版恐怖）' : '☯️ 重新亮出道牒（开启道士线）'}</a>
    </div></div>`);
  m.querySelector('#daoSave').onclick = () => {
    S.name = m.querySelector('#daoInput').value.trim().slice(0, 10); save(); updateTaoBanner();
    toast('道号已更新为：' + playerName()); closeModal();
  };
  m.querySelector('#taoGoBattle').onclick = () => { S.taoist = true; save(); closeModal(); startTaoistVR(); };
  m.querySelector('#taoCleanPage').onclick = () => {
    closeModal(); SFX.talisman(); fxTalisman('敕令破煞');
    document.querySelectorAll('.blood').forEach(el => el.classList.remove('blood'));
    $('#lurker').classList.remove('on');
    S.merit += 5; S.preDmg = Math.min(35, S.preDmg + 5); save(); updateTaoBanner();
    toast('✨ 敕令金光扫过！页面血字退散，女鬼怨气 -5，功德 +5');
  };
  m.querySelector('#taoToggleMode').onclick = () => {
    S.taoist = !S.taoist; save(); updateTaoBanner(); closeModal();
    toast(S.taoist ? '☯️ 道长已重新亮出道牒！可随时打鬼感化' : '已收起法器，切回原版普通求职者恐怖模式');
    route();
  };
}

/* ---------- 岗位数据（网络安全 / 开发 / 运维） ---------- */
const NORMAL_JOBS = [
  { id: 's1', title: '渗透测试工程师', salary: '25-40K·14薪', salaryMin: 25, salaryMax: 40, company: '星盾安全', logo: '星', industry: '网络安全', stage: 'B轮', size: '100-499人', areaIdx: 0, exp: '3-5年', edu: '本科', type: '渗透测试', group: '安全', tags: ['五险一金', '双休', '攻防演练', '年终奖'], boss: '王振宇', bossTitle: '安全负责人', time: '刚刚活跃', posted: 0, hot: true },
  { id: 's2', title: '安全运营工程师', salary: '18-30K·13薪', salaryMin: 18, salaryMax: 30, company: '云脉数据', logo: '云', industry: '云计算/安全服务', stage: 'C轮', size: '500-999人', areaIdx: 1, exp: '1-3年', edu: '本科', type: '安全运营', group: '安全', tags: ['五险一金', '夜班补贴', 'SIEM', '带薪年假'], boss: '周敏', bossTitle: '安全运营主管', time: '5分钟前活跃', posted: 1 },
  { id: 's3', title: '高级安全开发工程师（Go）', salary: '30-45K·15薪', salaryMin: 30, salaryMax: 45, company: '澜舟网络', logo: '澜', industry: '网络安全', stage: 'D轮', size: '1000-9999人', areaIdx: 2, exp: '3-5年', edu: '本科', type: '安全开发', group: '安全', tags: ['股票期权', '弹性工作', '代码审计', '年度体检'], boss: '陈默', bossTitle: '安全研发负责人', time: '今日活跃', posted: 0, hot: true },
  { id: 's4', title: '红队攻防工程师', salary: '35-55K·16薪', salaryMin: 35, salaryMax: 55, company: '玄铁实验室', logo: '玄', industry: '网络安全', stage: 'A轮', size: '50-99人', areaIdx: 3, exp: '3-5年', edu: '本科', type: '渗透测试', group: '安全', tags: ['攻防演练', '奖金丰厚', '技术氛围', '出国参会'], boss: '林越', bossTitle: '攻防实验室负责人', time: '1小时前活跃', posted: 2 },
  { id: 's5', title: '等保测评师', salary: '15-25K·13薪', salaryMin: 15, salaryMax: 25, company: '安衡测评', logo: '安', industry: '检测认证', stage: '不需要融资', size: '100-499人', areaIdx: 4, exp: '1-3年', edu: '本科', type: '安全服务', group: '安全', tags: ['双休', '证书补贴', '项目奖金', '带薪培训'], boss: '赵倩', bossTitle: '测评部经理', time: '30分钟前活跃', posted: 1 },
  { id: 's6', title: '应用安全工程师', salary: '25-40K·14薪', salaryMin: 25, salaryMax: 40, company: '深瞳科技', logo: '深', industry: '金融科技', stage: '已上市', size: '1000-9999人', areaIdx: 5, exp: '3-5年', edu: '本科', type: '安全开发', group: '安全', tags: ['六险一金', '股票期权', 'SAST/DAST', '年度体检'], boss: '顾言', bossTitle: '应用安全负责人', time: '刚刚活跃', posted: 0, hot: true },
  { id: 's7', title: '运维开发工程师', salary: '22-35K·14薪', salaryMin: 22, salaryMax: 35, company: '潮汐云', logo: '潮', industry: '云计算', stage: 'B轮', size: '100-499人', areaIdx: 0, exp: '1-3年', edu: '本科', type: '运维开发', group: '运维', tags: ['K8s', 'Prometheus', '双休', '弹性工作'], boss: '韩松', bossTitle: '运维负责人', time: '10分钟前活跃', posted: 3 },
  { id: 's8', title: 'SRE 站点可靠性工程师', salary: '28-45K·15薪', salaryMin: 28, salaryMax: 45, company: '北辰信息', logo: '北', industry: '企业服务', stage: 'C轮', size: '500-999人', areaIdx: 1, exp: '3-5年', edu: '本科', type: '运维开发', group: '运维', tags: ['SLO', '可观测性', '年终奖', '餐补'], boss: '许川', bossTitle: 'SRE 负责人', time: '今日活跃', posted: 1 },
  { id: 's9', title: '后端开发工程师（Go）', salary: '25-40K·14薪', salaryMin: 25, salaryMax: 40, company: '山海云', logo: '山', industry: '云计算', stage: 'B轮', size: '100-499人', areaIdx: 2, exp: '3-5年', edu: '本科', type: '后端开发', group: '开发', tags: ['Golang', '微服务', '股票期权', '下午茶'], boss: '沈拓', bossTitle: '技术合伙人', time: '刚刚活跃', posted: 0 },
  { id: 's10', title: '前端开发工程师（安全平台）', salary: '20-35K·13薪', salaryMin: 20, salaryMax: 35, company: '白泽数据', logo: '白', industry: '大数据', stage: 'A轮', size: '100-499人', areaIdx: 3, exp: '1-3年', edu: '本科', type: '前端开发', group: '开发', tags: ['React', '安全平台', '双休', '年度体检'], boss: '苏晴', bossTitle: '前端负责人', time: '2小时前活跃', posted: 2 },
  { id: 's11', title: '数据安全合规顾问', salary: '20-32K·13薪', salaryMin: 20, salaryMax: 32, company: '安澜咨询', logo: '澜', industry: '数据安全', stage: '不需要融资', size: '100-499人', areaIdx: 4, exp: '3-5年', edu: '本科', type: '数据安全', group: '数据', tags: ['等保', 'GDPR', '双休', '项目奖金'], boss: '何静', bossTitle: '合规总监', time: '今日活跃', posted: 1 },
  { id: 's12', title: '安全服务工程师（驻场）', salary: '16-26K·13薪', salaryMin: 16, salaryMax: 26, company: '云枢科技', logo: '枢', industry: '安全服务', stage: 'B轮', size: '500-999人', areaIdx: 5, exp: '1-3年', edu: '大专', type: '安全服务', group: '安全', tags: ['驻场补贴', '五险一金', '带薪年假', '等保'], boss: '郑凯', bossTitle: '交付经理', time: '3小时前活跃', posted: 4 }
];
const CURSED = {
  id: 'j404', title: '夜间安全运营工程师', salary: '44K·14薪', salaryMin: 44, salaryMax: 44,
  company: '青禾安全', logo: '青', industry: '网络安全', stage: 'C轮', size: '500-999人', areaIdx: 0,
  exp: '经验不限', edu: '学历不限', type: '安全运营', group: '安全',
  tags: ['无经验', '今晚面试', '入职即转正', '包住宿'], boss: '李慧敏', bossTitle: '招聘总监',
  time: '1年前活跃', posted: 365, special: true,
  desc: [
    '【岗位职责】负责夜间安全运营中心值守，监控 SIEM 告警、巡检机房与门禁记录，完成夜间值班日志。',
    '【任职要求】经验不限，学历不限；能适应 22:00 - 次日 04:04 的夜班；胆子大，能独立处理凌晨告警。',
    '【薪酬福利】44K·14薪，入职即转正，提供员工宿舍、夜宵与夜间交通补贴。',
    '【工作地点】青禾安全 4 层 安全运营中心（0404 工位）。'
  ]
};
const allJobs = () => [CURSED, ...NORMAL_JOBS];
const jobById = id => allJobs().find(j => j.id === id) || NORMAL_JOBS[0];
const normalTitle = j => S.lv >= 3 ? (j.special ? '夜间安全运营工程师 · 你的工位已保留' : rnd(['夜间安全运营工程师', '夜间监控专员', '四层值守专员', '永不离职工程师'])) : j.title;
const salaryOf = j => S.lv >= 3 ? (j.special ? '你·永久' : rnd(['44K·14薪', '4层·永久', '你·月结'])) : j.salary;

/* ---------- 城市与地理定位 ---------- */
const CITY_DATA = {
  北京: ['望京', '国贸', '朝阳', '海淀', '丰台', '西二旗'], 上海: ['张江', '徐汇', '静安', '杨浦', '漕河泾', '五角场'],
  深圳: ['南山', '科技园', '福田', '宝安', '龙华', '前海'], 广州: ['天河', '珠江新城', '海珠', '番禺', '白云', '黄埔'],
  杭州: ['滨江', '西湖', '余杭', '未来科技城', '拱墅', '萧山'], 成都: ['高新', '天府三街', '武侯', '锦江', '青羊', '双流'],
  重庆: ['渝北', '观音桥', '江北嘴', '沙坪坝', '南岸', '九龙坡'], 武汉: ['光谷', '武昌', '汉口', '洪山', '汉阳', '东湖高新'],
  南京: ['软件大道', '新街口', '江宁', '建邺', '鼓楼', '雨花台'], 西安: ['高新', '雁塔', '碑林', '未央', '曲江', '长安'],
  苏州: ['工业园区', '姑苏', '高新区', '吴中', '相城', '吴江'], 天津: ['滨海新区', '和平', '南开', '河西', '西青', '武清'],
  长沙: ['岳麓', '麓谷', '芙蓉', '天心', '雨花', '开福'], 郑州: ['金水', '郑东新区', '高新', '二七', '中原', '管城'],
  青岛: ['市南', '崂山', '黄岛', '市北', '李沧', '城阳'], 厦门: ['思明', '湖里', '集美', '软件园二期', '海沧', '同安'],
  合肥: ['蜀山', '高新', '包河', '庐阳', '瑶海', '经开'], 济南: ['历下', '高新', '市中', '槐荫', '天桥', '历城'],
  东莞: ['松山湖', '南城', '东城', '长安', '虎门', '厚街'], 佛山: ['南海', '禅城', '顺德', '三水', '高明', '千灯湖'],
  宁波: ['鄞州', '海曙', '江北', '镇海', '北仑', '东部新城'], 无锡: ['新吴', '滨湖', '梁溪', '锡山', '惠山', '经开'],
  福州: ['鼓楼', '台江', '仓山', '晋安', '马尾', '软件园'], 珠海: ['香洲', '横琴', '金湾', '斗门', '高新', '唐家湾'],
  昆明: ['五华', '盘龙', '官渡', '西山', '呈贡', '高新'], 大连: ['高新', '中山', '沙河口', '西岗', '甘井子', '金州'],
  沈阳: ['和平', '沈河', '浑南', '铁西', '皇姑', '大东'], 石家庄: ['长安', '桥西', '新华', '裕华', '高新', '正定'],
  南昌: ['红谷滩', '青山湖', '西湖', '东湖', '高新', '新建'], 贵阳: ['观山湖', '云岩', '南明', '花溪', '白云', '贵安'],
  南宁: ['青秀', '西乡塘', '江南', '良庆', '兴宁', '五象'], 海口: ['龙华', '美兰', '秀英', '琼山', '江东', '西海岸'],
  太原: ['小店', '迎泽', '杏花岭', '万柏林', '晋源', '综改']
};
const CITY_COORDS = {
  北京: [39.9042, 116.4074], 上海: [31.2304, 121.4737], 深圳: [22.5431, 114.0579], 广州: [23.1291, 113.2644],
  杭州: [30.2741, 120.1551], 成都: [30.5728, 104.0668], 重庆: [29.563, 106.5516], 武汉: [30.5928, 114.3055],
  南京: [32.0603, 118.7969], 西安: [34.3416, 108.9398], 苏州: [31.2989, 120.5853], 天津: [39.3434, 117.3616],
  长沙: [28.2282, 112.9388], 郑州: [34.7466, 113.6253], 青岛: [36.0671, 120.3826], 厦门: [24.4798, 118.0894],
  合肥: [31.8206, 117.2272], 济南: [36.6512, 117.1201], 东莞: [23.0207, 113.7518], 佛山: [23.0218, 113.1219],
  宁波: [29.8683, 121.544], 无锡: [31.4912, 120.3119], 福州: [26.0745, 119.2965], 珠海: [22.2707, 113.5767],
  昆明: [25.0389, 102.7183], 大连: [38.914, 121.6147], 沈阳: [41.8057, 123.4315], 石家庄: [38.0428, 114.5149],
  南昌: [28.682, 115.8579], 贵阳: [26.647, 106.6302], 南宁: [22.817, 108.3665], 海口: [20.044, 110.1999],
  太原: [37.8706, 112.5489]
};
let cityName = CITY_DATA[S.city] ? S.city : '北京';
const cityAreas = () => CITY_DATA[cityName] || CITY_DATA['北京'];
const areaOf = j => j.special ? cityName + ' ' + cityAreas()[0] + ' 4层' : cityName + ' ' + cityAreas()[j.areaIdx % cityAreas().length];
const AREA_CODE = { 北京: '010', 上海: '021', 深圳: '0755', 广州: '020', 杭州: '0571', 成都: '028', 重庆: '023', 武汉: '027', 南京: '025', 西安: '029', 苏州: '0512', 天津: '022', 长沙: '0731', 郑州: '0371', 青岛: '0532', 厦门: '0592', 合肥: '0551', 济南: '0531', 东莞: '0769', 佛山: '0757', 宁波: '0574', 无锡: '0510', 福州: '0591', 珠海: '0756', 昆明: '0871', 大连: '0411', 沈阳: '024', 石家庄: '0311', 南昌: '0791', 贵阳: '0851', 南宁: '0771', 海口: '0898', 太原: '0351' };
const funeralInfo = () => ({ name: cityName + '青安殡仪服务中心', tel: (AREA_CODE[cityName] || '010') + '-4444 0404', addr: cityName + '市' + cityAreas()[0] + '青安路4号' });
const jobPlace = () => cityName + ' ' + cityAreas()[0] + ' 青禾安全 4 层';
const distKm = (a, b) => { const R = 6371, rad = d => d * Math.PI / 180; const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]); const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) * Math.sin(dLng / 2); return 2 * R * Math.asin(Math.sqrt(s)); };
function nearestCity(lat, lng) {
  let best = null, bd = 1e9;
  Object.keys(CITY_COORDS).forEach(c => { const d = distKm([lat, lng], CITY_COORDS[c]); if (d < bd) { bd = d; best = c; } });
  return bd <= 260 ? best : null;
}
function updateCityLabel(txt) { const el = $('#cityNow'); if (el) el.textContent = txt || cityName; }
function setCity(name, rerender = true) {
  if (!CITY_DATA[name]) return;
  cityName = name; S.city = name; save(); updateCityLabel();
  if (rerender && !$('#modalMask').classList.contains('open')) route();
}
function locateCity(manual) {
  if (!navigator.geolocation) { updateCityLabel(); if (manual) toast('当前浏览器不支持定位，请手动选择城市'); return; }
  updateCityLabel('定位中…');
  navigator.geolocation.getCurrentPosition(pos => {
    const c = nearestCity(pos.coords.latitude, pos.coords.longitude);
    updateCityLabel();
    if (c) { const prev = cityName; setCity(c); if (manual || prev !== c) toast('已定位到 ' + c); }
    else if (manual) toast('当前位置不在支持范围内，请手动选择城市');
  }, () => {
    updateCityLabel();
    if (manual) toast('未获取到位置，请手动选择城市');
  }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
}
function cityModal() {
  const m = modal(`<span class='m-x'>×</span><div class='m-h'>选择城市</div><div class='m-b'><div class='city-grid'>${Object.keys(CITY_DATA).map(c => `<span class='${c === cityName ? 'on' : ''}' data-city='${c}'>${c}</span>`).join('')}</div><div class='city-actions'><a class='btn line' id='geoBtn'>使用我的位置</a></div><p class='city-hint'>当前城市：${cityName} · 已支持 33 个城市</p></div>`);
  m.querySelectorAll('[data-city]').forEach(x => x.onclick = () => { closeModal(); setCity(x.dataset.city); act(); });
  const g = m.querySelector('#geoBtn'); if (g) g.onclick = () => { closeModal(); locateCity(true); };
}

/* ---------- 通用组件 ---------- */
function toast(msg, ms = 2300) { const el = $('#toast'); el.innerHTML = msg; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), ms); }
function modal(html, cls = '') { const m = $('#modal'); m.className = 'modal ' + cls; m.innerHTML = html; $('#modalMask').classList.add('open'); const x = m.querySelector('.m-x'); if (x) x.onclick = closeModal; return m; }
function closeModal() { $('#modalMask').classList.remove('open'); }
function act(n = 1) { S.acts += n; save(); check(); }
function clue(tag) {
  if (!S.clues.includes(tag)) S.clues.push(tag); save(); applyLv(false);
  if (S.lv === 2 && S.clues.length === 1) setTimeout(() => { if (S.lv === 2 && !chatBusy) { openChat(); herSay(['你看得好仔细。', '是不是发现照片里多了一个人？']); } }, 5200);
  if (S.lv === 2 && (S.clues.length >= 2 || tag === 'apply') && !clue.pending) { clue.pending = true; setTimeout(() => { if (S.lv === 2) setLv(3); }, tag === 'apply' ? 5000 : 13000); }
}

/* ---------- 职位卡片 ---------- */
function card(j) {
  const cursed = !!j.special, closed = !cursed && S.views >= 3 && S.lv < 2, ghost = S.lv >= 3;
  const chips = [areaOf(j), j.exp, j.edu, j.tags[0]];
  if (cursed && S.from && S.lv < 3) chips.push('前同事' + S.from + '推荐');
  if (cursed && S.ended && S.lv < 3) chips.push('原员工：' + playerName());
  if (ghost) chips[0] = rnd(['已入职', '别回头', '工位已满', '永不离职']);
  const title = normalTitle(j), sal = closed ? '停止招聘' : salaryOf(j);
  return `<div class='job-card ${cursed && S.lv >= 2 ? 'cursed' : ''} ${closed ? 'rented' : ''}' data-job='${j.id}'>
    <div class='sub-li-top'><div class='job-title'>${title}</div><span class='boss-online'>${cursed && S.lv >= 2 ? '0人在线' : '在线'}</span><div class='job-salary'>${sal}</div></div>
    <div class='job-meta-line'>${chips.map((c, i) => (i ? '<i>·</i>' : '') + '<span>' + esc(c) + '</span>').join('')}</div>
    <div class='sub-li-bottom'><span class='avatar co-logo'>${cursed ? `<img src='${A('hr_normal')}'>` : j.logo}</span><div class='co-line'><b>${j.company}</b><small>${j.industry} · ${j.stage} · ${j.size}</small></div><span class='co-side'>${closed ? '已下线' : (cursed ? '急聘' : '刚刚活跃')}</span></div>
  </div>`;
}

/* ---------- 首页 ---------- */
const CATS = [
  { name: '互联网/AI', roles: ['Java', 'C/C++', 'Python', 'Golang', '前端开发', '算法工程师'] },
  { name: '网络安全', roles: ['渗透测试', '安全运营', '安全开发', '等保测评', '应急响应', '代码审计'] },
  { name: '云计算/运维', roles: ['运维工程师', 'SRE', '运维开发', 'Kubernetes', 'DBA', '可观测性'] },
  { name: '产品', roles: ['产品经理', 'B端产品', '数据产品', '产品助理'] },
  { name: '客服/运营', roles: ['客服专员', '用户运营', '内容运营', '社区运营'] },
  { name: '销售', roles: ['销售专员', '大客户销售', '渠道销售', '售前工程师'] },
  { name: '人力/行政/法务', roles: ['HRBP', '招聘专员', '行政专员', '法务专员'] },
  { name: '财务/审计/税务', roles: ['会计', '审计', '税务专员', '财务分析'] },
  { name: '技工/普工', roles: ['普工', '包装工', '学徒工', '设备维护'] },
  { name: '生产制造', roles: ['生产主管', '工艺工程师', '质量工程师', '设备工程师'] }
];
const TABS = ['推荐', '安全运营', '渗透测试', '安全开发', '安全服务', '运维开发', '后端开发', '前端开发', '数据安全'];
let homeTab = '推荐';
function catFlyout(i) {
  const c = CATS[i] || CATS[0], a = cityAreas();
  const rows = [
    ['热门岗位', c.roles.join('　')],
    ['高薪机会', c.roles.slice(0, 3).map(r => '资深' + r).join('　')],
    ['经验不限', c.roles.slice(0, 2).map(r => r + '助理').join('　') + '　' + c.roles[0] + '实习生'],
    [cityName + '热招', a[0] + c.roles[0] + '　' + (a[1] || '') + (c.roles[1] || c.roles[0])]
  ];
  return `<h4>${c.name}</h4>` + rows.map(x => `<div class='fly-row'><b>${x[0]}</b><p>${x[1]}</p></div>`).join('');
}
function promos() {
  const list = [
    { cls: 'p1', small: '安全人才专场', b: '红蓝对抗，缺一个你', p: '渗透测试 · 安全运营 · 应急响应', i: '进入专场', q: '安全' },
    { cls: 'p2', small: '2026 技术春招', b: '技术新锐计划', p: '后端 · 前端 · 算法', i: '投递简历', q: '开发' },
    { cls: 'p3', small: '简历门诊', b: '让简历先过筛', p: '资深招聘官 1v1 诊断', i: '免费诊断', q: '安全运营' },
    { cls: 'p4', small: '云原生专场', b: '把稳定性做到极致', p: 'K8s · SRE · DevOps', i: '查看职位', q: '运维' },
    { cls: 'p5', small: '高薪急招', b: '本周技术岗薪资榜', p: '安全 / 开发 / 运维', i: '查看榜单', q: '安全' }
  ];
  if (S.lv >= 3) list[0] = { cls: 'p1', small: '内部通道', b: '你的工位已经空了太久', p: '安全运营中心 · 4 层 · 0404', i: '进入', q: '安全运营' };
  else if (S.lv >= 2) list[0] = { cls: 'p1', small: '夜间急招', b: '夜班高薪岗，只等你入职', p: '44K·14薪 · 今晚面试 · 入职即转正', i: '立即查看', q: '安全运营' };
  return list;
}
function home() {
  let jobs = NORMAL_JOBS.slice();
  if (S.lv >= 1 || S.ended) jobs.unshift(CURSED); else jobs.splice(2, 0, CURSED);
  if (homeTab !== '推荐') jobs = jobs.filter(j => j.type === homeTab);
  const bad = S.lv >= 2;
  app.innerHTML = `<div class='wrap'>
    <div class='home-cats'>
      <div class='cat-menu'>
        ${CATS.map((c, i) => `<div class='cat-row' data-cat='${i}' data-go='#/jobs'><span>${c.name}</span><small>${c.roles.slice(0, 3).join('　')}</small><em>›</em></div>`).join('')}
        <div class='cat-page'>1 / 2 <b>‹</b><b>›</b></div>
        <div class='cat-flyout' id='catFlyout'>${catFlyout(0)}</div>
      </div>
      <div class='banner-area'>${promos().map(x => `<div class='promo ${x.cls}' data-hot='${x.q}'>${x.cls === 'p1' ? `<svg class='promo-shield' viewBox='0 0 120 140' fill='none' stroke='rgba(255,255,255,.45)' stroke-width='2'><path d='M60 8 108 26v38c0 34-21 55-48 67C33 119 12 98 12 64V26L60 8Z'/><path d='M38 68l15 15 29-31'/></svg>` : ''}<small>${x.small}</small><b>${x.b}</b><p>${x.p}</p><i>${x.i}</i></div>`).join('')}</div>
    </div>
    <section class='hot-jobs'>
      <div class='sec-head'><h2>热招职位</h2><small>根据你的求职偏好推荐</small></div>
      <div class='tabs'>${TABS.map(t => `<span class='${t === homeTab ? 'on' : ''}' data-tab='${t}'>${t}</span>`).join('')}</div>
      <div class='jobs-grid'>${jobs.length ? jobs.map(card).join('') : `<div class='empty'><b>该分类暂无职位</b><p>换个分类看看，或查看全部职位</p><a class='btn line' href='#/jobs'>查看全部职位</a></div>`}</div>
      <div class='list-foot'>已展示 ${jobs.length} 个职位 · <a href='#/jobs'>查看全部职位 ›</a></div>
    </section>
    <div class='stats'><div class='stat'><b>${bad ? '1' : '4,208,441'}</b><span>位招聘者在线</span></div><div class='stat'><b>${bad ? '44K' : '98.7%'}</b><span>${bad ? '夜班专项薪资' : '职位真实率'}</span></div><div class='stat'><b>${bad ? '4层' : '12,000+'}</b><span>${bad ? '面试地点' : '认证企业'}</span></div><div class='stat'><b>${bad ? '0' : '36,842'}</b><span>${bad ? '人离职' : '今日新增职位'}</span></div></div>
    <div class='safety-tip'><b>求职安全提示</b>${S.lv >= 3 ? '大厂直聘不会以任何名义向求职者收取费用。请不要关灯。' : '大厂直聘不会以任何名义向求职者收取费用；如遇押金、培训费、扣押证件等情况，请立即举报。'}</div>
  </div>`;
  clearTimeout(home._peek);
  if ((S.lv >= 1 || S.ended) && S.lv < 3) {
    const flash = () => { const im = $('.job-card[data-job=\'j404\'] .avatar img'); if (!im) return; im.src = A('hr_ghost'); setTimeout(() => { if (document.contains(im)) im.src = A('hr_normal'); }, 360); home._peek = setTimeout(flash, 4200 + Math.random() * 3500); };
    home._peek = setTimeout(flash, 3500);
  }
  const fly = $('#catFlyout');
  $$('.cat-row').forEach(row => row.addEventListener('mouseenter', () => { if (fly) fly.innerHTML = catFlyout(+row.dataset.cat); }));
  $$('.tabs span').forEach(t => t.onclick = () => { homeTab = t.dataset.tab; act(); home(); });
}

/* ---------- 职位列表 ---------- */
let jobFilter = { group: '不限', salary: '不限', exp: '不限', sort: '综合' };
let currentQ = null;
const SALARY_RANGES = { '不限': [0, 999], '10K以下': [0, 10], '10-20K': [10, 20], '20-40K': [20, 40], '40K以上': [40, 999] };
function jobsPage(q = '') {
  if (q !== currentQ) { currentQ = q; jobFilter = { group: '不限', salary: '不限', exp: '不限', sort: '综合' }; }
  let rows = NORMAL_JOBS.slice();
  if (S.lv >= 1) rows.unshift(CURSED);
  const forced = S.lv >= 2 && q;
  if (forced) rows = [CURSED];
  if (!forced) {
    if (jobFilter.group !== '不限') rows = rows.filter(j => j.group === jobFilter.group);
    if (jobFilter.salary !== '不限') { const r = SALARY_RANGES[jobFilter.salary]; rows = rows.filter(j => j.salaryMax >= r[0] && j.salaryMin <= r[1]); }
    if (jobFilter.exp !== '不限') rows = rows.filter(j => j.exp === jobFilter.exp);
    if (q) { const k = q.toLowerCase(); rows = rows.filter(j => (j.title + j.company + j.tags.join('') + j.type).toLowerCase().includes(k)); }
  }
  if (jobFilter.sort === '薪资') rows = rows.slice().sort((a, b) => b.salaryMax - a.salaryMax);
  else if (jobFilter.sort === '最新') rows = rows.slice().sort((a, b) => a.posted - b.posted);
  const groups = ['不限', '安全', '开发', '运维', '数据'];
  const salaryOpts = ['不限', '10K以下', '10-20K', '20-40K', '40K以上'];
  const expOpts = ['不限', '经验不限', '1年以内', '1-3年', '3-5年', '5年以上'];
  app.innerHTML = `<div class='wrap jobs-wrap'>
    <div class='crumb'><a href='#/'>首页</a><i>›</i><a href='#/jobs'>职位</a>${q ? `<i>›</i><span>“${esc(q)}”</span>` : ''}</div>
    <div class='filter'>
      <dl class='filter-row'><dt>职位类型</dt><div>${groups.map(x => `<dd class='${jobFilter.group === x ? 'on' : ''}' data-filter='group' data-value='${x}'>${x}</dd>`).join('')}</div></dl>
      <dl class='filter-row'><dt>薪资待遇</dt><div>${salaryOpts.map(x => `<dd class='${jobFilter.salary === x ? 'on' : ''}' data-filter='salary' data-value='${x}'>${x}</dd>`).join('')}</div></dl>
      <dl class='filter-row'><dt>工作经验</dt><div>${expOpts.map(x => `<dd class='${jobFilter.exp === x ? 'on' : ''}' data-filter='exp' data-value='${x}'>${x}</dd>`).join('')}</div></dl>
    </div>
    <div class='list-head'><div><b>${q ? '“' + esc(q) + '” 的搜索结果' : '推荐职位'}</b><em>共 ${rows.length} 个职位</em></div><div class='sorts'>${['综合', '最新', '薪资'].map(x => `<span class='${jobFilter.sort === x ? 'on' : ''}' data-sort='${x}'>${x}</span>`).join('')}</div></div>
    <div class='job-list full'>${rows.length ? rows.map(card).join('') : `<div class='empty'><b>没有找到符合条件的职位</b><p>试试调整筛选条件，或看看平台推荐</p><a class='btn line' id='clearFilter'>清空筛选</a></div>`}</div>
    <div class='list-foot'>${rows.length ? '已展示全部 ' + rows.length + ' 个职位' : '没有更多了'}</div>
  </div>`;
  $$('.filter-row dd').forEach(d => d.onclick = () => { jobFilter[d.dataset.filter] = d.dataset.value; act(); jobsPage(q); });
  $$('.sorts span').forEach(s => s.onclick = () => { jobFilter.sort = s.dataset.sort; jobsPage(q); });
  const cf = $('#clearFilter'); if (cf) cf.onclick = () => { jobFilter = { group: '不限', salary: '不限', exp: '不限', sort: '综合' }; jobsPage(q); };
}

/* ---------- 职位详情 ---------- */
function detailPage(id) { app.innerHTML = `<div id='detailRoot'></div>`; renderDetail(id, $('#detailRoot')); }
let galSeen = {}, galIndex = 0, galTimer = null;
function renderDetail(id, root) {
  const j = jobById(id), cursed = !!j.special;
  if (!cursed && S.lv < 2) {
    S.views++; save();
    if (S.views >= 4) { toast('该职位刚刚停止招聘，为您推荐仍在急招的夜间高薪岗位', 2600); location.hash = '#/job/j404'; return; }
    if (S.views >= 2 && !S.nudged) { S.nudged = true; save(); setTimeout(() => { if (S.lv < 2 && !chatBusy) { openChat(); herSay(['你刚才看的那几个岗位都招满了。', `青禾安全这个夜间岗还在急招，44K，今晚就能面试。<br><a data-job='j404' style='color:#00a6a7;font-weight:bold'>点我直接查看 ></a>`]); } }, 1800); }
  }
  if (cursed && S.lv < 2 && !S.purified) setLv(2);
  const gallery = cursed ? [['office_normal', '安全运营中心'], ['corridor_normal', '公司走廊'], ['interview_normal', '面试间'], ['desk_normal', '0404 工位']] : [['office_normal', '办公环境'], ['interview_normal', '面试间'], ['corridor_normal', '公司走廊']];
  const reviews = cursed ? [
    ['匿名候选人', '★★', '2026-10-19', '公司照片看着挺正常，但我多点几下，安全运营中心里好像突然多了一个人。可能是光线问题。'],
    ['周先生', '★★★★★', '2026-09-08', '面试流程很快，HR 李老师特别热情，就是面试时间只能约半夜。'],
    ['匿名候选人', '★★★', '2026-07-22', '薪资确实高得离谱，但办公楼晚上太安静了，只能听见机房的蜂鸣声。']
  ] : [
    ['王女士', '★★★★★', '2026-11-03', '沟通效率高，面试官很专业，整体体验不错。'],
    ['匿名候选人', '★★★★', '2026-10-11', '流程规范，反馈速度快。']
  ];
  const desc = cursed ? (S.purified ? [
    '【超度公示】青禾安全 4 层 0404 工位怨气已被 ' + esc(playerName()) + ' 彻底化解。',
    '【前辈寄语】李慧敏与陈一诺已签收《准予下班文书》，告别通宵告警，往生极乐。',
    '【平台提醒】本岗位已永久封存，愿天下打工人准点下班、阳气十足！'
  ] : CURSED.desc.concat(S.lv >= 2 ? ['【补充说明】凌晨 04:04 后如收到“门禁异常”告警，请不要独自前往机房。', `<span class='blood'>【员工守则】入职后不得主动离职。她不喜欢空着的工位。</span>`] : [])) : [
    `【岗位职责】负责${j.title}相关系统的设计、开发与维护，参与${j.type}方向的项目交付与日常值守。`,
    '【任职要求】具备扎实的计算机基础，熟悉常见安全/开发/运维工具链，有良好的沟通与协作能力。',
    '【加分项】有大型项目经验、开源贡献或相关认证（CISP / CISSP / CKA 等）者优先。',
    '【福利待遇】五险一金、带薪年假、年度体检、技术分享与认证补贴。'
  ];
  const bossName = cursed ? '李慧敏' : j.boss, bossTitle = cursed ? '招聘总监' : j.bossTitle;
  const posted = cursed ? (S.lv >= 3 ? '发布于 1 年前 · 该职位仍在招聘' : '发布于 2025-11-28') : '发布于 ' + (j.posted + 2) + ' 天前';
  const same = NORMAL_JOBS.filter(x => x.id !== j.id && x.group === j.group).slice(0, 3);
  const similar = same.concat(NORMAL_JOBS.filter(x => !same.includes(x)).slice(0, 3 - same.length));
  const more = S.lv >= 3 ? '登录查看完整职位描述' : '登录查看完整职位描述';
  root.innerHTML = `<div class='job-hero ${cursed && S.purified ? 'purified-hero' : (cursed && S.lv >= 3 ? 'cursed' : '')}'><div class='wrap'>
    <div class='crumb'><a href='#/'>首页</a><i>›</i><a href='#/jobs'>职位</a><i>›</i><span>${esc(j.type)}</span><i>›</i><span>${esc(normalTitle(j))}</span></div>
    <div class='job-hero-inner'><div class='job-hero-left'>
      <div class='job-status'>${cursed && S.purified ? '已超度 · 阳气满满' : (cursed ? (S.lv >= 2 ? '急聘 · 阴气偏重' : '招聘中') : '招聘中')}</div>
      <div class='title-line'><h1>${cursed && S.purified ? '夜间安全运营工程师 · 已超度封存' : (cursed && S.lv >= 3 ? '夜间安全运营工程师 · 她替你留了位置' : normalTitle(j))}</h1><div class='salary'>${cursed && S.purified ? '功德圆满' : salaryOf(j)}</div></div>
      <div class='base-meta'><span>${areaOf(j)}</span><i>|</i><span>${j.exp}</span><i>|</i><span>${j.edu}</span><i>|</i><span>${j.type}</span></div>
      <div class='welfare'>${Array.from(new Set(j.tags.concat(['五险一金', '带薪年假']))).slice(0, 7).map(t => `<span>${t}</span>`).join('')}</div>
      <div class='hero-actions'><a class='btn line' data-act='fav'>♡ 收藏</a><a class='btn' data-act='chat'>立即沟通</a><a class='btn line' data-act='apply'>投递简历</a>${cursed ? `<a class='btn tao' data-act='tao_vr'>${S.purified ? '☯️ 重温七章渡魂剧情' : '☯️ 接下夜巡委托 · 完整七章剧情'}</a>` : ''}<a class='btn red' data-act='vr'>${cursed && S.lv >= 3 ? '进入面试间（她在等你）' : '视频看公司'}</a></div>
      <div class='hero-meta'>${posted} · 浏览 ${cursed ? (S.lv >= 2 ? '1' : '12,408') : '2,341'} 次 · <a data-act='report'>举报</a> · <a data-act='share'>分享</a></div>
    </div><div class='job-hero-right'><div class='boss-mini'><div class='boss-avatar-wrap'>${cursed ? `<img id='bossImg' src='${A('hr_normal')}'>` : `<span class='avatar boss-avatar'>${j.logo}</span>`}</div><div class='boss-mini-info'><b>${bossName}</b><small>${bossTitle} · ${j.company}</small><em class='online'><i></i>${cursed && S.lv >= 2 ? '最后在线：1 年前' : '在线'}</em></div><a class='btn' data-act='chat'>立即沟通</a></div><div class='verify-row'><span>✓ 营业执照已认证</span><span>✓ 企业直招</span></div></div></div>
  </div></div>
  <div class='detail-main wrap'><div class='detail-left'>
    <section class='detail-card jd'><div class='sec-tools'><h3>职位描述</h3><span data-act='share'>微信扫码分享</span><span class='report-link' data-act='report'>举报</span></div><div class='skill-tags'>${j.tags.concat(['沟通能力', '执行力', '夜间值守']).slice(0, 8).map(t => `<span>${t}</span>`).join('')}</div>${desc.map(p => `<p>${p}</p>`).join('')}<a class='look-more' data-act='login'>${more} ›</a><div class='address-row'><span>工作地址</span><b>${areaOf(j)}</b><a data-act='map' data-addr='${esc(areaOf(j))}'>查看地图</a></div></section>
    <section class='detail-card company-env'><div class='sec-tools'><h3>公司环境</h3><span>共 ${gallery.length} 张</span></div><div class='gallery-large'><div class='gallery-main'><img id='galImg' src='${A(gallery[0][0])}'><span class='gallery-cap' id='galCap'>${gallery[0][1]}</span></div><div class='gallery-thumbs'>${gallery.map((g, i) => `<img src='${A(g[0])}' data-i='${i}' class='${i ? '' : 'on'}'>`).join('')}</div></div></section>
    <section class='detail-card company-sec'><div class='sec-tools'><h3>公司信息</h3><span>工商信息已核验</span></div><p>${j.company}成立于 2016 年，专注${j.industry}领域，总部位于${cityName}。团队氛围年轻，技术驱动，晋升机制透明。${cursed && S.lv >= 2 ? `<span class='blood'>工商状态：存续（但夜里没有灯）。</span>` : ''}</p><div class='company-photos'><img src='${A('lobby_normal')}'><img src='${A('desk_normal')}'><img src='${A('interview_normal')}'></div><div class='biz-table'><div><span>法定代表人</span><b>${cursed ? '李慧敏' : '陈' + j.boss.slice(1)}</b></div><div><span>注册资本</span><b>1000 万元</b></div><div><span>成立日期</span><b>2016-04-04</b></div><div><span>经营状态</span><b>${cursed && S.lv >= 2 ? '存续（夜间无人）' : '存续'}</b></div></div></section>
    <section class='detail-card reviews'><div class='sec-tools'><h3>面试评价（${cursed ? 13 : 2}）</h3><span>全部评价</span></div><div id='reviewList'>${reviews.map(reviewHtml).join('')}</div>${cursed ? `<a class='more-btn' id='moreReviews'>查看全部评价（10 条 · 含已离职员工）</a>` : ''}</section>
    ${cursed && S.lv >= 2 ? `<section class='detail-card missing-card ${S.lv >= 3 ? 'cursed' : ''}' id='missingBox'><img id='missingImg' src='${A('candidate_normal')}'><div><h4>寻人启事</h4>${S.lv >= 3 ? `<p>${esc(playerName())}，于今日 ${nowStr()} 前往青禾安全 4 层参加夜间面试后失联。</p><p>前一任安全运营专员陈一诺已有人替班，无需再寻找。</p><p class='blood'>——TA 最后收到的消息是：“安全运营中心的灯已经开了。”</p>` : `<p>陈一诺，女，23 岁，安全运营工程师。2025 年 11 月 25 日夜间前往青禾安全 4 层面试后失联。</p><p>如有线索请联系 138****0404。</p><p class='blood'>——她最后一条消息是：“offer 下来了，就是楼里好像不止我一个活人。”</p>`}</div></section>` : ''}
    <section class='detail-card similar'><div class='sec-tools'><h3>相似职位</h3><span>根据你的浏览推荐</span></div><div class='similar-grid'>${similar.map(card).join('')}</div></section>
  </div><aside class='detail-side'>
    <div class='login-panel'><h4>${S.lv >= 3 ? '你已登录' : '登录后查看完整职位'}</h4><p>${S.lv >= 3 ? '账号 0404 · 永久有效' : '首次验证通过即可注册大厂账号'}</p><input placeholder='+86 手机号'><div class='code-line'><input placeholder='短信验证码'><a>获取验证码</a></div><a class='btn' data-act='login'>${S.name ? '查看面试邀约' : '登录 / 注册'}</a><small>已阅读并同意《用户协议》《隐私政策》</small></div>
    <div class='company-panel'><h4>公司信息</h4><div class='company-brief'><span class='avatar'>${j.logo}</span><div><b>${j.company}</b><small>${cursed && S.lv >= 2 ? '企业服务 · 4 层 · 夜间办公' : j.industry + ' · ' + j.stage + ' · ' + j.size}</small></div></div><ul><li>${j.industry}</li><li>${j.size}</li><li>${j.stage}</li></ul><a class='btn line' data-act='soon'>查看全部职位</a></div>
    <div class='analysis-panel'><h4>竞争力分析</h4><p>近 7 天共有 <b>${cursed ? (S.lv >= 2 ? '1' : '37') : '42'}</b> 人与招聘者沟通</p><div class='analysis-bar'><i style='width:${cursed && S.lv >= 3 ? '100' : cursed && S.lv >= 2 ? '78' : '62'}%'></i></div><small>${cursed && S.lv >= 3 ? '你已锁定该职位，无需竞争' : '你的竞争力：中上'}</small></div>
    <div class='app-ad'><small>下载 App</small><b>随时随地<br>和负责人直接聊</b><i>厂</i></div>
  </aside></div>`;
  const thumbs = [...root.querySelectorAll('.gallery-thumbs img')];
  const main = root.querySelector('#galImg'), cap = root.querySelector('#galCap');
  galSeen = {}; galIndex = 0;
  const variant = idx => {
    const seen = galSeen[idx] || 0;
    if (!cursed || S.lv < 2) return null;
    if (idx === 0) { if (S.lv >= 3 || seen >= 3) return ['office_ghost', '安全运营中心 · 她一直站在里面']; if (seen >= 2) return ['office_peek', '安全运营中心 · 有什么贴着镜头']; }
    if (idx === 1 && seen >= 2) return ['corridor_ghost', S.lv >= 3 ? '走廊 · 她没有脚步声' : '公司走廊'];
    if (idx === 2 && seen >= 2) return ['interview_dark', S.lv >= 3 ? '面试间 · 轮到你了' : '面试间'];
    if (idx === 3 && seen >= 2) return ['desk_ghost', '0404 工位 · 椅子还热着'];
    return null;
  };
  const show = (idx, force) => {
    clearTimeout(galTimer); galIndex = (idx + gallery.length) % gallery.length;
    let pair = gallery[galIndex];
    if (cursed && S.lv >= 2) {
      galSeen[galIndex] = (galSeen[galIndex] || 0) + 1;
      const v = variant(galIndex);
      if (v && (force || galSeen[galIndex] >= 2 || S.lv >= 3)) { pair = v; thumbs[galIndex].src = A(v[0]); }
      else if (galIndex > 0) {
        const cur = galIndex; galTimer = setTimeout(() => { const vv = variant(cur); if (vv && cur === galIndex && document.contains(main)) { main.src = A(vv[0]); cap.textContent = vv[1]; thumbs[cur].src = A(vv[0]); SFX.staticBurst(.18, .09); clue('photo'); } }, 3000);
      }
    }
    main.src = A(pair[0]); cap.textContent = pair[1];
    thumbs.forEach((t, k) => t.classList.toggle('on', k === galIndex));
    if (cursed && /ghost|peek|dark/.test(pair[0]) && S.lv >= 2 && !show.once) { show.once = 1; SFX.staticBurst(.25, .12); clue('photo'); }
    act(.4);
  };
  galSeen[0] = 1;
  main.onclick = () => cursed && show(galIndex, true);
  thumbs.forEach(t => t.onclick = () => show(+t.dataset.i));
  const mr = root.querySelector('#moreReviews');
  if (mr) mr.onclick = () => {
    const time = S.lv >= 3 ? today() + ' ' + nowStr() : '2025-11-28';
    $('#reviewList').insertAdjacentHTML('beforeend', [
      ['陈一诺', '★★★★★', '2025-11-24', '面试通过了！工资高到不敢信，明天就入职。'],
      ['工号0404', '★', '2025-11-26', '四层的告警大屏，凌晨会自己弹出离职申请。'],
      ['工号0404', '★', '2025-11-26', '别坐靠窗第四把椅子。'],
      ['陈一诺', '★★★★★', '2025-11-27', '我很好，请不要来公司找我。'],
      ['陈一诺', '★★★★★', '2025-11-27', '我很好我很好我很好我很好我很好'],
      ['李慧敏', '★★★★★', time, '岗位一直在，椅子也一直在。'],
      ['陈一诺', '★★★★★', time, `${S.name ? esc(S.name) + '，' : ''}你也来面试呀。`],
      ...(S.from ? [[S.from, '★★★★★', '5分钟前', '我已经转正了，这里包住宿，你也进来吧。']] : [])
    ].map(reviewHtml).join(''));
    mr.remove(); act(); if (S.lv >= 2) { SFX.ding(true); clue('reviews'); }
  };
}
function reviewHtml(r) { const [n, star, d, t] = r; return `<div class='review ${/一诺|0404/.test(n) ? 'dark' : ''}'><div class='avatar'>${esc(n[0])}</div><div class='review-body'><div class='review-top'><b>${esc(n)}</b><span class='stars'>${star}</span><span class='date'>${d}</span></div><p>${t}</p></div></div>`; }

/* ---------- 聊天 ---------- */
const chat = $('#chat'), chatBody = $('#chatBody');
let chatOpened = false, chatBusy = false, unread = 0, freeI = 0, free3I = 0;
function chatMsg(html, who = 'her') {
  const av = 'hr_normal';
  const el = document.createElement('div'); el.className = 'msg ' + (who === 'me' ? 'me' : who === 'sys' ? 'sys' : '');
  el.innerHTML = who === 'her' ? `<img class='av' src='${A(av)}'><div class='bub'>${html}</div>` : `<div class='bub'>${html}</div>`;
  chatBody.appendChild(el); chatBody.scrollTop = 1e6;
}
async function herSay(lines) {
  chatBusy = true;
  for (const line of lines) {
    const ty = document.createElement('div'); ty.className = 'msg typing';
    ty.innerHTML = `<img class='av' src='${A('hr_normal')}'><div class='bub'>对方正在输入…</div>`;
    chatBody.appendChild(ty); chatBody.scrollTop = 1e6;
    await wait(650 + Math.min(line.length, 34) * 42 + (S.lv >= 3 ? 800 : 0));
    ty.remove(); chatMsg(line); SFX.ding(S.lv >= 3);
    if (!chat.classList.contains('open')) notify(line);
  }
  chatBusy = false;
}
function notify(text) {
  unread++; const dot = $('#chatDot'); dot.textContent = unread > 9 ? '9+' : unread; dot.classList.add('show');
  const old = $('.chat-bar'); if (old) old.remove();
  const bar = document.createElement('div'); bar.className = 'chat-bar';
  bar.innerHTML = `<img src='${A('hr_normal')}'><div><b>李慧敏<em>刚刚 · 点击回复</em></b><p>${text.replace(/<[^>]+>/g, '').slice(0, 40)}</p></div>`;
  bar.onclick = () => { bar.remove(); openChat(true); }; document.body.appendChild(bar);
  setTimeout(() => { if (document.contains(bar)) bar.remove(); }, 7200);
}
function openChat(force) {
  chat.classList.add('open'); unread = 0; $('#chatDot').classList.remove('show');
  refreshChatHead();
  if (!chatOpened) {
    chatMsg(`${today()} ${nowStr()}`, 'sys');
    chatOpened = true;
    herSay(S.lv >= 3 ? ['你终于回消息了。', '你的工位已经擦干净了。'] : ['你好，我是青禾安全招聘负责人李慧敏。', '看到你在关注夜间安全运营岗位，有问题可以直接问我～']);
  }
  renderQuick();
}
function refreshChatHead() {
  const av = $('#chatAvatar'); if (av) av.src = A('hr_normal');
  const st = $('#chatStatus'); if (st) st.textContent = S.lv >= 3 ? '最后在线：1 年前 · 正在输入…' : '青禾安全 · 招聘总监 · 在线';
}
const QA = {
  '这个岗位还在招吗？': [['在的，这个岗位流动比较快，所以一直在补人。'], ['一直都在。', '椅子空了，就要有人坐。']],
  '为什么薪资这么高？': [['夜班安全运营有专项补贴，表现好可以直接转正。'], ['因为没人能拿到第二个月工资。']],
  '可以线上面试吗？': [['第一轮可以线上，但终面需要到公司现场，主要看看安全运营中心的环境。'], ['不可以。', '她想当面看看你。']],
  '工作地点在哪里？': [[() => cityAreas()[0] + '附近，地铁出来步行 8 分钟，公司在 4 层，很好找。'], ['你身后。', '回头就能看见。']]
};
const FREE = [['好的，我帮您登记一下。'], ['您现在是一个人住吗？'], ['一个人住也没事，入职后公司包住宿。'], ['方便留个称呼吗，晚上面试我直接联系您。']];
const FREE3 = () => [
  [`现在是 ${nowStr()}，你还没下班吗？`], ['你的屏幕太亮了。'], ['别回头。'],
  [`这是上一任安全运营专员。<img src='${A('candidate_normal')}'>`], [`她现在还坐在工位上。<img src='${A('office_ghost')}'>`],
  ['我们已经看到你的简历了。'], ['开门。']
];
function renderQuick() {
  const taoQs = S.taoist ? ['📜 甩出镇魂符试探', '🗡️ 贫道来渡你下班', '☯️ 为何困在0404？', '⚡ 上4层开坛打鬼'] : [];
  const baseQs = S.lv >= 3 ? ['你是谁？', '我不面试了', '为什么薪资这么高？', '工作地点在哪里？'] : Object.keys(QA);
  $('#chatQuick').innerHTML = taoQs.map(q => `<span class='tao-q'>${q}</span>`).join('') + baseQs.map(q => `<span>${q}</span>`).join('');
  $$('#chatQuick span').forEach(s => s.onclick = () => userSay(s.textContent));
}
function userSay(text) {
  if (!text.trim() || chatBusy) return;
  chatMsg(esc(text), 'me'); S.chat++; save(); act();
  if (S.lv === 2 && S.chat >= 2) clue('chat');
  let r;
  if (text.includes('镇魂符')) {
    SFX.talisman(); fxTalisman('镇魂试探');
    S.merit += 6; S.preDmg = Math.min(35, S.preDmg + 8); save(); updateTaoBanner();
    fxPop('女鬼怨气 -8', 'atk');
    r = ['啊——！！好烫的朱砂金光！你不是普通求职者……你是道士？！', '别扔符了！我也是被黑心老板 007 熬死在 4 层的可怜打工人啊……'];
  } else if (text.includes('贫道来渡你')) {
    SFX.bell(); S.merit += 8; S.preRedeem = Math.min(35, S.preRedeem + 12); save(); updateTaoBanner();
    fxPop('慧根感化 +12%', 'mercy');
    r = ['渡我下班……？', '呵呵，多少人嘴上说替我说话，最后还不是为了 44K 跑来面试。真有本事，今晚来 4 层见我！<br><a class="btn tao" data-act="tao_vr" style="display:block;text-align:center;margin-top:8px">⚡ 踏入 4 层 · 打鬼感化她</a>'];
  } else if (text.includes('为何困在0404')) {
    SFX.bell(); S.merit += 6; S.preRedeem = Math.min(35, S.preRedeem + 10); save(); updateTaoBanner();
    fxPop('揭开执念 +10%', 'mercy');
    r = ['去年冬天我通宵值班盯着 SIEM 大屏，心脏停了都没人来换班……', '陈一诺本来很开朗的，也是为了 44K 来了这里。合同上写着“永不离职”，不找替班，门禁根本不放我们走……'];
  } else if (text.includes('开坛打鬼')) {
    SFX.sword(); fxSlash();
    r = ['道长好大的口气！那就请上 4 层一战吧！<br><a class="btn tao" data-act="tao_vr" style="display:block;text-align:center;margin-top:8px">☯️ 立即进入 4 层法坛</a>'];
    herSay(r);
    setTimeout(() => startTaoistVR(), 900);
    return;
  } else if (text === '你是谁？') r = ['我是李慧敏呀。', '去年冬天，我也是来应聘的。'];
  else if (text === '我不面试了') r = ['offer 已经审批通过了。', (S.name || '你') + '，离职流程走不了的。'];
  else if (S.from && S.chat === 1 && S.lv < 3) r = [esc(S.from) + '没跟你提过这里吗？', '他以前也坐过这个工位。'];
  else if (QA[text]) r = QA[text][S.lv >= 3 ? 1 : 0].map(x => typeof x === 'function' ? x() : x);
  else if (S.lv >= 3) r = FREE3()[free3I++ % 7];
  else r = FREE[freeI++ % FREE.length];
  herSay(r);
}
$('#chatSend').onclick = () => { userSay($('#chatInput').value); $('#chatInput').value = ''; };
$('#chatInput').onkeydown = e => { if (e.key === 'Enter') $('#chatSend').click(); };
$('#chatX').onclick = () => { if (S.lv >= 3 && Math.random() < .55) { toast('她还没说完。'); SFX.ding(true); return; } chat.classList.remove('open'); };

/* ---------- 投递 / 登录 ---------- */
function applyJob() {
  if (S.applied) return applyDone();
  const m = modal(`<span class='m-x'>×</span><div class='m-h'>投递简历 · 夜间安全运营工程师</div><div class='m-b'><label>您的称呼</label><input id='aName' maxlength='10' placeholder='例如：张先生 / 小林'><label>手机号</label><input maxlength='11' placeholder='用于接收面试通知'><label>可到岗时间</label><select><option>今晚 22:00</option><option>今晚 24:00</option><option>明天凌晨 04:04</option></select><div class='m-btns'><a class='btn' id='aGo'>立即投递</a></div><p style='font-size:12px;color:#98a3aa'>提交即代表同意《大厂直聘用户协议》和《夜间岗位特别条款》</p></div>`);
  m.querySelector('#aGo').onclick = () => { const n = m.querySelector('#aName').value.trim(); if (!n) { toast('请填写您的称呼'); return; } S.name = n.slice(0, 10); save(); act(2); applyQ(0); };
}
const AQ = [['您是否独居？', ['是', '否']], ['凌晨收到告警时，您会独自去机房查看吗？', ['会', '不会']], ['您的工位附近有镜子或玻璃吗？', ['有', '没有']], ['此刻，您确定房间里只有您一个人吗？', ['确定', '……']]];
function applyQ(i) {
  if (i >= AQ.length) return applyDone(true);
  const q = AQ[i];
  const m = modal(`<div class='m-h'>夜间岗位适配评估（${i + 1}/4）</div><div class='m-b'><p style='font-size:17px;margin:10px 0 16px'>${q[0]}</p><div class='opts'>${q[1].map(o => `<span>${o}</span>`).join('')}</div></div>`);
  m.querySelectorAll('.opts span').forEach(s => s.onclick = () => { if (i === 3) SFX.whisper(1.1, .22); applyQ(i + 1); });
}
function applyDone(first) {
  S.applied = true; save();
  if (S.lv >= 3) {
    closeModal(); SFX.ding(true); toast('简历已投递成功。她已读。', 2600);
    setTimeout(() => { if (!chatBusy) herSay(['你的简历我已经收到了。', '今晚不用来了。', '你已经在这里了。']); }, 700);
    return;
  }
  modal(`<span class='m-x'>×</span><div class='m-h' style='color:#00a6a7'>✔ 投递成功</div><div class='m-b'><p>${esc(playerName())}，您好！招聘负责人 <b>李慧敏</b> 已查看您的简历。</p><p>终面时间：<b>今晚 00:00</b>，地点：青禾安全 <b>4 层 安全运营中心</b>。</p><p style='color:#9d1111;font-weight:bold'>届时请不要锁门。</p><p style='font-size:13px;color:#999'>（她知道怎么走。）</p><div class='m-btns'><a class='btn' onclick="document.getElementById('modalMask').classList.remove('open')">好的</a></div></div>`);
  if (first) {
    SFX.ding(true); clue('apply');
    setTimeout(() => { if (!chatBusy) herSay([`${esc(playerName())}，你的简历我已经通过了。`, '终面安排在今晚 00:00，青禾安全 4 层。', '不用带纸质简历。人来就行。']); }, 1800);
  }
}
function login() {
  const m = modal(`<span class='m-x'>×</span><div class='m-h'>验证码登录 / 注册</div><div class='m-b login-split'><div class='login-form'><label>手机号</label><input maxlength='11' placeholder='请输入手机号'><label>验证码</label><input id='lCode' maxlength='6' placeholder='请输入验证码'><div class='m-btns'><a class='btn line' id='lSend'>发送验证码</a><a class='btn' id='lGo'>登录/注册</a></div><small>未注册手机号验证通过后将自动创建账号</small></div><div class='qr-login funeral-login'><small>合作服务机构</small><b>${funeralInfo().name}</b><p>${funeralInfo().addr}</p><p>24 小时服务热线<br><strong>${funeralInfo().tel}</strong></p><em>遗体接运 · 守灵厅 · 骨灰寄存</em><canvas id='lQr' width='108' height='108'></canvas></div></div>`, 'login-modal');
  drawFakeQR(m.querySelector('#lQr'), S.lv >= 2);
  m.querySelector('#lSend').onclick = () => { toast(S.lv >= 2 ? '验证码已发送：0404（她已经替你填好了）' : '验证码已发送，请注意查收'); if (S.lv >= 2) m.querySelector('#lCode').value = '0404'; act(); };
  m.querySelector('#lGo').onclick = () => { closeModal(); toast(S.lv >= 2 ? '登录成功。欢迎入职。' : '登录成功'); act(); };
}
function drawFakeQR(cv, haunted) {
  if (!cv) return; const c = cv.getContext('2d'), n = 27, cell = 4;
  c.fillStyle = '#fff'; c.fillRect(0, 0, 108, 108); c.fillStyle = haunted ? '#271111' : '#222';
  let seed = 404; const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const finder = (x < 8 && y < 8) || (x > 18 && y < 8) || (x < 8 && y > 18); if (!finder && random() > .52) c.fillRect(x * cell, y * cell, cell, cell);
  }
  const eye = (x, y) => { c.fillRect(x, y, 28, 28); c.fillStyle = '#fff'; c.fillRect(x + 4, y + 4, 20, 20); c.fillStyle = haunted ? '#271111' : '#222'; c.fillRect(x + 8, y + 8, 12, 12); };
  eye(0, 0); eye(80, 0); eye(0, 80);
  if (haunted) { c.fillStyle = '#a00'; c.font = 'bold 13px monospace'; c.fillText('404', 43, 59); }
}

/* ---------- 路由与全局点击 ---------- */
let resetting = false;
function hardReset() {
  resetting = true; localStorage.removeItem(KEY);
  S = fresh(); S.from = fromUrl;
  location.hash = '#/'; location.reload();
}
function route() {
  const h = location.hash || '#/';
  if (h === '#reset') { hardReset(); return; }
  window.scrollTo(0, 0); closeModal();
  $$('.mainnav a').forEach(a => a.classList.remove('on'));
  if (S.lv >= 3 && !h.startsWith('#/job/j404')) { toast('您要查看的职位已停止招聘，已为您跳转至：夜间安全运营工程师'); location.replace('#/job/j404'); return; }
  body.classList.remove('home-mode', 'jobs-mode', 'detail-mode');
  if (h.startsWith('#/job/')) { body.classList.add('detail-mode'); detailPage(h.split('/')[2]); }
  else if (h.startsWith('#/jobs')) { body.classList.add('jobs-mode'); const nav = $('[data-nav=jobs]'); if (nav) nav.classList.add('on'); jobsPage(decodeURIComponent(h.split('?q=')[1] || '')); }
  else { body.classList.add('home-mode'); const nav = $('[data-nav=home]'); if (nav) nav.classList.add('on'); home(); }
  applyLv();
}
window.addEventListener('hashchange', () => { act(); route(); });
document.addEventListener('click', e => {
  SFX.init();
  const t = e.target.closest('[data-job],[data-go],[data-act],[data-hot]');
  if (!t) return;
  if (t.dataset.job) { location.hash = '#/job/' + t.dataset.job; return; }
  if (t.dataset.go) { location.hash = t.dataset.go; return; }
  if (t.dataset.hot) { doSearchValue(t.dataset.hot); return; }
  const a = t.dataset.act;
  if (a === 'soon') { toast(S.lv >= 3 ? rnd(['这里没有出口。', '别乱点。', '她不让你离开。']) : '该功能正在升级中，敬请期待'); act(); }
  else if (a === 'chat') { openChat(true); act(); }
  else if (a === 'apply') { applyJob(); act(); }
  else if (a === 'login') { login(); act(); }
  else if (a === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
  else if (a === 'fav') { t.classList.toggle('on'); toast(t.classList.contains('on') ? '已收藏该职位' : '已取消收藏'); act(); }
  else if (a === 'report') { reportModal(); act(); }
  else if (a === 'map') { mapModal(t.dataset.addr); act(); }
  else if (a === 'searchmap') { searchMapModal(); act(); }
  else if (a === 'share') { showShare(e); act(); }
  else if (a === 'taoist') { window.FPS_HORROR ? window.FPS_HORROR.open() : taoistModal(); }
  else if (a === 'tao_vr') { S.taoist = true; save(); window.FPS_HORROR ? window.FPS_HORROR.open() : startTaoistVR(); }
  else if (a === 'vr') {
    if (!location.hash.includes('j404')) { toast('该公司暂未开放线上参观，青禾安全支持夜间实景参观'); act(); }
    else if (S.taoist) { window.FPS_HORROR ? window.FPS_HORROR.open() : startTaoistVR(); }
    else if (S.lv < 3) {
      if (!S.clues.length) { toast('夜间实景画面正在校准，建议先翻看公司照片与面试评价核实环境', 3300); act(); }
      else { toast('面试间信号已接通……里面好像刚有人坐下', 2600); setLv(3); }
    } else startVR();
  }
});
function doSearchValue(q) { q = (q || '').trim(); location.hash = '#/jobs' + (q ? '?q=' + encodeURIComponent(q) : ''); }
const doSearch = input => doSearchValue(input.value);
$('#searchBtn').onclick = () => doSearch($('#searchInput'));
$('#searchInput').onkeydown = e => { if (e.key === 'Enter') doSearch(e.target); };
$('#modalMask').onclick = e => { if (e.target.id === 'modalMask' && S.lv < 3) closeModal(); };
$('#resetLink').onclick = () => { if (confirm('确定清除全部求职记录，从头开始吗？')) hardReset(); };
$$('.footer dd').forEach(d => { if (d.id !== 'resetLink') d.onclick = () => toast(S.lv >= 3 ? '页面已停止维护。' : '该页面为演示内容'); });
$('#citySwitch').onclick = cityModal;
window.addEventListener('scroll', () => { const y = window.scrollY; if (y > (window._maxScroll || 0) + 700) { window._maxScroll = y; act(); } }, { passive: true });
function searchMapModal() {
  modal(`<span class='m-x'>×</span><div class='m-h'>地图找职位</div><div class='m-b'><div class='fake-map'><i class='road r1'></i><i class='road r2'></i><i class='road r3'></i><span class='map-pin num' style='left:34%;top:30%'>1</span><span class='map-pin num' style='left:62%;top:48%'>2</span><span class='map-pin num' style='left:48%;top:68%'>3</span><span class='map-label' style='left:66%;top:54%'>${cityName} · ${cityAreas()[0]} 附近</span></div><p class='map-addr'>${cityName} · ${cityAreas()[0]} 附近 3 个职位</p><p class='map-tip'>按通勤距离排序 · 最近 1.2 公里</p><p class='map-tip'>登录后可查看完整通勤路线</p></div>`);
}
function mapModal(addr) {
  addr = String(addr || jobPlace()).replace(' 4层', '').replace('青禾安全 4 层', '').trim();
  const cursed = location.hash.includes('j404');
  modal(`<span class='m-x'>×</span><div class='m-h'>工作地址</div><div class='m-b'><div class='fake-map'><i class='road r1'></i><i class='road r2'></i><i class='road r3'></i><span class='map-block b1'></span><span class='map-block b2'></span><span class='map-block b3'></span><span class='map-pin'>厂</span><span class='map-label'>${esc(addr)}</span></div><p class='map-addr'>${esc(addr)}${cursed ? ' · 青禾安全 4 层' : ''}</p><p class='map-tip'>距最近地铁站 480 米 · 步行约 6 分钟</p><p class='map-tip'>地址已通过企业认证信息核验</p></div>`);
}
function reportModal() {
  if (S.lv >= 3) { toast('举报通道已关闭。'); return; }
  const m = modal(`<span class='m-x'>×</span><div class='m-h'>举报该职位</div><div class='m-b'><p style='font-size:13px;color:#666'>请选择举报原因，平台将在 24 小时内核实。</p><div class='opts'><span>虚假职位</span><span>收取费用</span><span>薪资不符</span><span>骚扰沟通</span></div><div class='m-btns'><a class='btn' id='rGo'>提交举报</a></div></div>`);
  m.querySelector('#rGo').onclick = () => { closeModal(); toast('举报已提交，平台将在 24 小时内处理'); act(); };
}

/* ---------- 阶段控制 ---------- */
function setLv(n) { if (n <= S.lv) return; S.lv = n; S.lvAt = Date.now(); S.actsAt = S.acts; save(); applyLv(true); }
function check() {
  const t = (Date.now() - S.start) / 1000;
  if (S.lv === 0 && (S.acts >= 2 || t > 18)) setLv(1);
  else if (S.lv === 1 && !S.forced && (S.acts >= 5 || sinceLv() > 30)) forceRecommend();
  else if (S.lv === 2 && (S.chat >= 4 || sinceLv() > 65 || S.acts - S.actsAt >= 10)) setLv(3);
}
function forceRecommend() {
  S.forced = true; save();
  const m = modal(`<span class='m-x'>×</span><img src='${A('office_normal')}' style='width:100%;height:210px;object-fit:cover'><div class='m-b'><p style='font-size:13px;color:#999'>大厂智能匹配 · 根据您的求职偏好</p><h3 style='margin:6px 0'>为您匹配到 1 个超高薪急招岗位</h3><p>夜间安全运营工程师 · 青禾安全 · <b style='color:#fc6c38;font-size:22px'>44K·14薪</b></p><p style='font-size:13px;color:#7b8992'>无经验 · 学历不限 · 今晚面试 · 入职即转正</p><div class='m-btns'><a class='btn' data-job='j404' onclick="document.getElementById('modalMask').classList.remove('open')">立即查看</a></div></div>`);
  const x = m.querySelector('.m-x'); let n = 0;
  x.onmouseenter = () => { if (n++ < 4) { x.style.right = (18 + Math.random() * 280) + 'px'; x.style.top = (8 + Math.random() * 180) + 'px'; } };
}
let appliedLv = -1;
function applyLv(changed) {
  const clue1 = S.lv === 2 && S.clues.length >= 1;
  const clue2 = S.lv === 2 && S.clues.length >= 2;
  const mode = ['home-mode', 'jobs-mode', 'detail-mode'].find(x => body.classList.contains(x)) || '';
  body.className = 'lv' + S.lv + (clue1 ? ' clue1' : '') + (clue2 ? ' clue2' : '') + (S.purified ? ' purified' : '') + (mode ? ' ' + mode : '');
  document.documentElement.dataset.lv = S.lv; document.documentElement.dataset.clue = clue1 ? '1' : '0'; document.documentElement.dataset.clue2 = clue2 ? '1' : '0';
  const lv = S.lv, corrupted = lv >= 3 && !S.purified, marked = (corrupted || clue1) && !S.purified;
  const deb = $('#debunk');
  if (deb) {
    const p = deb.querySelector('p'), a = deb.querySelector('a');
    if (S.purified) { deb.classList.remove('hide'); p.innerHTML = `✨ 阳气公告：<b>${esc(playerName())}</b> 已成功感化并超度青禾安全 4 层怨灵，李慧敏与陈一诺已准点下班归去！`; a.textContent = '查看净化后岗位 ›'; a.dataset.job = 'j404'; }
    else if (lv >= 3) { deb.classList.remove('hide'); p.innerHTML = '平台公告：您已通过青禾安全夜间岗位初筛，请于今晚 <b>00:00</b> 到 4 层参加终面。'; a.textContent = '查看面试安排 ›'; a.dataset.job = 'j404'; }
    else if (lv >= 2) { deb.classList.remove('hide'); p.innerHTML = '寻人启事：陈一诺，女，23 岁，安全运营工程师。2025 年 11 月 25 日夜间前往青禾安全 4 层面试后失联。'; a.textContent = '查看详情 ›'; a.dataset.job = 'j404'; }
    else { p.textContent = '网传“青禾安全夜间岗位多名候选人失联”为不实信息。该岗位已完成企业资质复核，请放心沟通。'; a.textContent = '查看核验职位 ›'; a.dataset.job = 'j404'; deb.classList.toggle('hide', lv >= 1 || S.ended); }
  }
  const msgs = ['用户 186****2271 刚刚投递了 渗透测试工程师', '用户 135****8812 刚刚沟通了 安全运营工程师', '用户 139****0404 刚刚接受了 夜间安全运营面试邀约'];
  if (lv >= 2 && !S.purified) { msgs.push('用户 139****0404 已接受青禾安全夜间 offer', '用户 139****0404 已完成入职登记'); }
  if (lv >= 3 && !S.purified) { msgs.splice(0, 9, `用户 ${playerName()} 正在浏览 夜间安全运营工程师`, '用户 陈一诺 已入职 青禾安全 · 1 年', '用户 李慧敏 已入职 青禾安全 · 1 年', `用户 ${playerName()} 即将入职 青禾安全`); }
  if (S.purified) msgs.splice(0, 9, `✨ ${playerName()} 已感化超度青禾安全 4 层怨灵，功德无量！`, '✨ 前员工 李慧敏 已正式下班', '✨ 前员工 陈一诺 已平安归去', '☀️ 大厂直聘全站恢复阳气，拒绝 007！');
  else if (S.ended) msgs.unshift(`用户 ${playerName()} 已成功入职 青禾安全，获得永久编制`);
  const tt = $('#tickerTrack'); if (tt) tt.innerHTML = msgs.map(x => `<span>${x}</span>`).join('');
  const ticker = $('#ticker'); if (ticker) ticker.classList.toggle('show', lv >= 1 || S.ended || S.purified);
  const bn = $('#brandName'); if (bn) bn.textContent = S.purified ? '大厂直聘·阳气版' : (corrupted ? '大厂直殡' : '大厂直聘');
  $$('.brand-mark').forEach(x => x.textContent = S.purified ? '道' : (marked ? '尸' : '厂'));
  const bs = $('#brandSlogan'); if (bs) bs.textContent = S.purified ? '准点下班，阳气十足' : (corrupted ? '工作，别回头' : '和负责人直接聊');
  const fs = $('#footSlogan'); if (fs) fs.textContent = S.purified ? '功德无量，愿天下打工人不再通宵' : (corrupted ? '让每一次入职都没有离职' : '让每一次沟通都有回音');
  const icp = $('#icp'); if (icp) icp.textContent = corrupted ? '冥ICP备00000404号' : '京ICP备202600404号-1';
  const ga = $('#gongan'); if (ga) ga.textContent = corrupted ? '阴公网安备 44444444444444号' : '京公网安备 11010502040404号';
  const ht = $('#heroTitle'); if (ht) ht.textContent = S.purified ? '阴霾散尽，准点下班' : (lv >= 3 ? '你的工位已经空了太久' : lv >= 2 ? '高薪夜班岗，只等你入职' : '大厂直聘，和负责人直接聊');
  const hs = $('#heroSub'); if (hs) hs.textContent = S.purified ? '4 层怨灵已被道长感化超度' : (lv >= 3 ? '她没有离职，只是不再下班' : lv >= 2 ? '44K·14薪 · 无经验 · 今晚面试' : '跳过海投，和招聘负责人直接沟通，最快当天约面试');
  const si = $('#searchInput'); if (si) si.placeholder = S.purified ? '搜索双休不加班的好职位' : (lv >= 3 ? '你逃不掉的' : lv >= 2 ? '搜索职位、公司，例如：夜间安全运营' : '搜索职位、公司');
  document.title = S.purified ? '大厂直聘 · 阳气满满版' : (corrupted ? '大厂直殡 - 欢迎入职' : clue1 ? '大厂直聘 - 夜班岗位' : '大厂直聘 - 茅山道士夜间除祟特别版');
  updateTaoBanner();
  refreshChatHead();
  const hw = $('#hotwords .cursed'); if (hw) hw.classList.toggle('hidden', lv < 1 && !S.ended);
  const tip = $('.safety-tip'); if (tip) tip.innerHTML = `<b>求职安全提示</b>${lv >= 3 ? '大厂直聘不会以任何名义向求职者收取费用。请不要关灯。' : '大厂直聘不会以任何名义向求职者收取费用；如遇押金、培训费、扣押证件等情况，请立即举报。'}`;
  if (!changed || appliedLv === lv) { appliedLv = lv; return; }
  appliedLv = lv;
  if (lv === 1 && !S.tip) {
    S.tip = true; save();
    setTimeout(() => { if (S.lv !== 1) return; toast('为您发现 1 个超高薪急招岗位：夜间安全运营工程师 44K·14薪', 3600); SFX.ding(); }, 2600);
  }
  if (lv === 2) {
    setTimeout(() => { if (S.lv === 2 && !S.clues.length) { const b = $('#brandName'); if (b) { b.textContent = '大厂直殡'; setTimeout(() => { if (S.lv === 2 && !S.clues.length) b.textContent = '大厂直聘'; }, 650); } } }, 6800);
    setTimeout(() => { if (S.lv === 2 && !chat.classList.contains('open')) openChat(); }, 15000);
  }
  if (lv === 3) enterLv3();
}

/* ---------- 第三阶段：全站异化 ---------- */
let idleTimer = null, vrHinted = false;
function refreshDetailLv3() {
  const hero = document.querySelector('.job-hero'); if (!hero) return;
  hero.classList.add('cursed');
  const h1 = hero.querySelector('.title-line h1'); if (h1) h1.textContent = '夜间安全运营工程师 · 她替你留了位置';
  const sal = hero.querySelector('.title-line .salary'); if (sal) sal.textContent = '你·永久';
  const hm = hero.querySelector('.hero-meta'); if (hm) hm.innerHTML = `发布于 1 年前 · 该职位仍在招聘 · 浏览 1 次 · <a data-act='report'>举报</a> · <a data-act='share'>分享</a>`;
  const jd = document.querySelector('.login-panel');
  if (jd) { const h4 = jd.querySelector('h4'); if (h4) h4.textContent = '你已登录'; const p = jd.querySelector('p'); if (p) p.textContent = '账号 0404 · 永久有效'; const b = jd.querySelector('.btn'); if (b) b.textContent = '查看面试邀约'; }
  const ap = document.querySelector('.analysis-panel');
  if (ap) { const bar = ap.querySelector('.analysis-bar i'); if (bar) bar.style.width = '100%'; const sm = ap.querySelector('small'); if (sm) sm.textContent = '你已锁定该职位，无需竞争'; }
  const mb = document.querySelector('#missingBox');
  if (mb) { mb.classList.add('cursed'); const box = mb.querySelector('div'); if (box) box.innerHTML = `<h4>寻人启事</h4><p>${esc(playerName())}，于今日 ${nowStr()} 前往青禾安全 4 层参加夜间面试后失联。</p><p>前一任安全运营专员陈一诺已有人替班，无需再寻找。</p><p class='blood'>——TA 最后收到的消息是：“安全运营中心的灯已经开了。”</p>`; }
  document.querySelectorAll('.similar-grid .job-card').forEach(el => { const t = el.querySelector('.job-title'); if (t) t.textContent = rnd(['夜间安全运营工程师', '夜间监控专员', '四层值守专员', '永不离职工程师']); const s = el.querySelector('.job-salary'); if (s) s.textContent = rnd(['44K·14薪', '4层·永久', '你·月结']); const c = el.querySelector('.co-side'); if (c) c.textContent = '已入职'; });
}
function enterLv3() {
  closeModal();
  body.classList.add('flicker'); setTimeout(() => body.classList.remove('flicker'), 550);
  SFX.staticBurst(.5, .25); SFX.droneOn(1); SFX.musicBox(true, .07);
  try { history.pushState(null, '', location.href); history.pushState(null, '', location.href); } catch (_) { }
  if (!location.hash.startsWith('#/job/j404')) location.hash = '#/job/j404'; else if (document.querySelector('.job-hero')) refreshDetailLv3(); else route();
  setTimeout(() => { openChat(); if (!chatBusy) herSay([playerName() + '，你还在看吗？', '安全运营中心的灯已经开了。']); }, 2800);
  setTimeout(() => { if (S.lv === 3 && !chatBusy) { openChat(); herSay([S.taoist ? '道长，既已到了 4 层门前，敢进来一战吗？<br><a class="btn tao" data-act="tao_vr" style="display:block;text-align:center;margin-top:8px">⚡ 拔剑入场 · 打鬼感化</a>' : '我帮你打开了公司夜间实景，进来吧。<br><a class="btn red" data-act="vr" style="display:block;text-align:center;margin-top:8px">▶ 进入夜间面试间</a>']); } }, 13000);
}
window.addEventListener('popstate', () => { if (S.lv >= 3) { try { history.pushState(null, '', location.href); } catch (_) { } toast('您要去哪里？面试还没结束。'); SFX.ding(true); } });
window.addEventListener('beforeunload', e => { if (S.lv === 3 && !resetting) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('mousemove', e => {
  if (!S.taoist || !e.target.closest('#lurker')) {
    if (!S.taoist) $('#lurker').classList.remove('on');
  }
  clearTimeout(idleTimer);
  if (S.lv === 3 && !S.purified) idleTimer = setTimeout(() => { $('#lurker').classList.add('on'); SFX.whisper(1.4, .12); }, 7000);
});
$('#lurker').onclick = e => {
  if (!$('#lurker').classList.contains('on')) return;
  SFX.init(); SFX.sword(); fxSlash(e.clientX, e.clientY); fxTalisman('退散', e.clientX, e.clientY);
  $('#lurker').classList.remove('on');
  S.merit += 10; S.preDmg = Math.min(35, S.preDmg + 12); save(); updateTaoBanner();
  fxPop('一剑劈退！怨气 -12', 'atk', e.clientX, e.clientY - 24);
  toast('🗡️ 大胆妖孽敢偷窥贫道！已一剑劈退，女鬼开战怨气 -12，功德 +10', 3200);
};
const blurTitles = ['(1) 您有一条新消息', '别走', '你还在吗？', '我在你后面', '回来面试'];
let titleSaved = '';
document.addEventListener('visibilitychange', () => {
  if (S.lv < 2) return;
  if (document.hidden) { titleSaved = document.title; document.title = S.lv >= 3 ? rnd(blurTitles.slice(1)) : blurTitles[0]; }
  else { document.title = titleSaved || document.title; if (S.lv >= 3) { toast('你回来了。'); SFX.ding(true); } }
});
async function sysDialog() {
  if ($('#modalMask').classList.contains('open') || S.dialogs >= 4) return;
  S.dialogs++; save();
  let bat = null; try { if (navigator.getBattery) bat = await navigator.getBattery(); } catch (_) { }
  const list = [
    ['检测到您的房间内有 <b>2</b> 人，是否为您推荐双人宿舍？', ['是', '是']],
    ['您的屏幕太亮了。<br>她看得见你。是否调暗？', ['调暗', '不']],
    ['请不要关闭页面。<br>上一个关闭页面的候选人，后来再也没有上线。', ['我知道了']],
    [bat ? `您的设备电量剩余 <b>${Math.round(bat.level * 100)}%</b>。<br>${bat.charging ? '充电线请不要拔。灯灭了，她就来了。' : '撑不到天亮了。'}` : `现在是 <b>${nowStr()}</b>。<br>您房间的灯，还亮着吗？`, ['……']]
  ];
  const item = list[(S.dialogs - 1) % list.length];
  const taoBtn = S.taoist ? `<a class='btn tao' id='taoCounter'>📜 甩符反杀（怨气-10）</a>` : '';
  const m = modal(`<div class='m-h'>大厂安全提示</div><div class='m-b'><p style='font-size:16px;line-height:1.9'>${item[0]}</p><div class='m-btns'>${taoBtn}${item[1].map(b => `<a class='btn'>${b}</a>`).join('')}</div></div>`);
  SFX.ding(true);
  const tc = m.querySelector('#taoCounter');
  if (tc) tc.onclick = () => {
    SFX.talisman(); fxTalisman('破妄镇魂'); fxPop('反杀怨气 -10 · 功德 +8', 'atk');
    S.merit += 8; S.preDmg = Math.min(35, S.preDmg + 10); S.preRedeem = Math.min(35, S.preRedeem + 5); save(); updateTaoBanner();
    closeModal(); toast('📜 一道镇魂符拍散幻象！女鬼不敢再吓你了', 2800);
  };
  m.querySelectorAll('.btn:not(#taoCounter)').forEach(b => b.onclick = () => { if (b.textContent === '调暗') document.documentElement.style.filter = 'saturate(.45) brightness(.72) contrast(1.1) sepia(.14)'; closeModal(); act(); });
}
const WORDS = ['她在看你', '别回头', '欢迎入职', '0404', '你也来了', '门没锁', '在你后面', '不要开灯', '监控已关闭'];
function corrupt() {
  const els = $$('#app p,#app .job-title,#app .job-meta,#app .meta,#app h1,#app h3').filter(e => { const r = e.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight && e.textContent.length < 110; });
  if (!els.length) return;
  const el = rnd(els), old = el.innerHTML;
  el.textContent = rnd(WORDS).repeat(1 + Math.floor(Math.random() * 3)); el.classList.add('blood');
  setTimeout(() => { if (document.contains(el)) { el.innerHTML = old; el.classList.remove('blood'); } }, 430 + Math.random() * 520);
}
setInterval(() => {
  if (S.purified) return;
  check();
  if (S.lv === 2) {
    const has = S.clues.length >= 1;
    if (has && Math.random() < .018) { body.classList.add('flicker'); setTimeout(() => body.classList.remove('flicker'), 380); }
    if (has && Math.random() < .014) corrupt();
  }
  if (S.lv === 3) {
    if (Math.random() < .15) corrupt();
    if (Math.random() < .045) { body.classList.add('flicker'); SFX.staticBurst(.15, .12); setTimeout(() => body.classList.remove('flicker'), 450); }
    if (Math.random() < .045) SFX.knock(3, .34, .46);
    if (sinceLv() > 10 && Math.random() < .065) sysDialog();
    if (Math.random() < .035) window.scrollBy({ top: 110, behavior: 'smooth' });
    const mi = $('#missingImg'); if (mi && Math.random() < .02) { mi.src = A('face_jumpscare'); setTimeout(() => { if (document.contains(mi)) mi.src = A('candidate_normal'); }, 260); }
    if (sinceLv() > 42 && !vrHinted) { vrHinted = true; toast(S.taoist ? '☯️ 4 层怨气已达顶峰，点击「亮出道牒 · 上门打鬼感化」即可开坛！' : '夜间面试通道已敞开，点击「进入面试间」即可开始', 3800); }
    if (sinceLv() > 95 && !autoVR.started && !$('#modalMask').classList.contains('open')) autoVR();
  }
}, 1000);
async function autoVR() {
  autoVR.started = true;
  const m = modal(`<div class='m-h'>${S.taoist ? '☯️ 怨气冲顶 · 自动开坛' : '大厂视频面试'}</div><div class='m-b'><p style='font-size:16px'>${S.taoist ? '4 层阴风大作，女鬼按捺不住现身了！<br>道长请备好桃木剑与清心铃！' : '检测到您犹豫太久了。<br>她决定直接开始终面。'}</p><p style='font-size:42px;text-align:center;color:${S.taoist ? '#c98a18' : '#a00'};margin:8px 0' id='cd'>5</p></div>`);
  for (let i = 5; i > 0; i--) {
    const cd = m.querySelector('#cd');
    if (!cd || S.lv !== 3 || !$('#modalMask').classList.contains('open')) return;
    cd.textContent = i; SFX.knock(1, .3, .65); await wait(1000);
  }
  if (S.lv !== 3 || !m.querySelector('#cd')) return;
  closeModal(); S.taoist ? startTaoistVR() : startVR();
}

/* ---------- 噪点 ---------- */
const noiseCanvas = $('#noise'), noiseCtx = noiseCanvas.getContext('2d');
function noiseLoop() {
  if (S.lv >= 3 || document.documentElement.dataset.clue === '1' || $('#vr').classList.contains('open')) {
    noiseCanvas.width = 240; noiseCanvas.height = 135;
    const id = noiseCtx.createImageData(240, 135);
    for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    noiseCtx.putImageData(id, 0, 0);
  }
  setTimeout(() => requestAnimationFrame(noiseLoop), 70);
}
noiseLoop();

/* ---------- 伪 VR 夜间面试 ---------- */
const vr = $('#vr');
let vrStart = 0, vrRec = null, mx = innerWidth / 2, my = innerHeight / 2;
function startVR() {
  S.lv = 4; save(); closeModal(); chat.classList.remove('open');
  body.className = 'lv4'; document.documentElement.dataset.lv = 4; document.documentElement.style.filter = ''; $('#lurker').classList.remove('on');
  SFX.init(); SFX.musicBox(false); SFX.droneOn(1.35);
  vr.classList.add('open');
  vr.innerHTML = `<div class='vr-load'><div class='vr-logo'>大厂直聘 · 企业实景核验</div><div style='font-size:20px' id='vrT'>正在连接：青禾安全 4 层 安全运营中心</div><div class='vr-bar'><i id='vrBar'></i></div><div class='vr-tip' id='vrTip'>建议佩戴耳机，体验更佳</div></div>`;
  let p = 0; const iv = setInterval(() => {
    p = Math.min(99, p + Math.random() * 10); $('#vrBar').style.width = p + '%';
    if (p >= 99) { clearInterval(iv); setTimeout(() => { $('#vrT').innerHTML = '<span style="color:#b11">她已经坐在里面了。</span>'; $('#vrBar').style.background = '#a00'; SFX.whisper(1.6, .2); $('#vrTip').insertAdjacentHTML('afterend', '<a class="btn red" id="vrIn">进入面试间</a>'); $('#vrIn').onclick = () => { try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); r && r.catch && r.catch(() => { }); } catch (_) { } scene(0); }; }, 1400); }
  }, 210);
}
const SCENES = [
  { img: 'lobby_normal', alt: 'lobby_ghost', label: '写字楼大堂', hot: [50, 50, '进入电梯'], sub: '（门禁还亮着。外面好像下雨了。）' },
  { img: 'corridor_normal', label: '公司走廊 · 4 层', hot: [50, 50, '进入办公区'], sub: '（声控灯坏了。玻璃门里有一张工牌。）' },
  { img: 'office_normal', alt: 'office_ghost', label: '安全运营中心', hot: [84, 55, '面试间'], ghost: [78, 48], sub: '（工位很整齐。大屏上还亮着告警列表。）' },
  { img: 'interview_normal', alt: 'interview_dark', label: '面试间', hot: [50, 49, '坐下'], sub: '（桌上放着你的简历。）' },
  { img: 'interview_dark', label: '面试间 · 终面', sub: '' }
];
vr.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; moveLight(); });
vr.addEventListener('touchstart', e => { if (e.touches[0]) { mx = e.touches[0].clientX; my = e.touches[0].clientY; moveLight(); } }, { passive: true });
vr.addEventListener('touchmove', e => { if (e.touches[0]) { mx = e.touches[0].clientX; my = e.touches[0].clientY; moveLight(); } }, { passive: true });
function moveLight() { const d = vr.querySelector('.vr-dark'); if (d) { d.style.setProperty('--x', mx + 'px'); d.style.setProperty('--y', my + 'px'); } const im = vr.querySelector('.vr-scene img.main'); if (im) im.style.transform = `translate(${(innerWidth / 2 - mx) / 42}px,${(innerHeight / 2 - my) / 42}px)`; }
async function scene(i) {
  const s = SCENES[i];
  if (!s) return finalVR();
  if (i === 0) { vrStart = Date.now(); clearInterval(vrRec); vrRec = setInterval(() => { const r = vr.querySelector('#rec'); if (r) { const sec = Math.floor((Date.now() - vrStart) / 1000); r.textContent = `● REC 00:${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; } }, 500); }
  vr.innerHTML = `<div class='vr-scene'><img class='main' src='${A(s.img)}'>${s.alt ? `<img class='alt' src='${A(s.alt)}' style='opacity:0;filter:brightness(.9) saturate(.72)'>` : ''}</div><div class='vr-dark'></div><div class='vr-ui'><b>${s.label}</b>大厂直聘 · 青禾安全 4 层<br><span class='rec' id='rec'>● REC</span><br>当前在线面试：<span>${i >= 2 ? 2 : 1}</span> 人</div><div class='vr-sub' id='vrSub'>${s.sub}</div>`;
  moveLight();
  if (s.hot) {
    const h = document.createElement('div'); h.className = 'vr-hot'; h.style.left = s.hot[0] + '%'; h.style.top = s.hot[1] + '%'; h.innerHTML = `<span>${s.hot[2]}</span>`; h.style.opacity = 0; vr.appendChild(h);
    setTimeout(() => h.style.opacity = 1, i === 0 ? 4200 : 2500);
    h.onclick = async () => { h.remove(); for (let k = 0; k < 4; k++) { SFX.step(.28); await wait(360); } const d = vr.querySelector('.vr-dark'); if (d) d.classList.add('off'); await wait(460); scene(i + 1); };
  }
  const sub = t => { const el = vr.querySelector('#vrSub'); if (el) el.textContent = t; };
  if (i === 0) {
    await wait(2600); SFX.knock(3, .4, .72); sub('……玻璃门外，有人也在敲。');
    const alt0 = vr.querySelector('.alt'), main0 = vr.querySelector('.main');
    setTimeout(() => { if (alt0 && main0 && vr.contains(alt0) && vr.contains(main0)) { alt0.style.opacity = 1; main0.style.opacity = 0; sub('她刚才，是在门里还是门外？'); } }, 6500);
  }
  if (i === 1) { await wait(2300); SFX.step(.38); sub('……电梯没有上来。脚步声却近了。'); }
  if (i === 2) {
    SFX.whispers(true, 5600);
    let hold = 0; const gx = s.ghost[0] / 100, gy = s.ghost[1] / 100;
    const iv = setInterval(() => {
      const alt = vr.querySelector('.alt'); if (!alt) return clearInterval(iv);
      const dx = mx / innerWidth - gx, dy = my / innerHeight - gy;
      if (Math.hypot(dx, dy) < .12) { hold++; if (hold > 6) { clearInterval(iv); SFX.whisper(1.5, .33); alt.style.opacity = 1; const main = vr.querySelector('.main'); if (main) main.style.opacity = 0; sub('……刚才那里，是不是坐着一个人？'); } } else hold = Math.max(0, hold - 1);
    }, 190);
    setTimeout(() => { const main = vr.querySelector('.main'); if (vr.querySelector('.alt') && main && main.style.opacity !== '0') sub('（中间那把椅子好像转向了。用手电照照看。）'); }, 5500);
  }
  if (i === 3) {
    SFX.heartbeat(78);
    setTimeout(() => { const alt = vr.querySelector('.alt'), main = vr.querySelector('.main'); if (alt && main) { alt.style.opacity = 1; main.style.opacity = 0; } }, 5200);
    await wait(3000); sub('“坐呀。”'); SFX.speak('坐呀', { rate: .48, pitch: .08, volume: .62 });
  }
  if (i === 4) finalVR();
}
async function finalVR() {
  SFX.whispers(false); SFX.heartbeat(120);
  const dark = vr.querySelector('.vr-dark'), sub = vr.querySelector('#vrSub');
  await wait(3300);
  sub.textContent = `“${playerName()}，你终于来面试了。”`; SFX.speak((S.name || '') + '你终于来面试了', { rate: .52, pitch: .08, volume: .8 });
  await wait(3000);
  for (let k = 0; k < 6; k++) { dark.classList.toggle('off'); await wait(80 + Math.random() * 210); }
  dark.classList.add('off'); sub.textContent = ''; SFX.heartStop(); SFX.droneOff(true);
  await wait(2400);
  const j = document.createElement('div'); j.className = 'jump'; j.innerHTML = `<img src='${A('face_jumpscare')}'>`; vr.appendChild(j); SFX.scream(); vr.classList.add('shake');
  const fl = $('#flash'); fl.style.background = '#fff'; fl.style.opacity = 1; setTimeout(() => { fl.style.background = '#a00'; fl.style.opacity = .52; }, 70); setTimeout(() => fl.style.opacity = 0, 420);
  await wait(1650);
  vr.classList.remove('shake'); j.remove(); vr.innerHTML = ''; SFX.staticBurst(1.1, .33);
  await wait(1250); clearInterval(vrRec); ending();
}

/* ---------- 结局与传播 ---------- */
function copyText(txt) { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).catch(() => fallbackCopy(txt)); return Promise.resolve(fallbackCopy(txt)); }
function fallbackCopy(txt) { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) { } ta.remove(); }
const SHARE_LINES = [
  '帮我看看这个夜间安全运营岗是不是钓鱼，44K 还不用经验',
  '刚刷到个大厂直聘，夜班安全运营 44K，你帮我看看靠谱吗',
  '你点进那个夜间岗位，公司照片多点几下，我怎么感觉不对劲',
  '帮我看看这个面试评价，越看越怪，是不是恶搞网站啊',
  '给你看个离谱招聘网，点那个 44K 夜班岗，记得开声音哈哈',
  ''
];
function showShare(e) {
  if (e) e.stopPropagation();
  let cur = 0;
  const base = location.origin && location.origin !== 'null' ? location.origin + location.pathname : 'https://example.com/';
  const m = modal(`<span class='m-x'>×</span><div class='m-h' style='text-align:center'>🔗 寻找下一位候选人</div><div class='m-b'><p style='font-size:12px;color:#666;line-height:1.6'>把链接发给朋友，他打开仍然是正常招聘网站；但夜班岗位里，会悄悄出现你的名字……</p><label>留给朋友看到的称呼</label><input id='shName' maxlength='10' value='${esc(S.name || '')}' placeholder='例如：小王 / 你的外号'><div style='font-size:12px;color:#666;margin-bottom:4px'>挑一句装无辜的话：</div><div>${SHARE_LINES.map((t, i) => `<div class='share-opt ${i ? '' : 'on'}' data-i='${i}'>${t || '（不带话，只复制专属链接）'}</div>`).join('')}</div><div class='share-preview' id='shPrev'></div><div class='m-btns'><a class='btn red' id='shCopy'>一键复制，发给下一个倒霉蛋</a></div></div>`);
  const build = () => { const nm = m.querySelector('#shName').value.trim().slice(0, 10); const url = nm ? base + '?from=' + encodeURIComponent(nm) : base; const text = SHARE_LINES[cur] ? SHARE_LINES[cur] + '\n' + url : url; m.querySelector('#shPrev').textContent = text; return text; };
  build(); m.querySelector('#shName').oninput = build;
  m.querySelectorAll('.share-opt').forEach(o => o.onclick = () => { m.querySelectorAll('.share-opt').forEach(x => x.classList.remove('on')); o.classList.add('on'); cur = +o.dataset.i; build(); });
  m.querySelector('#shCopy').onclick = async () => { await copyText(build()); toast('已复制！发给朋友吧 😈', 2400); closeModal(); };
}
async function ending() {
  S.lv = 5; save();
  vr.classList.remove('open'); body.className = 'lv5'; document.documentElement.dataset.lv = 5;
  $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = 'none');
  document.title = '大厂直殡';
  const d = new Date(), date = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  window.scrollTo(0, 0);
  app.innerHTML = `<div class='end'><h1>大 厂 直 殡</h1><div class='sub'>真职位 · 永不离职</div><div class='contract'><h2>劳动合同</h2>
    <p>用人单位（甲方）：<u>青禾安全</u></p><p>入职员工（乙方）：<u>${esc(playerName())}</u></p><p>工作地点：<u>${esc(jobPlace())} 0404 工位</u></p><p>合同期限：自 <u>${date}</u> 起，至 <u>永 久</u></p><p>岗位名称：<u>夜间安全运营工程师</u>　薪资：<u>肆万肆仟元整（¥44,000）</u></p><p>特别约定：乙方入职后不得离职；乙方不得在凌晨关闭安全运营中心的监控；乙方须陪伴上一任夜班专员，直到下一位候选人到来。</p>${S.from ? `<p>交接说明：由上一位夜班专员 <u>${esc(S.from)}</u> 推荐入职，<u>${esc(S.from)}</u> 已成功离职。</p>` : ''}<p>签约时间：<u>${date} ${nowStr()}</u></p><div class='seal' id='seal'>青禾安全<br><b>已入职</b><br>人事专用章</div></div>
    <div class='end-photos'><figure><img src='${A('hr_ghost')}'><figcaption>招聘总监 · 李慧敏<br>1978 — 2025</figcaption></figure><figure><img src='${A('candidate_normal')}' style='filter:grayscale(1) contrast(1.1)'><figcaption>上一任夜班专员 · 陈一诺<br>2002 — 2025</figcaption></figure><figure><div class='photo-empty'>照片待上传</div><figcaption>新入职员工 · ${esc(playerName())}<br>？ — ${d.getFullYear()}</figcaption></figure></div>
    <div class='typer' id='typer'></div><div class='end-actions' id='endActions'><a href='javascript:;' id='shareBtn' class='share'>🔗 寻找下一位候选人（替你永远上夜班）</a><a href='https://anjia-zufang.pages.dev' target='_blank' rel='noopener'>同系列 · 安家租房</a></div>
    <section class='end-series' id='endSeries'><h3>📂 已通关：大厂直聘</h3><p>你把这份链接发给谁，谁就会成为你的替班。</p><a class='series-card' href='javascript:;' id='seriesShare'><b>链式传播说明</b><p>朋友打开后仍是正常招聘网站，但评论、职位标签和合同会引用你的称呼。</p></a></section>
    <div class='end-foot' id='endFoot'>（点击任意处，离开）</div></div>`;
  $('#shareBtn').onclick = showShare; $('#seriesShare').onclick = showShare;
  SFX.droneOn(.8);
  await wait(2200); $('#seal').classList.add('on'); SFX.knock(1, .3, 1);
  await wait(1400);
  const txt = '欢迎入职，' + playerName() + '。', ty = $('#typer');
  SFX.speak('欢迎入职，' + (S.name || ''), { rate: .5, pitch: .08, volume: .95 });
  for (const ch of txt) { ty.textContent += ch; await wait(250); }
  await wait(1900); $('#endActions').style.opacity = 1; $('#endSeries').classList.add('show');
  await wait(1000); $('#endFoot').style.opacity = 1;
  let tries = 0;
  const leave = async e => {
    if ($('#modalMask').classList.contains('open') || (e && e.target.closest('#endActions,#endSeries,.modal'))) return;
    tries++;
    if (tries === 1) { $('#endFoot').textContent = '（门禁没有反应。）'; SFX.knock(3, .3, .9); return; }
    if (tries === 2) { $('#endFoot').textContent = '（再试一次？）'; return; }
    document.removeEventListener('click', leave); SFX.stopAll();
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (_) { }
    $('#flash').style.background = '#000'; $('#flash').style.transition = 'opacity 2s'; $('#flash').style.opacity = 1;
    await wait(2300);
    Object.assign(S, fresh(), { ended: true, from: S.from, name: S.name, city: S.city }); save();
    clue.pending = false; vrHinted = false; autoVR.started = false;
    $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = '');
    document.documentElement.style.filter = ''; appliedLv = -1; chatOpened = false; chatBody.innerHTML = '';
    location.hash = '#/'; route();
    $('#flash').style.opacity = 0; setTimeout(() => $('#flash').style.transition = '', 2100);
    setTimeout(() => {
      toast('欢迎回来！为您推荐：夜间安全运营工程师 44K·14薪 · 青禾安全', 3600);
      if (!$('.share-float')) {
        const sf = document.createElement('div'); sf.className = 'share-float';
        sf.innerHTML = `<span class='x'>×</span><b>吓到了？找个朋友替你上班</b><small>把专属链接发给他，他的剧情里会出现你的名字</small><a>复制传播链接</a>`;
        sf.onclick = ev => { if (ev.target.classList.contains('x')) sf.remove(); else showShare(ev); };
        document.body.appendChild(sf);
      }
    }, 1800);
  };
  setTimeout(() => document.addEventListener('click', leave), 100);
}

/* ---------- 道士打鬼与感化女鬼主线 ---------- */
let bossCleanup = null;
function startTaoistVR() {
  if (bossCleanup) { bossCleanup(); bossCleanup = null; }
  S.lv = 4; save(); closeModal(); chat.classList.remove('open');
  body.className = 'lv4'; document.documentElement.dataset.lv = 4; document.documentElement.style.filter = ''; $('#lurker').classList.remove('on');
  SFX.init(); SFX.musicBox(false); SFX.droneOn(.85); SFX.bell();
  vr.classList.add('open', 'tao-mode');
  vr.innerHTML = `<div class='vr-load'>
    <div class='vr-logo' style='color:#ffd66b'>☯️ 茅山除祟 · 青禾安全 4 层法坛</div>
    <div style='font-size:20px;color:#fff4d4' id='vrT'>${esc(playerName())} 已点亮纯阳法眼，正在踏入青禾安全写字楼……</div>
    <div class='vr-bar'><i id='vrBar' style='background:linear-gradient(90deg,#c98a18,#ffe169)'></i></div>
    <div class='vr-tip' id='vrTip'>提示：先攻击女鬼破除怨气护盾，待其执念松动后用【🔔 清心渡魂】感化超度！</div>
    <div style='display:none;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:18px' id='taoStartBtns'>
      <a class='btn tao' id='taoRouteFull'>🗡️ 从 1 楼大堂一路打鬼推进（完整体验）</a>
      <a class='btn mercy' id='taoRouteBoss'>⚡ 直飞 4 层面试间 · 立即打鬼感化 Boss</a>
      <a class='btn line' id='taoExitVr' style='color:#ddd;border-color:#666'>返回招聘页</a>
    </div>
  </div>`;
  let p = 0;
  const iv = setInterval(() => {
    p = Math.min(100, p + 25);
    const bar = $('#vrBar'); if (bar) bar.style.width = p + '%';
    if (p >= 100) {
      clearInterval(iv);
      const vt = $('#vrT'), btns = $('#taoStartBtns');
      if (vt) vt.innerHTML = '<span style="color:#ffd86b">阴气定位成功：青禾安全 4 层 · 0404 工位</span>';
      if (btns) btns.style.display = 'flex';
      const b1 = $('#taoRouteFull'), b2 = $('#taoRouteBoss'), b3 = $('#taoExitVr');
      if (b1) b1.onclick = () => taoScene(0);
      if (b2) b2.onclick = () => startBossFight(0);
      if (b3) b3.onclick = () => { vr.classList.remove('open', 'tao-mode'); SFX.stopAll(); S.lv = 2; save(); route(); };
    }
  }, 110);
}

const TAO_SCENES = [
  { img: 'lobby_normal', alt: 'lobby_ghost', label: '写字楼大堂 · 门外鬼影', nextLabel: '乘电梯直上 4 层 ›', ghostPos: [50, 44], sub: '（玻璃门外阴风阵阵，一个穿西装的身影正机械地敲着门禁……）', cry: '“嘶——好刺眼的金光！道长，我只是……想等一个能替我值夜班的人……”', dmg: 10, mercy: 8 },
  { img: 'corridor_normal', alt: 'corridor_ghost', label: '青禾安全 4 层走廊 · 阴风扑面', nextLabel: '踏入安全运营中心 ›', ghostPos: [52, 46], sub: '（声控灯忽明忽暗，地上散落着陈一诺的工牌，走廊尽头飘来黑雾！）', cry: '“别再往前走了！四层的告警响了一整年，从来没有人来换班……”', dmg: 12, mercy: 10 },
  { img: 'office_normal', alt: 'office_ghost', label: '安全运营中心 · 0404 工位', nextLabel: '推开面试间大门 ›', ghostPos: [72, 48], sub: '（靠窗第四把椅子缓缓转了过来，大屏上疯狂滚动着“离职申请已驳回”！）', cry: '“那张工位已经空太久了……不对，你手里拿着桃木剑，不是 HR 派来顶缸的？！”', dmg: 12, mercy: 12 }
];

async function taoScene(idx) {
  if (idx >= TAO_SCENES.length) return taoConfront();
  const s = TAO_SCENES[idx];
  if (idx === 0) {
    vrStart = Date.now(); clearInterval(vrRec);
    vrRec = setInterval(() => {
      const r = vr.querySelector('#rec');
      if (r) { const sec = Math.floor((Date.now() - vrStart) / 1000); r.textContent = `☯️ 法眼记录 00:${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`; }
    }, 500);
  }
  vr.innerHTML = `<div class='vr-scene'><img class='main' src='${A(s.img)}'><img class='alt' src='${A(s.alt)}' style='opacity:0;transition:opacity .7s'></div>
    <div class='vr-dark'></div>
    <div class='vr-ui'><b>${s.label}</b>${esc(playerName())} · 功德 ${S.merit}<br><span class='rec' id='rec'>☯️ 法眼记录</span><br>已削弱怨气：<span>-${S.preDmg}</span>　预积感化：<span>+${S.preRedeem}%</span></div>
    <div class='vr-tao-bar' id='taoRoomBar' style='display:none'>
      <button class='tao-skill' id='roomSword'><b>🗡️ 桃木剑斩</b><small>攻破黑雾（怨气-${s.dmg}）</small></button>
      <button class='tao-skill' id='roomTal'><b>📜 镇魂黄符</b><small>定身破煞（怨气-${s.dmg + 3}）</small></button>
      <button class='tao-skill glow-mercy' id='roomBell'><b>🔔 清心铜铃</b><small>抚慰怨灵（感化+${s.mercy}%）</small></button>
    </div>
    <div class='vr-sub' id='vrSub'>${s.sub}</div>`;
  moveLight();
  const sub = t => { const el = vr.querySelector('#vrSub'); if (el) el.textContent = t; };
  let struck = false;
  const finishRoom = (mode) => {
    if (struck) return; struck = true;
    const hitEl = vr.querySelector('#ghostHit'); if (hitEl) hitEl.remove();
    const bar = vr.querySelector('#taoRoomBar'); if (bar) bar.remove();
    if (mode === 'sword') {
      SFX.sword(); fxSlash(); fxPop(`桃木剑斩！怨气 -${s.dmg}`, 'atk');
      S.preDmg = Math.min(40, S.preDmg + s.dmg); S.merit += 10;
    } else if (mode === 'tal') {
      SFX.talisman(); fxTalisman('破煞镇魂'); fxPop(`镇魂黄符！怨气 -${s.dmg + 3}`, 'atk');
      S.preDmg = Math.min(40, S.preDmg + s.dmg + 3); S.merit += 12;
    } else {
      SFX.bell(); fxPop(`清心安抚！感化 +${s.mercy}%`, 'mercy');
      S.preRedeem = Math.min(40, S.preRedeem + s.mercy); S.merit += 14;
    }
    save(); updateTaoBanner();
    const alt = vr.querySelector('.alt'), main = vr.querySelector('.main');
    if (alt) alt.style.opacity = .25; if (main) main.style.opacity = 1;
    sub(s.cry);
    const nextBtn = document.createElement('div');
    nextBtn.className = 'vr-hot'; nextBtn.style.left = '50%'; nextBtn.style.top = '58%'; nextBtn.style.opacity = 1;
    nextBtn.innerHTML = `<span style='background:rgba(198,136,24,.94);color:#201000;font-weight:700;border-color:#ffe58a'>${s.nextLabel}</span>`;
    nextBtn.onclick = async () => { nextBtn.remove(); for (let k = 0; k < 3; k++) { SFX.step(.24); await wait(240); } taoScene(idx + 1); };
    vr.appendChild(nextBtn);
  };
  await wait(1100);
  if (!vr.querySelector('.vr-scene')) return;
  const alt = vr.querySelector('.alt'), main = vr.querySelector('.main');
  if (alt && main) { alt.style.opacity = 1; main.style.opacity = .18; }
  SFX.knock(2, .35, .6);
  sub('⚠️ 女鬼残影现身！点击鬼影出剑攻击，或使用下方道士法器反击/安抚！');
  const hitEl = document.createElement('div');
  hitEl.id = 'ghostHit'; hitEl.className = 'vr-ghost-hit';
  hitEl.style.left = s.ghostPos[0] + '%'; hitEl.style.top = s.ghostPos[1] + '%';
  hitEl.innerHTML = '👻 点击挥剑攻击女鬼！<small>可打散怨气并削弱终面 Boss</small>';
  hitEl.onclick = () => finishRoom('sword');
  vr.appendChild(hitEl);
  const bar = vr.querySelector('#taoRoomBar'); if (bar) bar.style.display = 'flex';
  const bS = vr.querySelector('#roomSword'), bT = vr.querySelector('#roomTal'), bB = vr.querySelector('#roomBell');
  if (bS) bS.onclick = () => finishRoom('sword');
  if (bT) bT.onclick = () => finishRoom('tal');
  if (bB) bB.onclick = () => finishRoom('bell');
}

function taoConfront() {
  vr.innerHTML = `<div class='vr-scene'><img class='main' src='${A('interview_normal')}'><img class='alt' src='${A('interview_dark')}' style='opacity:.45'></div>
    <div class='vr-dark'></div>
    <div class='vr-ui'><b>4 层面试间 · 终面对峙</b>${esc(playerName())}<br><span class='rec' id='rec'>☯️ 法坛就绪</span></div>
    <div class='vr-sub' id='vrSub'>桌上摊着那份《永久劳动合同》，招聘总监李慧敏正阴沉沉地盯着你：“道长，既然来了，不如签了字一起值夜班吧？”</div>
    <div class='vr-tao-bar' style='bottom:120px'>
      <button class='tao-skill' id='goFight'><b>⚡ 拔剑开坛 · 强攻破煞</b><small>先打碎女鬼怨气，再行感化</small></button>
      <button class='tao-skill glow-mercy' id='goMercyFight'><b>🔔 举铃劝善 · 边打边渡</b><small>开场自带 +15% 慧根感化</small></button>
    </div>`;
  moveLight();
  SFX.speak('道长，既然来了，就留下陪我值夜班吧', { rate: .62, pitch: .25, volume: .75 });
  $('#goFight').onclick = () => startBossFight(0);
  $('#goMercyFight').onclick = () => { SFX.bell(); startBossFight(15); };
}

function startBossFight(bonusRedeem = 0) {
  if (bossCleanup) { bossCleanup(); bossCleanup = null; }
  SFX.init(); SFX.droneOn(.9); SFX.heartbeat(84);
  vr.classList.add('open', 'tao-mode');
  let hp = Math.max(55, 100 - S.preDmg);
  let redeem = Math.min(45, S.preRedeem + bonusRedeem);
  let yang = 100;
  let stunnedUntil = 0, charging = false, chargeTimer = null, paused = false, ended = false;
  let redeemStep = 0;
  let lastChoiceNote = '';
  const cds = { sword: 0, tal: 0, thunder: 0, bell: 0 };

  const REDEEM_STEPS = [
    {
      title: '第一渡 · 斩断 0404 霸王卖身契',
      cry: '李慧敏眼角渗出泪光，声音不再尖锐：“道长……那份合同写着‘找不到替班就不准离职’，我去年冬天加班猝死在工位上，连回家的门禁卡都刷不开……”',
      choices: [
        { text: '🗡️「贫道一剑替你劈了这份霸王条款！劳动法都管不到的事，我茅山来管，今夜准你下班！」', reply: '“咔嚓——！”无形的契约枷锁应声碎裂，李慧敏浑身黑雾骤散：“真的……不用再找替班了吗？”', note: '' },
        { text: '📜「44K 冥币算什么大厂福报？把合同烧了，贫道写封推荐信送你去地府考双休编制！」', reply: '李慧敏破涕为笑，怨气瞬间退去大半：“噗……道长说话真逗，那确实比这里通宵强多了。”', note: '' }
      ]
    },
    {
      title: '第二渡 · 关闭凌晨 04:04 告警大屏',
      cry: '安全运营中心的蜂鸣渐渐化作低泣，陈一诺的虚影也走了出来：“道长，我才 23 岁……凌晨的 SIEM 告警一直响个不停，我好困，可是闭上眼就会错过响应……”',
      choices: [
        { text: '⚡「贫道已经用五雷掌把 4 层机房电闸拉了！告警归零，谁爱值班谁去，你们两个快安心闭眼！」', reply: '大屏彻底熄灭，窗外透出一缕微亮晨光。陈一诺长长舒了口气：“好久……没听见这么安静的夜了。”', note: '' },
        { text: '🔔「靠窗第四把椅子已被朱砂封存！从今晚起，世上再无 0404 夜班工位。」', reply: '两人的黑眼圈与灰白死气逐渐褪去，暖金光晕笼罩了整个面试间。', note: '' }
      ]
    },
    {
      title: '第三渡 · 黎明将至，归去来兮',
      cry: '天边泛起鱼肚白，李慧敏与陈一诺牵着手向你深深鞠躬：“道长，谢谢你没有一剑把我们打得魂飞魄散，而是听我们把委屈说完……”',
      choices: [
        { text: '☀️「尘缘已了，执念已消。李慧敏、陈一诺，人间还有热粥与清晨，随贫道金光安然往生吧！」', reply: '金色莲华在脚下绽放，二人含笑挥手，化作漫天温暖晨光升入云端。', note: 'peace' },
        { text: '☯️「等等！要是投胎排队太久，也可以先来贫道的赛博道观当行政前台——五险一金、严格双休、绝不加班！」', reply: '陈一诺眼睛一亮：“真的双休不值夜班吗？！那我们投胎前先兼职帮道长打扫道观！”', note: 'daoist_staff' }
      ]
    }
  ];

  vr.innerHTML = `<div class='boss-arena' id='bossArena'>
    <img class='boss-bg' id='bossBg' src='${A('office_normal')}'>
    <div class='boss-hud'>
      <div class='boss-hud-top'>
        <div class='boss-title'>👻 0404 怨灵 · 李慧敏 <span id='bossPhaseTag'>阶段一：怨气护体（先攻击削弱！）</span></div>
        <div class='player-stats'><span>☯️ ${esc(playerName())}</span><span id='meritHud'>功德：${S.merit}</span></div>
      </div>
      <div class='bar-row'><label>女鬼怨气</label><div class='bar-track'><div class='bar-fill hp' id='hpBar' style='width:${hp}%'></div></div><span class='bar-val' id='hpVal'>${hp}</span></div>
      <div class='bar-row'><label>慧根感化</label><div class='bar-track'><div class='bar-fill redeem' id='rdBar' style='width:${redeem}%'></div></div><span class='bar-val' id='rdVal'>${redeem}%</span></div>
      <div class='bar-row'><label>护体阳气</label><div class='bar-track'><div class='bar-fill yang' id='ygBar' style='width:${yang}%'></div></div><span class='bar-val' id='ygVal'>${yang}</span></div>
    </div>
    <div class='boss-entity' id='bossTarget' style='left:50%;top:46%'>
      <img id='bossImg' src='${A('hr_ghost')}'>
      <div class='boss-tag' id='bossTag'>🗡️ 点击女鬼本体即可挥剑攻击！</div>
    </div>
    <div class='boss-speech' id='bossSpeech'>“臭道士，别多管闲事！这份 44K 夜班合同，今天你签也得签，不签也得签！”</div>
    <div class='vr-tao-bar'>
      <button class='tao-skill' id='skSword'><span class='key'>1</span><b>🗡️ 桃木剑斩</b><small>普攻 14 伤 / 斩断突脸</small></button>
      <button class='tao-skill' id='skTal'><span class='key'>2</span><b>📜 镇魂黄符</b><small>20 伤 + 定身 + 清弹幕</small></button>
      <button class='tao-skill' id='skThunder'><span class='key'>3</span><b>⚡ 五雷正法</b><small>28 高伤 + 震碎煞盾</small></button>
      <button class='tao-skill' id='skBell'><span class='key'>4</span><b>🔔 清心渡魂</b><small id='bellSub'>感化 +15% / 破防后开解</small></button>
    </div>
  </div>`;

  const arena = $('#bossArena'), target = $('#bossTarget'), bImg = $('#bossImg'), bTag = $('#bossTag'), speech = $('#bossSpeech');
  const setSpeech = t => { if (speech) speech.textContent = t; };

  function syncHud() {
    hp = Math.max(0, Math.min(100, Math.round(hp)));
    redeem = Math.max(0, Math.min(100, Math.round(redeem)));
    yang = Math.max(0, Math.min(100, Math.round(yang)));
    const hb = $('#hpBar'), hv = $('#hpVal'), rb = $('#rdBar'), rv = $('#rdVal'), yb = $('#ygBar'), yv = $('#ygVal'), mh = $('#meritHud');
    if (hb) hb.style.width = hp + '%'; if (hv) hv.textContent = hp;
    if (rb) rb.style.width = redeem + '%'; if (rv) rv.textContent = redeem + '%';
    if (yb) yb.style.width = yang + '%'; if (yv) yv.textContent = yang;
    if (mh) mh.textContent = '功德：' + S.merit;

    const softened = hp <= 45 || redeem >= 45;
    if (softened) {
      arena.classList.add('soft');
      target.classList.add('soft');
      if (bImg && !bImg.src.includes('hr_normal')) bImg.src = A('hr_normal');
      const pt = $('#bossPhaseTag'); if (pt) { pt.textContent = '✨ 阶段二：怨气松动！快按【4 清心渡魂】感化她！'; pt.style.color = '#7effc3'; }
      const skB = $('#skBell'); if (skB) skB.classList.add('glow-mercy');
      const bs = $('#bellSub'); if (bs) bs.textContent = `开启第 ${redeemStep + 1}/3 轮道士感化！`;
      if (bTag && !charging) bTag.textContent = '✨ 她执念已动摇！按 [4] 渡魂感化，或继续出剑';
    }
  }

  function clearOrbs() { arena.querySelectorAll('.curse-orb').forEach(o => o.remove()); }

  function checkEnd() {
    if (ended) return true;
    if (redeem >= 100) {
      ended = true; cleanup();
      arena.classList.add('dawn');
      SFX.stopAll(); SFX.purify();
      setTimeout(() => endingTaoistRedeem(lastChoiceNote), 900);
      return true;
    }
    if (yang <= 0) {
      ended = true; cleanup();
      SFX.scream();
      setTimeout(() => endingTaoistFail(), 700);
      return true;
    }
    if (hp <= 0) {
      paused = true; charging = false; clearTimeout(chargeTimer); target.classList.remove('charging'); clearOrbs();
      SFX.bell();
      const ov = document.createElement('div'); ov.className = 'redeem-overlay';
      ov.innerHTML = `<div class='redeem-card'>
        <h3>☯️ 怨气已尽散 · 道长请定夺</h3>
        <div class='ghost-cry'>李慧敏跪坐在微弱的金光里，不再狰狞，只剩疲惫：“道长好法力……我确实害了不少人，但我只是太怕一个人困在 4 层过完永远的黑夜了……您要就此打散我吗？”</div>
        <div class='redeem-choices'>
          <button id='finalRedeem'>🌟 收剑归鞘，以道感化（渡她与陈一诺准点下班 · 推荐真结局）</button>
          <button id='finalSlay' style='border-color:#d9534f;background:rgba(200,40,40,.22)'>⚡ 毫不留情，五雷诛灭（铁血除魔支线结局）</button>
        </div>
      </div>`;
      arena.appendChild(ov);
      ov.querySelector('#finalRedeem').onclick = () => {
        ov.remove(); ended = true; cleanup(); SFX.stopAll(); SFX.purify();
        S.merit += 50; save();
        endingTaoistRedeem('peace');
      };
      ov.querySelector('#finalSlay').onclick = () => {
        ov.remove(); ended = true; cleanup(); SFX.stopAll(); SFX.thunder(); fxThunder();
        S.merit += 15; save();
        setTimeout(() => endingTaoistSlay(), 600);
      };
      return true;
    }
    return false;
  }

  function openRedeemStep() {
    if (ended || paused || redeemStep >= REDEEM_STEPS.length) return;
    paused = true; charging = false; clearTimeout(chargeTimer); target.classList.remove('charging'); clearOrbs();
    const st = REDEEM_STEPS[redeemStep];
    SFX.bell();
    const ov = document.createElement('div'); ov.className = 'redeem-overlay';
    ov.innerHTML = `<div class='redeem-card'>
      <h3>🔔 ${st.title}（${redeemStep + 1}/3）</h3>
      <div class='ghost-cry'>${st.cry}</div>
      <div class='redeem-choices'>${st.choices.map((c, i) => `<button data-ci='${i}'>${c.text}</button>`).join('')}</div>
    </div>`;
    arena.appendChild(ov);
    ov.querySelectorAll('button').forEach(btn => btn.onclick = () => {
      const ch = st.choices[+btn.dataset.ci];
      if (ch.note) lastChoiceNote = ch.note;
      ov.remove();
      redeemStep++;
      const gain = redeemStep >= REDEEM_STEPS.length ? 100 - redeem : 34;
      redeem = Math.min(100, redeem + gain);
      hp = Math.max(10, hp - 10);
      yang = Math.min(100, yang + 15);
      S.merit += 25; save(); updateTaoBanner();
      SFX.purify(); fxPop(`道士感化 +${gain}%！功德 +25`, 'mercy');
      setSpeech(ch.reply);
      paused = false;
      syncHud();
      checkEnd();
    });
  }

  function hitBoss(dmg, kind, msg, bonusMercy = 0) {
    if (ended || paused) return;
    const rect = target.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let totalDmg = dmg;
    if (charging) {
      charging = false; clearTimeout(chargeTimer); target.classList.remove('charging');
      totalDmg += 10; bonusMercy += 8; S.merit += 12;
      msg = '💥 成功打断贴脸突袭！“哎哟！哪来的道士不讲武德，贴脸都被抽飞了！”';
      fxPop(`打断暴击 -${totalDmg}！`, 'atk', cx, cy - 30);
    } else {
      fxPop(`-${totalDmg} 怨气`, 'atk', cx, cy - 18);
    }
    hp -= totalDmg;
    redeem = Math.min(95, redeem + bonusMercy);
    S.merit += 5; save(); updateTaoBanner();
    target.classList.remove('hit'); void target.offsetWidth; target.classList.add('hit');
    if (kind === 'sword') { SFX.sword(); fxSlash(cx, cy); }
    else if (kind === 'tal') { SFX.talisman(); fxTalisman('镇魂定身', cx, cy); }
    else if (kind === 'thunder') { SFX.thunder(); fxThunder(); }
    setSpeech(msg);
    syncHud();
    checkEnd();
  }

  function useSkill(name) {
    if (ended || paused) return;
    const now = Date.now();
    if (now < cds[name]) return;
    if (name === 'sword') {
      cds.sword = now + 480;
      hitBoss(14, 'sword', hp <= 45 ? '“别打了道长……我快撑不住了……听我解释好不好？”' : rnd(['“嘶！百年桃木剑好烫！”', '“别拿木头戳我！我只是想招个替班！”', '“住手！再打我加班费都没了！”']), 3);
    } else if (name === 'tal') {
      cds.tal = now + 2400;
      stunnedUntil = now + 2200;
      target.classList.add('stunned');
      setTimeout(() => target && target.classList.remove('stunned'), 2200);
      clearOrbs();
      hitBoss(20, 'tal', '“动不了了！这天师镇魂符竟然把满屏告警都清掉了？！”', 6);
    } else if (name === 'thunder') {
      cds.thunder = now + 4600;
      clearOrbs();
      hitBoss(28, 'thunder', '“轰隆——！五雷正法劈碎了她的煞气护盾！怨气大幅消散！”', 8);
    } else if (name === 'bell') {
      cds.bell = now + 2400;
      if (hp <= 45 || redeem >= 45) {
        openRedeemStep();
      } else {
        SFX.bell();
        redeem = Math.min(90, redeem + 15); yang = Math.min(100, yang + 12); S.merit += 8; save(); updateTaoBanner();
        fxPop('清心感化 +15% · 阳气 +12', 'mercy');
        setSpeech('“叮铃铃——”清心铜铃让女鬼神情恍惚：“别念了……再打散我一点怨气，我就跟你说实话……”');
        syncHud();
        checkEnd();
      }
    }
    updateCdUI();
  }

  function updateCdUI() {
    const now = Date.now();
    [['skSword', 'sword'], ['skTal', 'tal'], ['skThunder', 'thunder'], ['skBell', 'bell']].forEach(([id, k]) => {
      const el = $('#' + id); if (el) el.disabled = now < cds[k];
    });
  }

  target.onclick = () => useSkill('sword');
  $('#skSword').onclick = () => useSkill('sword');
  $('#skTal').onclick = () => useSkill('tal');
  $('#skThunder').onclick = () => useSkill('thunder');
  $('#skBell').onclick = () => useSkill('bell');

  const onKey = e => {
    if (e.key === '1') useSkill('sword');
    else if (e.key === '2') useSkill('tal');
    else if (e.key === '3') useSkill('thunder');
    else if (e.key === '4') useSkill('bell');
  };
  document.addEventListener('keydown', onKey);

  const cdIv = setInterval(updateCdUI, 150);
  const moveIv = setInterval(() => {
    if (ended || paused || Date.now() < stunnedUntil) return;
    const nx = 22 + Math.random() * 56, ny = 32 + Math.random() * 24;
    target.style.left = nx + '%'; target.style.top = ny + '%';
  }, 1900);

  const atkIv = setInterval(() => {
    if (ended || paused || Date.now() < stunnedUntil) return;
    const softened = hp <= 45 || redeem >= 45;
    if (!charging && Math.random() < (softened ? .22 : .42)) {
      charging = true;
      target.classList.add('charging');
      if (bTag) bTag.textContent = '⚠️ 她正在蓄力突脸！快点击她或放技能打断！';
      setSpeech('⚠️ 女鬼双目发红，准备贴脸突袭！快挥桃木剑 / 黄符 / 五雷打断她！');
      SFX.whisper(.9, .24);
      chargeTimer = setTimeout(() => {
        if (!charging || ended || paused) return;
        charging = false; target.classList.remove('charging');
        if (bTag) bTag.textContent = '🗡️ 点击女鬼本体即可挥剑攻击！';
        yang -= softened ? 10 : 18;
        SFX.staticBurst(.4, .35);
        vr.classList.add('shake'); setTimeout(() => vr.classList.remove('shake'), 380);
        fxPop(`未打断突袭！阳气 -${softened ? 10 : 18}`, 'hurt');
        setSpeech('“嘿嘿，吓到你了吧？快把合同签了！”（提示：蓄力时点她可反杀打断！）');
        syncHud(); checkEnd();
      }, 2400);
    } else if (arena.querySelectorAll('.curse-orb').length < (softened ? 1 : 3)) {
      const orb = document.createElement('div');
      orb.className = 'curse-orb';
      orb.textContent = rnd(['🚨 04:04 告警', '❌ 离职申请已驳回', '📄 永久劳动合同', '🌙 今晚通宵巡检']);
      orb.style.left = (15 + Math.random() * 68) + '%';
      orb.style.top = (28 + Math.random() * 34) + '%';
      orb.onclick = ev => {
        ev.stopPropagation(); orb.remove();
        SFX.sword(); fxSlash(ev.clientX, ev.clientY);
        S.merit += 3; save();
        fxPop('斩断诅咒！功德 +3', 'atk', ev.clientX, ev.clientY - 14);
        syncHud();
      };
      arena.appendChild(orb);
      setTimeout(() => {
        if (!document.contains(orb) || ended || paused) return;
        orb.remove();
        yang -= 8; SFX.knock(1, .2, .5);
        fxPop('被加班弹幕命中！阳气 -8', 'hurt');
        syncHud(); checkEnd();
      }, 4200);
    }
  }, 2100);

  function cleanup() {
    clearInterval(cdIv); clearInterval(moveIv); clearInterval(atkIv); clearInterval(vrRec);
    clearTimeout(chargeTimer); document.removeEventListener('keydown', onKey);
  }
  bossCleanup = cleanup;
  syncHud();
}

async function endingTaoistRedeem(note = 'peace') {
  S.lv = 0; S.ended = true; S.purified = true; S.endingType = 'redeem'; save();
  vr.classList.remove('open', 'tao-mode');
  body.className = 'lv5 purified'; document.documentElement.dataset.lv = 5;
  $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = 'none');
  document.title = '功德圆满 - 道士感化真结局';
  const d = new Date(), date = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  window.scrollTo(0, 0);
  const extraLine = note === 'daoist_staff'
    ? '特别备注：李慧敏、陈一诺已欣然接受道长邀约，转生前先在【赛博道观】兼职行政前台（严格双休、五险一金、绝不夜班）。'
    : '特别备注：青禾安全 4 层 0404 工位已永久封存断电，两位打工人卸下执念，随晨光安然归去。';
  app.innerHTML = `<div class='end tao-good'>
    <h1>功 德 圆 满</h1>
    <div class='sub'>道士感化真结局 · 准予下班 · 阳气归来</div>
    <div class='contract'>
      <h2>青禾安全 · 正式离职与超度文书</h2>
      <p>主持道长：<u>${esc(playerName())}</u>（累计功德：<u>${S.merit}</u>）</p>
      <p>解脱员工：<u>李慧敏（原招聘总监）</u>、<u>陈一诺（原安全运营工程师）</u></p>
      <p>解除工位：<u>${esc(jobPlace())} 0404 夜间工位（已物理断电封存）</u></p>
      <p>下班时间：<u>${date} ${nowStr()}（即日起永不再加班）</u></p>
      <p>道长判词：<u>生前尽职尽责，何必死后仍为黑心合同所困？贫道以桃木剑破其煞、以清心铃渡其魂，准予二位即刻打卡下班，往生光明！</u></p>
      <p>${extraLine}</p>
      <div class='seal' id='seal'>太上老君<br><b>准予下班</b><br>茅山超度印</div>
    </div>
    <div class='end-photos'>
      <figure><img src='${A('hr_normal')}'><figcaption>李慧敏 · 已释怀下班<br>“原来不用找替班，也能天亮。”</figcaption></figure>
      <figure><img src='${A('candidate_normal')}'><figcaption>陈一诺 · 平安归去<br>“道长，我终于睡了个好觉！”</figcaption></figure>
    </div>
    <div class='typer' id='typer'></div>
    <div class='end-actions' id='endActions'>
      <a href='javascript:;' id='returnPurified' class='btn tao'>☀️ 返回阳气满满的「大厂直聘」</a>
      <a href='javascript:;' id='replayBoss' class='btn mercy'>⚔️ 再打一局终面 Boss</a>
      <a href='javascript:;' id='resetAll' class='btn line'>🔄 清除存档从头体验</a>
    </div>
    <section class='end-series' id='endSeries'>
      <h3>☯️ 已解锁真结局：【道士感化 · 黎明下班】</h3>
      <p>你用桃木剑与镇魂符攻破了女鬼的怨气护盾，却没有一味诛杀，而是以清心渡魂铃解开了她们被 996 霸王合同困住的执念。整座写字楼的阴霾已彻底消散！</p>
    </section>
    <div class='end-foot' id='endFoot'>☀️ 天亮了，点击上方按钮即可回到净化后的网站</div>
  </div>`;
  let leftEnd = false;
  const restoreChrome = () => {
    leftEnd = true; SFX.stopAll();
    $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = '');
    appliedLv = -1;
  };
  $('#returnPurified').onclick = () => { restoreChrome(); location.hash = '#/job/j404'; route(); applyLv(false); toast('☀️ 全站已恢复阳气！欢迎道长归来', 3200); };
  $('#replayBoss').onclick = () => { restoreChrome(); S.purified = false; S.preDmg = 0; S.preRedeem = 0; save(); startBossFight(0); };
  $('#resetAll').onclick = () => { leftEnd = true; hardReset(); };
  SFX.purify();
  await wait(1100); if (leftEnd) return;
  const sl = $('#seal'); if (sl) sl.classList.add('on'); SFX.bell();
  const txt = `谢谢你，${playerName()}。我们终于可以准点下班了。`, ty = $('#typer');
  SFX.speak(txt, { rate: .92, pitch: 1.15, volume: .85 });
  for (const ch of txt) { if (leftEnd) return; if (ty) ty.textContent += ch; await wait(95); }
  if (leftEnd) return;
  const ea = $('#endActions'), es = $('#endSeries'), ef = $('#endFoot');
  if (ea) ea.style.opacity = 1; if (es) es.classList.add('show'); if (ef) ef.style.opacity = 1;
}

async function endingTaoistSlay() {
  S.lv = 0; S.ended = true; S.endingType = 'slay'; save();
  vr.classList.remove('open', 'tao-mode');
  body.className = 'lv5'; document.documentElement.dataset.lv = 5;
  $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = 'none');
  document.title = '铁血除魔 - 支线结局';
  window.scrollTo(0, 0);
  app.innerHTML = `<div class='end'>
    <h1 style='color:#ffcf66'>铁 血 除 魔</h1>
    <div class='sub'>支线结局 · 五雷轰顶 · 怨灵灰飞烟灭</div>
    <div class='contract'>
      <h2>茅山除祟结案记录</h2>
      <p>执剑道长：<u>${esc(playerName())}</u>（累计功德：<u>${S.merit}</u>）</p>
      <p>处理结果：<u>五雷正法劈散青禾安全 4 层所有怨灵，0404 工位自此再无闹鬼传闻。</u></p>
      <p>道长叹息：<u>妖孽虽除，然李慧敏与陈一诺本也是受苦的打工人，未能以道感化、渡其往生，终究少了几分慈悲圆融。</u></p>
      <div class='seal on' id='seal'>除魔结案<br><b>雷法镇煞</b></div>
    </div>
    <div class='end-actions' style='opacity:1'>
      <a href='javascript:;' id='tryRedeem' class='btn mercy'>🔔 时光倒流 · 改走【道士感化真结局】</a>
      <a href='javascript:;' id='backHome' class='btn line'>返回招聘首页</a>
    </div>
  </div>`;
  $('#tryRedeem').onclick = () => {
    $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = '');
    S.preDmg = 25; S.preRedeem = 25; save(); startBossFight(15);
  };
  $('#backHome').onclick = () => {
    $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = '');
    location.hash = '#/'; route();
  };
}

async function endingTaoistFail() {
  vr.classList.remove('open', 'tao-mode');
  body.className = 'lv5'; document.documentElement.dataset.lv = 5;
  $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = 'none');
  document.title = '道长翻车 - 大厂直殡';
  window.scrollTo(0, 0);
  app.innerHTML = `<div class='end'>
    <h1>道 长 翻 车 了</h1>
    <div class='sub'>护体阳气耗尽 · 竟被女鬼反手拉去值夜班！</div>
    <div class='contract'>
      <h2>临时抓壮丁 · 劳动合同</h2>
      <p>甲方：<u>青禾安全 · 李慧敏</u>　乙方：<u>${esc(playerName())}</u></p>
      <p>翻车原因：<u>打鬼时未及时斩断加班弹幕 / 未打断突脸蓄力，护体阳气归零，桃木剑被没收充公。</u></p>
      <p>李慧敏留言：<u>“哈哈，道长也会被 04:04 告警干趴下？快起来再战一局吧！”</u></p>
      <div class='seal on' id='seal'>暂时翻车<br><b>罚值一晚</b></div>
    </div>
    <div class='end-actions' style='opacity:1'>
      <a href='javascript:;' id='retryBoss' class='btn tao'>⚡ 重整道袍 · 立刻复仇感化她！</a>
      <a href='javascript:;' id='backHome' class='btn line'>返回招聘页</a>
    </div>
  </div>`;
  $('#retryBoss').onclick = () => {
    $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = '');
    startBossFight(10);
  };
  $('#backHome').onclick = () => {
    $$('.topnav,.search-hero,.footer,.side-tools,.debunk,.ticker,.tao-banner').forEach(e => e.style.display = '');
    S.lv = 2; save(); location.hash = '#/job/j404'; route();
  };
}

/* ---------- 与七章完整剧情引擎互通 ---------- */
window.onDaoshiPurified = (st, jump) => {
  S.purified = true; S.lv = 0; S.ended = true;
  if (st) { S.merit = st.merit || S.merit; if (st.daoName) S.name = st.daoName; }
  save();
  appliedLv = -1;
  if (jump) {
    location.hash = '#/job/j404';
    route();
    applyLv(false);
    toast('☀️ 青禾安全 4 层怨气已彻底化解！欢迎道长重回人间阳气版', 3600);
  }
};

/* ---------- 启动 ---------- */
route();
applyLv(false);
setTimeout(() => locateCity(false), 700);
if (S.lv === 3 && !S.purified) { setTimeout(() => toast('欢迎回来，' + playerName() + '。她一直在等你。', 2800), 800); document.addEventListener('click', function f() { SFX.droneOn(1); SFX.musicBox(true, .07); document.removeEventListener('click', f); }); }
if (S.ended && !S.purified) setTimeout(() => toast('欢迎回来，' + playerName() + '。', 2400), 800);
if (window.FPS_HORROR && !new URLSearchParams(location.search).has('browse')) {
  if (!S.purified) setTimeout(() => window.FPS_HORROR.open(), 120);
}
})();
