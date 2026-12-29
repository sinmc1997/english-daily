import * as E from './engine.js';
import * as S from './speech.js';
import { SCENES, PLACEMENT, THEMES, PAINS, GOALS, WORDS } from './content.js';
import { st, save, reset, exportText, importText, putCard, dropCard, setAbility, setSession, watchTabs } from './store.js';
import * as Sync from './sync.js';
import { Run, drill, answer, modeOf } from './session.js';
import { h, mount, toast, icon, chips } from './ui.js';
import { STORIES, pickStory, minutesOf } from './stories.js';
import { openStory } from './reader.js';

const today = () => E.dayNo();
const GOAL_THEME = ['work', 'travel', 'work', 'social'];

// ---------- 外框 ----------
const TABS = [['today', '今日', 'sun'], ['bank', '語塊庫', 'book'], ['weak', '弱點', 'target'], ['progress', '進度', 'chart'], ['settings', '設定', 'gear']];
let tab = 'today';
function shell(content) {
  mount(h('div', { class: 'shell' },
    h('nav', { class: 'nav', 'aria-label': '主選單' }, h('span', { class: 'brand' }, '每日英語'),
      ...TABS.map(([id, name, ic]) => h('button', { class: 'tab', 'aria-current': (tab === 'stories' ? 'today' : tab) === id ? 'page' : null, onclick: () => go(id) }, icon(ic), h('span', {}, name)))),
    h('main', { class: 'page' }, content)));
}
const PAGES = { today: () => home(), bank: () => bank(), weak: () => weak(), progress: () => progress(), settings: () => settings(), stories: () => stories() };
export function go(id) {
  S.stopSpeaking(); tab = id;
  if (!st.profile) return onboarding();
  shell(PAGES[id]());
  window.scrollTo(0, 0);
}
// 另一部機有新紀錄：上緊課或者打緊字就唔郁個畫面
function refresh() {
  if (document.getElementById('join') && st.profile) return go('today');
  if (!document.querySelector('.shell') || tab === 'settings' || document.activeElement?.matches('input,textarea,select')) return;
  const y = scrollY; shell(PAGES[tab]()); window.scrollTo(0, y);
}

// ---------- 同步狀態 ----------
const ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? '啱啱' : m < 60 ? `${m} 分鐘前` : m < 1440 ? `${Math.floor(m / 60)} 個鐘前` : `${Math.floor(m / 1440)} 日前`; };
function syncText() {
  const { state, at, msg } = Sync.status;
  return state === 'off' ? '未開同步，紀錄只喺呢部機' : state === 'busy' ? '同步緊…' : state === 'error' || state === 'offline' ? msg : at ? `已同步 · ${ago(at)}` : '等緊同步';
}
function syncLine() {
  const el = h('button', { class: 'syncline', onclick: () => go('settings') }), draw = () => { el.textContent = syncText(); el.classList.toggle('bad', Sync.status.state === 'error'); };
  draw(); const off = Sync.watch(() => (el.isConnected ? draw() : off())); return el;
}

// ---------- 今日 ----------
function weekDots() {
  const t = today(), used = E.streak(st.days, t).used, names = ['日', '一', '二', '三', '四', '五', '六'];
  return h('div', { class: 'week' }, ...Array.from({ length: 7 }, (_, i) => {
    const d = t - 6 + i, done = st.days[d]?.done, fz = used.includes(d);
    return h('div', { class: `dot ${done ? 'on' : fz ? 'fz' : ''} ${d === t ? 'now' : ''}` }, h('i', { 'aria-label': done ? '已完成' : fz ? '用咗補假' : '未做' }, done ? '✓' : fz ? '假' : ''), h('span', {}, names[(d + 4) % 7]));
  }));
}
function home() {
  const t = today(), s = E.streak(st.days, t), lv = E.levelOf(st.ability), day = st.days[t];
  const ses = st.session?.date === t ? st.session : null;
  const pick = ses ? { scene: SCENES.find(x => x.id === ses.scene), round: ses.round, isNew: ses.isNew } : E.pickScene(SCENES, st, t);
  const due = E.dueCards(st.cards, t).length;
  const start = quick => new Run({ pick, quick, exit: () => go('today') }).start();
  const left = ses ? Math.max(1, Math.ceil(ses.total / 60 - ses.elapsed / 60)) : 20;
  return h('div', { class: 'stack' },
    h('header', { class: 'row between' }, h('h1', {}, day?.done ? '今日做咗喇' : `${st.profile.name}，開始啦`), h('div', { class: 'streak', title: `補假：${s.freeze} 張` }, h('b', {}, s.n), ' 日連續')),
    h('section', { class: 'hero' },
      h('p', { class: 'kicker' }, `L${pick.scene.lv} · ${THEMES[pick.scene.theme]} · ${pick.isNew ? '新情境' : `第 ${pick.round} 次，今次少啲提示`}`),
      h('h2', {}, pick.scene.title), h('p', {}, pick.scene.goal),
      h('p', { class: 'soft' }, `對手：${pick.scene.who}（${pick.scene.role}）${due ? `　·　${due} 句要溫` : ''}`),
      h('button', { class: 'btn main big', onclick: () => (ses ? new Run({ resume: ses, pick, exit: () => go('today') }).start() : start(false)) }, ses ? `繼續，剩 ${left} 分鐘` : day?.done ? '再做 20 分鐘' : '開始 20 分鐘'),
      ses ? h('button', { class: 'btn onhero', onclick: () => { setSession(null); save(); go('today'); } }, '由頭嚟過')
        : h('button', { class: 'btn onhero', onclick: () => start(true) }, '今日好趕，做 5 分鐘')),
    h('section', { class: 'card' }, h('b', {}, '點樣練'), chips(MODES, modeOf(), v => { st.profile = { ...st.profile, mode: v, at: Date.now() }; setSession(null); save(); go('today'); }), h('p', { class: 'soft small' }, modeOf() === 'type' ? '唔使開口：聽對話、聽寫、打字回覆。' : '有跟讀同開口對話，要用咪。')),
    storyCard(),
    weekDots(),
    s.freeze ? h('p', { class: 'soft small' }, `有 ${s.freeze} 張補假：漏一日都唔會斷連續。`) : null,
    h('section', { class: 'card' }, h('div', { class: 'row between' }, h('b', {}, `L${lv} ${E.LEVELS[lv].name}`), h('span', { class: 'soft' }, lv < 6 ? `去 L${lv + 1} ${Math.floor((st.ability - lv) * 100)}%` : '最高級')),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((st.ability - lv) * 100)}%` })), h('p', { class: 'soft small' }, `呢級做到：${E.LEVELS[lv].can}`)),
    syncLine());
}

const MODES = [['type', '聽＋打字'], ['speak', '加埋開口講']];

// ---------- 短文同長聽力 ----------
const KIND = { read: '短文', listen: '長聽力' };
const storyInfo = s => `L${s.lv} · ${KIND[s.kind]} · 約 ${minutesOf(s)} 分鐘`;
function storyCard() {
  const s = pickStory(STORIES, st.stories, st.ability);
  return s && h('section', { class: 'card' }, h('p', { class: 'kicker' }, `加餸 · ${storyInfo(s)}`), h('b', {}, s.title), h('p', { class: 'soft small' }, `${s.about}。唔使開口。`),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => openStory(s, () => go('today')) }, st.stories[s.id] ? '再做一次' : '開始'), h('button', { class: 'link', onclick: () => go('stories') }, `睇晒 ${STORIES.length} 篇`)));
}
function stories() {
  return h('div', { class: 'stack' }, h('div', {}, h('button', { class: 'link', onclick: () => go('today') }, '返今日')), h('h1', {}, '短文同長聽力'), h('p', { class: 'soft' }, '用返學過嘅語塊，睇長啲、聽長啲。全部用揀嘅，唔使開口。'),
    ...[...new Set(STORIES.map(s => s.lv))].map(lv => h('section', { class: 'card' }, h('b', {}, `L${lv} ${E.LEVELS[lv].name}`), h('ul', { class: 'list' }, ...STORIES.filter(s => s.lv === lv).map(s => { const d = st.stories[s.id];
      return h('li', {}, h('div', { class: 'grow' }, h('p', {}, s.title), h('p', { class: 'soft small' }, `${KIND[s.kind]} · 約 ${minutesOf(s)} 分鐘 · ${s.about}`)), d ? h('span', { class: 'tag' }, `最好 ${Math.round(d.best * 100)}%`) : null, h('button', { class: 'btn', 'aria-label': `${d ? '再做' : '開始'}：${s.title}`, onclick: () => openStory(s, () => go('stories')) }, d ? '再做' : '開始')); })))));
}

// ---------- 語塊庫 ----------
let bankFilter = 'all';
function bank() {
  const t = today(), all = Object.values(st.cards).filter(c => !c.del);
  const show = all.filter(c => bankFilter === 'all' || (bankFilter === 'got' ? E.isMastered(c) : bankFilter === 'mine' ? c.mine : !E.isMastered(c))).sort((a, b) => a.due - b.due);
  const zh = h('input', { id: 'mzh', placeholder: '中文意思', maxlength: 120 }), en = h('input', { id: 'men', placeholder: '英文句子', maxlength: 160, lang: 'en' });
  const add = () => { if (!zh.value.trim() || !E.tokens(en.value).length) return toast('中文同英文都要填'); addMine(en.value.trim(), zh.value.trim()); toast('已加入，今日就會溫到'); go('bank'); };
  return h('div', { class: 'stack' }, h('h1', {}, '語塊庫'),
    h('p', { class: 'soft' }, `已掌握 ${all.filter(E.isMastered).length} 句，學緊 ${all.filter(c => !E.isMastered(c)).length} 句。隔 ${E.MASTER_DAYS} 日都記得，先算掌握。`),
    h('section', { class: 'card' }, h('b', {}, '加自己想講嘅句子'), h('label', { for: 'mzh' }, '中文'), zh, h('label', { for: 'men' }, '英文'), en, h('button', { class: 'btn', onclick: add }, '加入')),
    chips([['all', '全部'], ['learn', '學緊'], ['got', '已掌握'], ['mine', '自己加']], bankFilter, v => { bankFilter = v; go('bank'); }),
    show.length ? h('ul', { class: 'list' }, ...show.map(c => h('li', {},
      h('button', { class: 'ico', 'aria-label': `讀出 ${c.en}`, onclick: () => S.speak(E.fill(c.ex || c.en, st.profile), { voice: S.pickVoice('f', st.prefs.voice), rate: 0.9 }) }, icon('sound')),
      h('div', { class: 'grow' }, h('p', { class: 'en' }, E.fill(c.ex || c.en, st.profile)), h('p', { class: 'soft small' }, c.exZh || c.zh)),
      h('span', { class: 'tag' }, E.isMastered(c) ? '已掌握' : c.due <= t ? '今日溫' : `${c.due - t} 日後`),
      c.mine ? h('button', { class: 'ico', 'aria-label': '刪除', onclick: () => { if (confirm(`刪除「${c.en}」？`)) { dropCard(c.id); save(); go('bank'); } } }, icon('x')) : null)))
      : h('p', { class: 'empty' }, all.length ? '呢類暫時未有。' : '做完第一課，學過嘅句子會自動入嚟。'));
}
export function addMine(en, zh) { const id = 'u:' + E.normalize(en).slice(0, 60); if (!st.cards[id] || st.cards[id].del) putCard({ ...E.newCard(id, { en, zh }, today()), mine: true }); save(); }

// ---------- 弱點 ----------
function weak() {
  const all = Object.values(st.weak).filter(w => w.n > 0).sort((a, b) => b.n - a.n);
  const sound = all.filter(w => w.kind !== 'point'), points = all.filter(w => w.kind === 'point');
  const byKind = Object.keys(E.MISS_KIND).map(k => [k, sound.filter(w => w.kind === k)]).filter(x => x[1].length).sort((a, b) => b[1].reduce((n, w) => n + w.n, 0) - a[1].reduce((n, w) => n + w.n, 0));
  return h('div', { class: 'stack' }, h('h1', {}, '弱點'),
    h('p', { class: 'soft' }, '做課嗰陣自動記低。之後做得返啱，就會自動消失。'),
    !all.length ? h('p', { class: 'empty' }, '未有紀錄。做一課之後，呢度會話你知成日漏咗啲乜。') : null,
    ...byKind.map(([k, ws]) => h('section', { class: 'card' }, h('b', {}, (modeOf() === 'type' && E.MISS_KIND[k].hearName) || E.MISS_KIND[k].name), h('p', { class: 'soft small' }, (modeOf() === 'type' && E.MISS_KIND[k].hear) || E.MISS_KIND[k].tip),
      h('div', { class: 'words' }, ...ws.slice(0, 12).map(w => h('span', { class: 'word' }, w.w, w.heard ? h('small', {}, `${modeOf() === 'type' ? '你打' : '聽到'} ${w.heard}`) : null, h('small', {}, `${w.n} 次`)))),
      h('button', { class: 'btn', onclick: () => drill([...new Set(ws.map(w => w.ex))].slice(0, 5), () => go('weak')) }, '即刻練'))),
    points.length ? h('section', { class: 'card' }, h('b', {}, '對話入面漏咗嘅重點'), h('ul', { class: 'list flat' }, ...points.slice(0, 15).map(w => h('li', {}, h('div', { class: 'grow' }, h('p', {}, w.w), h('p', { class: 'en soft' }, w.ex)))))) : null);
}

// ---------- 進度 ----------
const dateOf = d => new Date(d * 86400000); // dayNo 已經計咗時差，所以一律用 UTC 讀返
const dayName = d => `${dateOf(d).getUTCMonth() + 1} 月 ${dateOf(d).getUTCDate()} 日`, WD = ['日', '一', '二', '三', '四', '五', '六'];
const mins = x => Math.round(x?.min || 0), sec = x => (x?.lat ? (x.lat / 1000).toFixed(1) : null);
const sceneName = id => SCENES.find(x => x.id === id)?.title;
const devName = k => (k === 'old' ? '之前' : k.split('-')[0]);

function trend(title, unit, pts, better) {
  if (pts.length < 2) return h('section', { class: 'card' }, h('b', {}, title), h('p', { class: 'soft small' }, '做夠兩日就會見到走勢。'));
  const W = 300, H = 80, v = pts.map(p => p[1]), lo = Math.min(...v), span = Math.max(...v) - lo || 1;
  const xy = pts.map((p, i) => [8 + i * (W - 16) / (pts.length - 1), H - 10 - (p[1] - lo) / span * (H - 24)]);
  const box = h('div', { class: 'plot', html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}由 ${v[0]} 變 ${v.at(-1)} ${unit}"><line class="pick" y1="4" y2="${H - 4}" x1="-9" x2="-9"/><polyline points="${xy.map(p => p.map(n => n.toFixed(1)).join()).join(' ')}"/><circle r="4.5"/></svg>` });
  const num = h('b', { class: 'num' }), when = h('span', { class: 'soft small' }), dot = box.querySelector('circle'), line = box.querySelector('.pick');
  const at = (i, on) => { num.textContent = v[i]; when.textContent = on ? dayName(pts[i][0]) : '最近'; dot.setAttribute('cx', xy[i][0]); dot.setAttribute('cy', xy[i][1]); const x = on ? xy[i][0] : -9; line.setAttribute('x1', x); line.setAttribute('x2', x); };
  const move = e => { const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; at(Math.max(0, Math.min(pts.length - 1, Math.round((x - 8) / (W - 16) * (pts.length - 1)))), true); };
  box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move); box.addEventListener('pointerleave', () => at(pts.length - 1));
  at(pts.length - 1);
  return h('section', { class: 'card' }, h('div', { class: 'row between' }, h('b', {}, title), h('span', {}, when, ' ', num, ` ${unit}`)), box, h('p', { class: 'soft small' }, `第一次 ${v[0]}，最近 ${v.at(-1)}。${better}`));
}

let calMonth = null, calDay = null;
function dayDetail(d) {
  const x = st.days[d];
  if (!x) return h('div', { class: 'detail' }, h('b', {}, `${dayName(d)}（${WD[dateOf(d).getUTCDay()]}）`), h('p', { class: 'soft small' }, '呢日冇練。'));
  const by = {}; for (const [k, v] of Object.entries(x.by || {})) if (k !== 'old') by[devName(k)] = (by[devName(k)] || 0) + v;
  const facts = [['對話中重點', x.talk != null && x.talk + '%'], ['聽寫', x.dict != null && x.dict + '%'], ['跟讀', x.shadow != null && x.shadow + '%'], ['聽', x.listen != null && x.listen + '%'], ['反應', sec(x) && sec(x) + ' 秒'], ['一口氣講', x.wpm && x.wpm + ' 字／分鐘'], ['程度', x.ab && 'L' + x.ab.toFixed(1)]].filter(f => f[1]);
  return h('div', { class: 'detail' }, h('div', { class: 'row between' }, h('b', {}, `${dayName(d)}（${WD[dateOf(d).getUTCDay()]}）`), h('span', {}, `${mins(x)} 分鐘`)),
    x.sc?.length ? h('p', {}, x.sc.map(sceneName).filter(Boolean).join('、')) : null,
    facts.length ? h('dl', {}, ...facts.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))) : h('p', { class: 'soft small' }, '未做完成課，所以冇分數。'),
    Object.keys(by).length > 1 ? h('p', { class: 'soft small' }, Object.entries(by).map(([k, v]) => `${k} ${Math.round(v)} 分鐘`).join('，')) : null);
}
function calendar() {
  const box = h('section', { class: 'card' }), t = today();
  const draw = () => {
    const now = dateOf(t), m = calMonth ?? now.getUTCFullYear() * 12 + now.getUTCMonth(), y = Math.floor(m / 12), mo = m % 12;
    const first = Date.UTC(y, mo, 1) / 86400000, n = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(), used = E.streak(st.days, t).used;
    const sel = calDay != null && calDay >= first && calDay < first + n ? calDay : t >= first && t < first + n ? t : null;
    const list = Array.from({ length: n }, (_, i) => first + i), had = list.filter(d => st.days[d]?.done);
    const move = k => () => { calMonth = m + k; calDay = null; draw(); };
    const nowM = now.getUTCFullYear() * 12 + now.getUTCMonth();
    box.replaceChildren(
      h('div', { class: 'row between' }, h('button', { class: 'ico', 'aria-label': '上個月', onclick: move(-1) }, '‹'), h('b', { 'aria-live': 'polite' }, `${y} 年 ${mo + 1} 月`), h('button', { class: 'ico', 'aria-label': '下個月', disabled: m >= nowM, onclick: move(1) }, '›')),
      h('div', { class: 'cal' }, ...WD.map(w => h('span', { class: 'soft small', 'aria-hidden': 'true' }, w)), ...Array.from({ length: dateOf(first).getUTCDay() }, () => h('span', {})),
        ...list.map(d => { const v = mins(st.days[d]), lv = v >= 20 ? 3 : v >= 10 ? 2 : v > 0 ? 1 : 0, fz = used.includes(d);
          return h('button', { class: `day l${lv} ${d === t ? 'now' : ''}`, 'aria-pressed': String(d === sel), disabled: d > t, 'aria-label': `${dayName(d)}，${v ? v + ' 分鐘' : fz ? '用咗補假' : '冇練'}`, onclick: () => { calDay = d; draw(); } }, String(d - first + 1), h('small', {}, v ? String(v) : fz ? '假' : '')); })),
      h('p', { class: 'soft small' }, `呢個月練咗 ${had.length} 日，${list.reduce((a, d) => a + mins(st.days[d]), 0)} 分鐘。格仔入面係分鐘數，撳一日睇詳情。`),
      sel != null ? dayDetail(sel) : null);
  };
  draw(); return box;
}
let logMore = false;
function log(ds) {
  const rows = ds.slice().reverse(), show = logMore ? rows : rows.slice(0, 10), c = v => h('td', {}, v == null || v === false ? '—' : String(v));
  if (!rows.length) return null;
  return h('section', { class: 'card' }, h('b', {}, '每日紀錄'), h('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': '每日紀錄表' }, h('table', {},
    h('thead', {}, h('tr', {}, ...['日期', '分鐘', '聽', '聽寫', '對話', '跟讀', '反應（秒）', '字／分', '程度'].map(x => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, ...show.map(([d, x]) => h('tr', {}, h('th', { scope: 'row' }, `${dateOf(d).getUTCMonth() + 1}/${dateOf(d).getUTCDate()}`), c(mins(x)), c(x.listen != null && x.listen + '%'), c(x.dict != null && x.dict + '%'), c(x.talk != null && x.talk + '%'), c(x.shadow != null && x.shadow + '%'), c(sec(x)), c(x.wpm), c(x.ab && 'L' + x.ab.toFixed(1))))))),
    rows.length > 10 ? h('button', { class: 'btn', onclick: e => { logMore = !logMore; e.target.closest('section').replaceWith(log(ds)); } }, logMore ? '收埋' : `睇晒 ${rows.length} 日`) : null);
}
function progress() {
  const t = today(), ds = Object.entries(st.days).map(([d, x]) => [+d, x]).sort((a, b) => a[0] - b[0]), lv = E.levelOf(st.ability), s = E.streak(st.days, t);
  const sum = (a, b) => ds.filter(([d]) => d > a && d <= b).reduce((n, [, x]) => n + mins(x), 0), wk = sum(t - 7, t), prev = sum(t - 14, t - 7);
  const got = Object.values(st.cards).filter(c => !c.del && E.isMastered(c)).length;
  const series = (f, n = 30) => ds.map(([d, x]) => [d, f(x)]).filter(p => p[1]).slice(-n);
  return h('div', { class: 'stack' }, h('h1', {}, '進度'),
    h('div', { class: 'stats four' }, ...[['累積', sum(-1, t), '分鐘'], ['連續', s.n, `日，最長 ${s.best}`], ['已掌握', got, '句'], ['練過情境', Object.keys(st.scenes).length, `／${SCENES.length}`]].map(([a, b, c]) => h('div', {}, h('span', { class: 'soft small' }, a), h('p', {}, h('b', { class: 'num' }, b), ' ', c)))),
    h('p', {}, `最近七日練咗 ${wk} 分鐘`, prev ? `，比之前七日${wk === prev ? '一樣' : wk > prev ? `多 ${wk - prev} 分鐘` : `少 ${prev - wk} 分鐘`}。` : '。'),
    calendar(),
    ...[['聽力', '%', series(x => x.listen), '答啱幾多條聽力題。'], ['聽寫', '%', series(x => x.dict), '每句打啱幾多個字。'],
      ['對話中重點', '%', series(x => x.talk), '難度會跟你升，所以保持喺 70 至 85% 就啱。'],
      ['反應時間', '秒', series(x => x.lat && +(x.lat / 1000).toFixed(1)), '越短越好：對方講完，到你開口。'],
      ['一口氣講嘅速度', '字／分鐘', series(x => x.wpm), '平時傾偈大約 120–150。']].filter((x, i) => x[2].length || (i < 3 && modeOf() === 'type')).map(x => trend(...x)),
    trend('程度', '級', series(x => x.ab && +x.ab.toFixed(1), 90), '最高係 6 級，每日最多升 0.1 左右。'),
    log(ds),
    h('section', { class: 'card' }, h('b', {}, '能力階梯'), h('ol', { class: 'ladder' }, ...E.LEVELS.slice(1).map((L, i) => h('li', { class: i + 1 < lv ? 'past' : i + 1 === lv ? 'here' : '' }, h('span', { class: 'lv' }, `L${i + 1}`), h('div', {}, h('b', {}, L.name), i + 1 === lv ? h('span', { class: 'tag' }, '而家') : null, h('p', { class: 'soft small' }, L.can)))))),
    syncLine());
}

// ---------- 同步設定 ----------
const busy = async (b, f) => { b.disabled = true; try { await f(); } catch (e) { toast(e.message); } finally { b.disabled = false; } };
// 打密碼就同步。join：另一部機用緊；唔成功嘅原因留喺畫面
function passBox(join, done) {
  const inp = h('input', { type: 'text', id: 'pass', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', maxlength: 60, placeholder: '最少 8 個字' }), err = h('div', { role: 'alert' });
  const b = h('button', { class: 'btn main' }, '開始同步');
  const start = async e => {
    e.preventDefault(); b.disabled = true; b.textContent = '連緊…'; err.replaceChildren();
    try { done(await Sync.pair(inp.value, join)); } catch (x) { err.replaceChildren(h('p', { class: 'problem' }, x.message)); } finally { b.disabled = false; b.textContent = '開始同步'; }
  };
  return h('form', { class: 'stack', onsubmit: start }, h('div', {}, h('label', { for: 'pass' }, '同步密碼'), h('div', { class: 'row' }, h('div', { class: 'grow' }, inp), b)), err);
}
function syncCard() {
  const box = h('section', { class: 'card stack' });
  const draw = () => {
    if (!Sync.paired()) return box.replaceChildren(h('b', {}, '手機同電腦自動同步'), h('p', {}, '兩部機打同一個密碼就得，唔使開戶口。'), passBox(false, found => { toast(found ? '已接返另一部機嘅紀錄' : '已開同步'); draw(); }),
      h('p', { class: 'soft small' }, '紀錄會用呢個密碼加密，再放上公開嘅免費同步站。自己諗個人哋估唔到嘅，唔好用你其他戶口嘅密碼。唔記得就搵唔返，但每部機入面嗰份仍然喺度。'));
    const line = h('p', { 'aria-live': 'polite' }), other = h('p', { class: 'soft small' });
    const show = () => { line.textContent = syncText(); line.classList.toggle('no2', Sync.status.state === 'error'); other.textContent = Sync.status.others ? '已經同另一部機連住。' : '未見到另一部機。去嗰部機打同一個密碼就得；如果已經打咗，即係其中一邊打錯。'; };
    show(); const off = Sync.watch(() => (line.isConnected ? show() : off()));
    box.replaceChildren(h('b', {}, '手機同電腦自動同步'), line, other, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: e => busy(e.currentTarget, () => Sync.syncNow()) }, '即刻同步'),
      h('button', { class: 'btn', onclick: () => { if (confirm('呢部機停止同步？紀錄會留低喺呢部機。')) { Sync.unpair(); draw(); } } }, '停止同步／換密碼')));
  };
  draw(); return box;
}

// ---------- 設定 ----------
const JOBS = [['BIM modeller', 'BIM 模型師'], ['designer', '設計師'], ['engineer', '工程師'], ['site supervisor', '地盤管工'], ['office worker', '文職'], ['salesperson', '銷售'], ['student', '學生']];
function profileForm(p, onSave, label) {
  const f = { name: p.name || '', job: p.job || JOBS[0][0], themes: [...(p.themes || [])], pains: [...(p.pains || [])], goal: p.goal ?? null, mode: p.mode || 'type' };
  const name = h('input', { id: 'pn', value: f.name, placeholder: '例如 Kit', maxlength: 20, lang: 'en' }), jobs = JOBS.some(j => j[0] === f.job) ? JOBS : [[f.job, f.job], ...JOBS];
  return h('div', { class: 'stack' },
    h('div', {}, h('label', { for: 'pn' }, '英文名'), name),
    h('div', {}, h('p', { class: 'lab' }, '職業'), chips(jobs, f.job, v => { f.job = v; })),
    h('div', {}, h('p', { class: 'lab' }, '點樣練'), chips(MODES, f.mode, v => { f.mode = v; })),
    h('div', {}, h('p', { class: 'lab' }, '最想應付到嘅場面'), chips(Object.entries(THEMES), f.themes, v => { f.themes = v; }, true)),
    h('div', {}, h('p', { class: 'lab' }, '而家最煩係乜（會改變每日時間分配）'), chips(Object.entries(PAINS), f.pains, v => { f.pains = v; }, true)),
    h('div', {}, h('p', { class: 'lab' }, '最想做到'), chips(GOALS.map((g, i) => [i, g]), f.goal, v => { f.goal = v; })),
    h('button', { class: 'btn main', onclick: () => {
      if (/[^\x20-\x7e]/.test(name.value)) return toast('英文名請用英文字母');
      const themes = f.themes.slice(); if (f.goal != null && !themes.includes(GOAL_THEME[f.goal])) themes.push(GOAL_THEME[f.goal]);
      onSave({ name: name.value.trim() || 'Kit', job: f.job, themes, pains: f.pains, goal: f.goal, mode: f.mode, at: Date.now() });
    } }, label));
}
function settings() {
  const vs = S.listVoices();
  const sel = h('select', { id: 'vo', onchange: e => { st.prefs.voice = e.target.value; save(false); S.speak('Hi, nice to meet you. How was your weekend?', { voice: S.pickVoice('f', st.prefs.voice) }); } }, h('option', { value: '' }, '自動揀最自然嗰把'), ...vs.map(v => h('option', { value: v.name, selected: v.name === st.prefs.voice }, v.name)));
  const spd = h('input', { type: 'range', id: 'sp', min: -0.2, max: 0.2, step: 0.05, value: st.prefs.speed, onchange: e => { st.prefs.speed = +e.target.value; save(false); } });
  const file = h('input', { type: 'file', accept: '.json,application/json', id: 'imp', class: 'sr', onchange: async e => { try { importText(await e.target.files[0].text()); toast('已合併兩邊紀錄'); go('progress'); } catch (x) { toast(x instanceof SyntaxError ? '個檔讀唔到，唔係紀錄檔' : x.message); } } });
  const out = async () => {
    const f = new File([exportText()], `english-daily-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* 用戶取消 */ } return; }
    const a = h('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); toast('紀錄檔已下載');
  };
  return h('div', { class: 'stack' }, h('h1', {}, '設定'), syncCard(),
    h('section', { class: 'card' }, h('b', {}, '我嘅資料'), profileForm(st.profile, p => { st.profile = p; save(); toast('已儲存，下一課就用'); }, '儲存')),
    h('section', { class: 'card stack' }, h('b', {}, '聲音'),
      !S.goodVoices() ? h('p', { class: 'note' }, '呢個瀏覽器把聲比較機械。用 Microsoft Edge 開，會有自然好多嘅真人聲，一樣免費。') : null,
      h('div', {}, h('label', { for: 'vo' }, '英文聲'), sel), h('div', {}, h('label', { for: 'sp' }, '語速（慢 ← → 快），系統本身會跟程度調'), spd),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.prefs.autoPlay, onchange: e => { st.prefs.autoPlay = e.target.checked; save(false); } }), '一入題就自動播語音'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.prefs.autoMic, onchange: e => { st.prefs.autoMic = e.target.checked; save(false); } }), '對方講完自動開咪')),
    h('section', { class: 'card stack' }, h('b', {}, '備份'), h('p', { class: 'soft small' }, '想自己留一份就匯出。匯入會同而家嘅紀錄合併，唔會冚咗。'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: out }, '匯出紀錄'), h('label', { class: 'btn', for: 'imp' }, '匯入紀錄'), file)),
    h('section', { class: 'card stack' }, h('b', {}, '重新開始'), h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => placement(a => { setAbility(a); save(); go('today'); }) }, '再測一次程度'),
      h('button', { class: 'btn danger', onclick: () => { if (confirm(Sync.paired() ? '清走呢部機嘅紀錄同配對？雲端嗰份會留低，打返同一個密碼就攞得返。' : '刪除呢部機全部紀錄？冇匯出就搵唔返。')) { Sync.unpair(); reset(); location.reload(); } } }, '刪除呢部機嘅紀錄'))));
}

// ---------- 第一次使用 ----------
function onboarding() {
  mount(h('main', { class: 'page narrow stack' }, h('p', { class: 'brand' }, '每日英語'), h('h1', {}, '每日 20 分鐘，聽得明，答得出'),
    h('p', { class: 'soft' }, '答幾條，之後做大約五分鐘嘅小測試，就知由邊度開始。'),
    h('details', { id: 'join', class: 'card' }, h('summary', {}, '另一部機已經用緊？打密碼就接返'), passBox(true, () => (st.profile ? go('today') : toast('已開同步，但未有資料，照填就得')))),
    profileForm({}, p => { st.profile = p; save(); placement(a => { setAbility(a, { topLevel: E.levelOf(a) }); save(); placed(a); }); }, '下一步：測程度')));
}
function placed(a) {
  const lv = E.levelOf(a);
  mount(h('main', { class: 'page narrow stack center' }, h('p', { class: 'kicker' }, '你嘅起點'), h('p', { class: 'huge' }, `L${lv}`), h('h1', {}, E.LEVELS[lv].name), h('p', {}, `呢級會練到：${E.LEVELS[lv].can}。`), h('p', { class: 'soft' }, '唔準都唔緊要，之後每日會自動微調。'), h('button', { class: 'btn main big', onclick: () => go('today') }, '睇今日嘅課')));
}
function placement(done) {
  const log = [];
  const next = () => {
    const n = E.placementNext(log);
    if (n.done) return done(n.ability);
    const x = PLACEMENT[n.lv], v = S.pickVoice('f', st.prefs.voice);
    const rec = ok => { S.stopSpeaking(); log.push({ lv: n.lv, ok }); next(); };
    const head = [h('div', { class: 'row between' }, h('p', { class: 'kicker' }, `程度測試 · 第 ${log.length + 1} 題`), h('button', { class: 'link', onclick: () => { S.stopSpeaking(); done(log.length ? Math.max(1, n.lv - 0.5) : 2); } }, '跳過'))];
    if (n.kind === 'listen') {
      let heard = false;
      const say = () => { heard = true; S.speak(x.en, { voice: v, rate: 0.95 }); };
      const opts = x.o.map((o, i) => [o, i]).sort((a, b) => ((a[1] * 7 + n.lv * 3) % 5) - ((b[1] * 7 + n.lv * 3) % 5));
      mount(h('main', { class: 'page narrow stack' }, ...head, h('h2', {}, '佢講咩？'), h('button', { class: 'btn big', onclick: say }, icon('sound'), ' 播放'),
        h('div', { class: 'opts' }, ...opts.map(([o, i]) => h('button', { class: 'opt', onclick: () => (heard ? rec(i === 0) : toast('先撳播放聽一次')) }, o)), h('button', { class: 'opt quiet', onclick: () => rec(false) }, '聽唔明'))));
      return;
    }
    const box = h('div', {});
    mount(h('main', { class: 'page narrow stack' }, ...head, h('h2', {}, modeOf() === 'type' ? '用英文打出嚟' : '用英文講出嚟'), h('p', { class: 'cue' }, x.zh), h('p', { class: 'soft small' }, '文法唔啱唔緊要，有重點就得。'), box, h('button', { class: 'link', onclick: () => rec(false) }, '唔識')));
    answer(box, { auto: false, maxWaitMs: 15000, silenceMs: 2500, skip: null }).then(r => rec(!E.missingPoints(`${r.alts.join(' ')} ${r.mode === 'type' ? E.fixTypos(r.text, WORDS, `${x.m} ${x.kw.join(' ')}`).text : ''}`, x.kw.map(kw => ({ kw })), st.profile).length));
  };
  next();
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
Sync.whenPulled(refresh); watchTabs(refresh); Sync.startSync();
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
go('today');
