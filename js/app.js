import * as E from './engine.js';
import * as S from './speech.js';
import { SCENES, PLACEMENT, THEMES, PAINS, GOALS } from './content.js';
import { st, save, reset, exportText, importText } from './store.js';
import { Run, drill } from './session.js';
import { h, mount, toast, icon, chips } from './ui.js';

const today = () => E.dayNo();
const GOAL_THEME = ['work', 'travel', 'work', 'social'];

// ---------- 外框 ----------
const TABS = [['today', '今日', 'sun'], ['bank', '語塊庫', 'book'], ['weak', '弱點', 'target'], ['progress', '進度', 'chart'], ['settings', '設定', 'gear']];
let tab = 'today';
function shell(content) {
  mount(h('div', { class: 'shell' },
    h('nav', { class: 'nav', 'aria-label': '主選單' }, h('span', { class: 'brand' }, '每日英語'),
      ...TABS.map(([id, name, ic]) => h('button', { class: 'tab', 'aria-current': tab === id ? 'page' : null, onclick: () => go(id) }, icon(ic), h('span', {}, name)))),
    h('main', { class: 'page' }, content)));
}
export function go(id) {
  S.stopSpeaking(); tab = id;
  if (!st.profile) return onboarding();
  shell({ today: home, bank, weak, progress, settings }[id]());
  window.scrollTo(0, 0);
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
      ses ? h('button', { class: 'btn onhero', onclick: () => { st.session = null; save(); go('today'); } }, '由頭嚟過')
        : h('button', { class: 'btn onhero', onclick: () => start(true) }, '今日好趕，做 5 分鐘')),
    weekDots(),
    s.freeze ? h('p', { class: 'soft small' }, `有 ${s.freeze} 張補假：漏一日都唔會斷連續。`) : null,
    h('section', { class: 'card' }, h('div', { class: 'row between' }, h('b', {}, `L${lv} ${E.LEVELS[lv].name}`), h('span', { class: 'soft' }, lv < 6 ? `去 L${lv + 1} ${Math.floor((st.ability - lv) * 100)}%` : '最高級')),
      h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((st.ability - lv) * 100)}%` })), h('p', { class: 'soft small' }, `呢級做到：${E.LEVELS[lv].can}`)));
}

// ---------- 語塊庫 ----------
let bankFilter = 'all';
function bank() {
  const t = today(), all = Object.values(st.cards);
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
      c.mine ? h('button', { class: 'ico', 'aria-label': '刪除', onclick: () => { if (confirm(`刪除「${c.en}」？`)) { delete st.cards[c.id]; save(); go('bank'); } } }, icon('x')) : null)))
      : h('p', { class: 'empty' }, all.length ? '呢類暫時未有。' : '做完第一課，學過嘅句子會自動入嚟。'));
}
export function addMine(en, zh) { const id = 'u:' + E.normalize(en).slice(0, 60); st.cards[id] ||= { ...E.newCard(id, { en, zh }, today()), mine: true }; save(); }

// ---------- 弱點 ----------
function weak() {
  const all = Object.values(st.weak).sort((a, b) => b.n - a.n);
  const sound = all.filter(w => w.kind !== 'point'), points = all.filter(w => w.kind === 'point');
  const byKind = Object.keys(E.MISS_KIND).map(k => [k, sound.filter(w => w.kind === k)]).filter(x => x[1].length).sort((a, b) => b[1].reduce((n, w) => n + w.n, 0) - a[1].reduce((n, w) => n + w.n, 0));
  return h('div', { class: 'stack' }, h('h1', {}, '弱點'),
    h('p', { class: 'soft' }, '跟讀同對話自動記低。之後講得返啱，就會自動消失。'),
    !all.length ? h('p', { class: 'empty' }, '未有紀錄。做一課之後，呢度會話你知邊啲音同邊啲重點成日甩。') : null,
    ...byKind.map(([k, ws]) => h('section', { class: 'card' }, h('b', {}, E.MISS_KIND[k].name), h('p', { class: 'soft small' }, E.MISS_KIND[k].tip),
      h('div', { class: 'words' }, ...ws.slice(0, 12).map(w => h('span', { class: 'word' }, w.w, w.heard ? h('small', {}, `聽到 ${w.heard}`) : null, h('small', {}, `${w.n} 次`)))),
      h('button', { class: 'btn', onclick: () => drill([...new Set(ws.map(w => w.ex))].slice(0, 5), () => go('weak')) }, '即刻練'))),
    points.length ? h('section', { class: 'card' }, h('b', {}, '對話入面講漏咗嘅重點'), h('ul', { class: 'list flat' }, ...points.slice(0, 15).map(w => h('li', {}, h('div', { class: 'grow' }, h('p', {}, w.w), h('p', { class: 'en soft' }, w.ex)))))) : null);
}

// ---------- 進度 ----------
function trend(title, unit, pts, better) {
  if (pts.length < 2) return h('section', { class: 'card' }, h('b', {}, title), h('p', { class: 'soft small' }, '做夠兩日就會見到走勢。'));
  const W = 300, H = 80, v = pts.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1;
  const xy = pts.map((p, i) => [8 + i * (W - 16) / (pts.length - 1), H - 10 - (p[1] - lo) / span * (H - 24)]);
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}由 ${v[0]} 變 ${v.at(-1)} ${unit}"><polyline points="${xy.map(p => p.map(n => n.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${xy.at(-1)[0]}" cy="${xy.at(-1)[1]}" r="4.5" fill="var(--teal)"/></svg>`;
  return h('section', { class: 'card' }, h('div', { class: 'row between' }, h('b', {}, title), h('span', {}, h('b', { class: 'num' }, v.at(-1)), ` ${unit}`)), h('div', { html: svg }), h('p', { class: 'soft small' }, `第一次 ${v[0]}，最近 ${v.at(-1)}。${better}`));
}
function progress() {
  const t = today(), ds = Object.entries(st.days).map(([d, x]) => [+d, x]).sort((a, b) => a[0] - b[0]), lv = E.levelOf(st.ability), s = E.streak(st.days, t);
  const mins = ds.reduce((n, [, x]) => n + x.min, 0);
  return h('div', { class: 'stack' }, h('h1', {}, '進度'),
    h('div', { class: 'stats' }, ...[['累積', Math.round(mins), '分鐘'], ['最長連續', s.best, '日'], ['練過情境', Object.keys(st.scenes).length, `／${SCENES.length}`]].map(([a, b, c]) => h('div', {}, h('span', { class: 'soft small' }, a), h('p', {}, h('b', { class: 'num' }, b), ' ', c)))),
    trend('反應時間', '秒', ds.filter(x => x[1].lat).map(([d, x]) => [d, +(x.lat / 1000).toFixed(1)]).slice(-30), '越短越好：對方講完，到你開口。'),
    trend('一口氣講嘅速度', '字／分鐘', ds.filter(x => x[1].wpm).map(([d, x]) => [d, x.wpm]).slice(-30), '平時傾偈大約 120–150。'),
    h('section', { class: 'card' }, h('b', {}, '能力階梯'), h('ol', { class: 'ladder' }, ...E.LEVELS.slice(1).map((L, i) => h('li', { class: i + 1 < lv ? 'past' : i + 1 === lv ? 'here' : '' }, h('span', { class: 'lv' }, `L${i + 1}`), h('div', {}, h('b', {}, L.name), i + 1 === lv ? h('span', { class: 'tag' }, '而家') : null, h('p', { class: 'soft small' }, L.can)))))));
}

// ---------- 設定 ----------
function profileForm(p, onSave, label) {
  const f = { name: p.name || '', job: p.job || '', themes: [...(p.themes || [])], pains: [...(p.pains || [])], goal: p.goal ?? null };
  const name = h('input', { id: 'pn', value: f.name, placeholder: '例如 Kit', maxlength: 20, lang: 'en' }), job = h('input', { id: 'pj', value: f.job, placeholder: '例如 BIM modeller', maxlength: 40, lang: 'en' });
  return h('div', { class: 'stack' },
    h('div', { class: 'two' }, h('div', {}, h('label', { for: 'pn' }, '英文名'), name), h('div', {}, h('label', { for: 'pj' }, '職位（英文）'), job)),
    h('div', {}, h('p', { class: 'lab' }, '最想講得掂嘅場面'), chips(Object.entries(THEMES), f.themes, v => { f.themes = v; }, true)),
    h('div', {}, h('p', { class: 'lab' }, '而家最煩係乜（會改變每日時間分配）'), chips(Object.entries(PAINS), f.pains, v => { f.pains = v; }, true)),
    h('div', {}, h('p', { class: 'lab' }, '最想做到'), chips(GOALS.map((g, i) => [i, g]), f.goal, v => { f.goal = v; })),
    h('button', { class: 'btn main', onclick: () => {
      if (/[^\x20-\x7e]/.test(name.value + job.value)) return toast('英文名同職位請用英文');
      const themes = f.themes.slice(); if (f.goal != null && !themes.includes(GOAL_THEME[f.goal])) themes.push(GOAL_THEME[f.goal]);
      onSave({ name: name.value.trim() || 'Kit', job: job.value.trim() || 'designer', themes, pains: f.pains, goal: f.goal, at: Date.now() });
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
  return h('div', { class: 'stack' }, h('h1', {}, '設定'),
    h('section', { class: 'card' }, h('b', {}, '我嘅資料'), profileForm(st.profile, p => { st.profile = p; save(); toast('已儲存，下一課就用'); }, '儲存')),
    h('section', { class: 'card stack' }, h('b', {}, '聲音'),
      !S.goodVoices() ? h('p', { class: 'note' }, '呢個瀏覽器把聲比較機械。用 Microsoft Edge 開，會有自然好多嘅真人聲，一樣免費。') : null,
      h('div', {}, h('label', { for: 'vo' }, '英文聲'), sel), h('div', {}, h('label', { for: 'sp' }, '語速（慢 ← → 快），系統本身會跟程度調'), spd),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.prefs.autoMic, onchange: e => { st.prefs.autoMic = e.target.checked; save(false); } }), '對方講完自動開咪')),
    h('section', { class: 'card stack' }, h('b', {}, '電腦同手機搬紀錄'), h('p', { class: 'soft small' }, '紀錄只存喺呢部機。匯出個檔，喺第二部機匯入，兩邊會合併，唔會互相冚咗。'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: out }, '匯出紀錄'), h('label', { class: 'btn', for: 'imp' }, '匯入紀錄'), file)),
    h('section', { class: 'card stack' }, h('b', {}, '重新開始'), h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => placement(a => { st.ability = a; save(); go('today'); }) }, '再測一次程度'),
      h('button', { class: 'btn danger', onclick: () => { if (confirm('刪除呢部機全部紀錄？冇匯出就搵唔返。')) { reset(); location.reload(); } } }, '刪除全部紀錄'))));
}

// ---------- 第一次使用 ----------
function onboarding() {
  mount(h('main', { class: 'page narrow stack' }, h('p', { class: 'brand' }, '每日英語'), h('h1', {}, '每日 20 分鐘，練到開口就講到'),
    h('p', { class: 'soft' }, '答幾條，之後做大約五分鐘嘅小測試，就知由邊度開始。'),
    profileForm({}, p => { st.profile = p; save(); placement(a => { st.ability = a; st.topLevel = E.levelOf(a); save(); placed(a); }); }, '下一步：測程度')));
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
    mount(h('main', { class: 'page narrow stack' }, ...head, h('h2', {}, '用英文講出嚟'), h('p', { class: 'cue' }, x.zh), h('p', { class: 'soft small' }, '文法唔啱唔緊要，講到重點就得。'), box, h('button', { class: 'link', onclick: () => rec(false) }, '唔識講')));
    import('./session.js').then(m => m.answer(box, { auto: false, maxWaitMs: 15000, silenceMs: 2500 })).then(r => rec(!E.missingPoints(r.alts.join(' '), x.kw.map(kw => ({ kw })), st.profile).length));
  };
  next();
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
go('today');
