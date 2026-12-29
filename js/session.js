// 每日 20 分鐘流程：回憶 → 聽 → 跟讀 → 對話 → 收結
import * as E from './engine.js';
import * as S from './speech.js';
import { SCENES, FREE, WORDS } from './content.js';
import { st, save, putCard, putWeak, dropWeak, setAbility, setSession, DEVICE } from './store.js';
import { requestSync } from './sync.js';
import { h, mount, toast, icon } from './ui.js';

const STOP = Symbol('離開'), SWAP = Symbol('轉模式');
let blocked = null; // 今課收音用唔到嘅原因：唔再逐題問
const today = () => E.dayNo();
const NAMES = { recall: '回憶', listen: '聽', shadow: '跟讀', dict: '聽寫', talk: '對話', wrap: '收結' };
export const modeOf = () => st.profile?.mode || 'type';
// 記住最近揀嘅模式；揀得「有語音」就由咪開始
export function chooseMode(v) { st.profile = { ...st.profile, mode: v, at: Date.now() }; if (v === 'speak') st.prefs.input = 'voice'; }
const WOMEN = new Set(['Emma', 'Sophie', 'Nina', 'Amy', 'Karen', 'Mrs Grant', 'Ms Rowe', 'Ms Lang']);
const fill = t => E.fill(t, st.profile || {});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const starter = m => fill(m).split(/\s+/).slice(0, 3).join(' ') + ' …';

// 中文意思：由課程入面搵返
const zhOf = t => { for (const s of SCENES) { const d = s.d.find(x => fill(x.en) === t); if (d) return d.zh; const c = s.c.find(x => fill(x.ex) === t); if (c) return c.exZh; const r = [...s.r, s.t].find(x => fill(x.m) === t); if (r) return `${s.title}：${r.cue}`; } return ''; };
const hearBtns = (play, ta) => S.isMuted() ? [] : [['播放', false], ['慢啲', true]].map(([n, slow]) => h('button', { type: 'button', class: 'btn', onclick: () => { play(slow); ta?.focus({ preventScroll: true }); } }, icon('sound'), ' ' + n));
// 收藏一句入語塊庫，聽日開始溫
const kept = t => { const c = st.cards['u:' + E.normalize(t).slice(0, 60)]; return !!c && !c.del; };
function starBtn(t, zh) {
  const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(kept(t)), onclick: () => {
    if (!kept(t)) { putCard({ ...E.newCard('u:' + E.normalize(t).slice(0, 60), { en: t, zh: zh || zhOf(t) || '收藏咗嘅句子' }, today() + 1), mine: true }); save(); toast('已收藏，聽日會溫到'); }
    b.textContent = '★ 已收藏'; b.setAttribute('aria-pressed', 'true');
  } }, kept(t) ? '★ 已收藏' : '☆ 收藏呢句');
  return b;
}
// 撳個字：聽讀音、查中文
function lookup(word) {
  const w = word.replace(/[^A-Za-z'’-]/g, ''); if (!w) return;
  document.querySelector('.look')?.remove();
  const box = h('div', { class: 'look', role: 'dialog', 'aria-label': `查「${w}」` }, h('b', { class: 'en' }, w), S.isMuted() ? null : h('button', { class: 'btn', onclick: () => S.speak(w, { rate: 0.8, voice: S.pickVoice('f', st.prefs.voice) }) }, icon('sound'), ' 讀'),
    h('a', { class: 'btn', target: '_blank', rel: 'noopener noreferrer', href: 'https://dictionary.cambridge.org/dictionary/english-chinese-traditional/' + encodeURIComponent(w.toLowerCase().replace(/’/g, "'")) }, '查中文'), h('button', { class: 'ico', 'aria-label': '閂', onclick: () => box.remove() }, icon('x')));
  document.querySelector('.run')?.append(box);
}
const tap = t => String(t).split(/\s+/).flatMap(w => [h('button', { type: 'button', class: 'w', onclick: () => lookup(w) }, w), ' ']);

// 唔靠認字：講一次（出聲或者默念），對答案，自己評
function selfCheck(box, text, { hush, finish, toType }) {
  let rec = null, url = null;
  const show = async () => {
    if (rec) { url = await rec.stop(); rec = null; }
    const quiet = S.isMuted();
    box.replaceChildren(h('p', { class: 'en self' }, text),
      quiet ? '' : h('div', { class: 'row' }, url ? h('button', { class: 'btn', onclick: () => new Audio(url).play() }, '聽自己') : null, h('button', { class: 'btn', onclick: () => S.speak(text, { voice: S.pickVoice('f', st.prefs.voice) }) }, icon('sound'), ' 聽示範')),
      h('p', { class: 'soft small' }, '同答案比，啱唔啱？'),
      h('div', { class: 'row' }, ...(hush ? [['記得晒', 1], ['差少少', 0.7], ['唔記得', 0.3]] : [['似足', 1], ['差少少', 0.7], ['讀唔到', 0.3]]).map(([n, v]) => h('button', { class: 'btn', onclick: () => finish(v) }, n))));
  };
  const b = !hush && blocked !== 'denied' && blocked !== 'nomic' && navigator.mediaDevices && window.MediaRecorder ? h('button', { class: 'btn', onclick: async () => {
    if (rec) return show();
    b.disabled = true;
    try { const r = await S.record(); if (!b.isConnected) return void r.stop(); rec = r; b.textContent = '錄緊，講完撳睇答案'; } catch { b.remove(); toast('開唔到咪，淨係講出聲就得'); }
  } }, '錄低自己把聲') : null;
  box.replaceChildren(h('p', { class: 'soft small' }, hush ? '用英文喺心入面講一次，唔使出聲。' : '用英文講出聲，講完對答案。'),
    h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: show }, hush ? '諗好，睇答案' : '講完，睇答案'), b, h('button', { class: 'link', onclick: () => { rec?.stop(); rec = null; toType(); } }, '打字')));
  box.querySelector('.main').focus({ preventScroll: true });
  return () => { rec?.stop(); rec = null; };
}

// ---------- 回答元件：開口、鍵盤咪、打字都得 ----------
export function answer(box, { auto = st.prefs.autoMic, maxWaitMs = 12000, silenceMs = 1600, maxMs = 30000, self = null, type = modeOf() === 'type', skip = '唔識', replay = null, onHint = null, go = false, draft = '', onCancel = null } = {}) {
  return new Promise(done => {
    let cur = null, over = false, drop = null;
    onCancel?.(() => { over = true; cur?.stop(); drop?.(); box.replaceChildren(); });
    const finish = r => { if (over) return; over = true; cur?.stop(); box.replaceChildren(); done({ alts: [], text: '', latency: null, dur: 0, mode: 'voice', ...r }); };
    const typed = why => {
      const ta = h('textarea', { rows: 2, id: 'ans', lang: 'en', placeholder: type ? '喺度打英文' : '喺度打英文，或者撳鍵盤上面個咪講' });
      ta.value = draft;
      const keep = f => () => { f(); ta.focus({ preventScroll: true }); }; // 撳提示、播放都唔會郁你打咗嘅字
      const ok = () => { const v = ta.value.trim(); if (!v) return toast('未有內容'); finish({ alts: [v], text: v, mode: 'type' }); };
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ok(); } });
      box.replaceChildren(why ? h('p', { class: 'note' }, why) : '', h('label', { for: 'ans', class: 'sr' }, '你嘅英文答案'), ta,
        h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: ok }, '答'), replay ? hearBtns(replay, ta) : null, type && onHint ? h('button', { class: 'btn', onclick: keep(onHint) }, '提示') : null, type && skip ? h('button', { class: 'link', onclick: () => finish({ silent: true, mode: 'type' }) }, skip) : null, !type && S.canListen() ? h('button', { class: 'link', onclick: () => { st.prefs.input = 'voice'; blocked = null; save(false); voice(true); } }, '用返咪講') : null,
          self ? h('button', { class: 'link', onclick: () => { draft = ta.value; selfRate(); } }, type ? '默念' : '唔打字，自己評') : null));
      ta.focus({ preventScroll: true }); if (go) replay?.(false);
    };
    const selfRate = () => { drop = selfCheck(box, self, { hush: type, toType: () => typed(), finish: v => finish({ mode: 'self', score: v }) }); };
    // 收唔到音：第一次講清楚原因，之後直接用替代方法。有答案可以對就照樣開口、自己評，否則打字
    const instead = why => {
      if (why) blocked = why;
      const note = why && { unsupported: '呢個瀏覽器認唔到你講嘢。照樣可以講出聲，再對答案自己評，或者打字。電腦用 Edge 或者 Chrome 就認到。', denied: '未有咪嘅權限。今課照樣可以講出聲，再對答案自己評，或者打字。想用返咪，撳網址列個圖示允許。', nomic: '搵唔到咪。照樣可以講出聲，再對答案自己評，或者打字。', network: '收音認字要上網，而家連唔到。可以講出聲自己評，或者打字。' }[why];
      if (!self) return typed(note);
      selfRate(); if (note) box.prepend(h('p', { class: 'note', role: 'status' }, note));
    };
    const voice = async click => {
      if (blocked) return instead();
      if (!S.canListen()) return instead('unsupported');
      const live = h('p', { class: 'live en', 'aria-live': 'off' }), mic = h('button', { class: 'mic', 'aria-label': '開咪' }, icon('mic')), txt = h('p', { class: 'soft small' }, '撳一下開口講');
      const alt = h('div', { class: 'row mid' }, h('button', { class: 'link', onclick: () => { cur?.stop(); cur = null; st.prefs.input = 'type'; save(false); typed(); } }, '打字'), self ? h('button', { class: 'link', onclick: () => { cur?.stop(); cur = null; selfRate(); } }, '自己評') : null);
      box.replaceChildren(live, mic, txt, alt);
      const go = async () => {
        if (cur) { cur.stop(); return; }
        S.stopSpeaking();
        mic.className = 'mic on'; mic.style.setProperty('--wait', maxWaitMs + 'ms'); mic.setAttribute('aria-label', '講完，停'); txt.textContent = '講啦，講完會自動停';
        const me = cur = S.listen({ maxWaitMs, silenceMs, maxMs, onText: t => { live.textContent = t; }, onSpeech: () => mic.classList.add('hear') });
        const r = await me.promise;
        if (over || cur !== me) return; cur = null;
        if (r.text) return finish({ ...r, mode: 'voice' });
        if (r.error === 'denied') return instead('denied');
        if (r.error === 'nomic') return instead('nomic');
        if (r.error === 'network') return instead('network');
        if (r.error === 'no-speech' && click !== 'again') return finish({ silent: true });
        mic.className = 'mic'; txt.textContent = '收唔到音，撳一下再講';
      };
      mic.onclick = go;
      if (auto || click === true) go();
    };
    if (type || st.prefs.input === 'type') typed(); else voice();
  });
}

export function diffLine(r) {
  return h('p', { class: 'en diff' }, ...r.show.flatMap(w => [h('span', { class: w.ok ? 'ok' : 'no' }, tap(w.t).slice(0, -1), !w.ok && w.heard ? h('small', {}, w.heard) : null), ' ']));
}
const tipOf = (w, typed) => { const k = E.MISS_KIND[E.missKind(w.w, w.heard)]; return typed ? k.hear || E.MISS_KIND.word.hear : k.tip; };
function noteMiss(r, sentence, typed) {
  const spelt = new Set(r.fixed);
  for (const w of spelt) { const k = `s:spell:${w}`; putWeak(k, { kind: 'spell', w, heard: null, n: Math.min(9, (st.weak[k]?.n || 0) + 1), ex: sentence, last: today() }); }
  for (const w of r.words) {
    if (w.ok && spelt.has(w.w)) continue;
    const hit = Object.keys(st.weak).find(k => k.startsWith('s:') && k.endsWith(':' + w.w) && st.weak[k].n > 0);
    if (w.ok) { if (hit) { const x = st.weak[hit]; if (x.n > 1) putWeak(hit, { ...x, n: x.n - 1 }); else dropWeak(hit); } continue; }
    if (/^\d+$/.test(w.w)) continue;
    let kind = E.missKind(w.w, w.heard); if (typed && ['th', 'lnr', 'vw'].includes(kind)) kind = 'word';
    const k = `s:${kind}:${w.w}`, o = st.weak[k];
    putWeak(k, { kind, w: w.w, heard: w.heard, n: Math.min(9, (o?.n || 0) + 1), ex: sentence, last: today() });
  }
}

// ---------- 一課 ----------
export class Run {
  constructor({ pick, quick = false, resume = null, exit }) {
    this.mode = resume ? resume.mode || 'speak' : modeOf(); this.typing = this.mode === 'type';
    this.mute = !!st.prefs.mute; this.draft = ''; this.told = new Set(); this.did = new Set(); this.loose = false; this.arm();
    blocked = null; st.prefs.input = 'voice';
    this.scene = pick.scene; this.round = pick.round; this.isNew = pick.isNew; this.exit = exit;
    this.quick = resume ? resume.quick : quick;
    this.budget = E.plan(st.profile.pains, this.quick, this.mode);
    if (resume?.plan) this.budget = Object.fromEntries(resume.plan);
    this.stages = resume?.plan ? resume.plan.map(x => x[0]) : E.STAGES.filter(s => this.budget[s] > 0);
    this.total = this.stages.reduce((n, s) => n + this.budget[s] * 60, 0);
    this.elapsed = resume?.elapsed || 0; this.counted = resume?.counted || 0; this.idx = resume?.idx || 0;
    this.m = { recall: [], listen: [], shadow: [], dict: [], talk: [], latency: [], wpm: [], best: [], bad: [], spoke: 0, ...resume?.m };
    this.tune = E.tuning(st.ability, st.perf);
    this.alive = true; this.paused = false;
    this.cast(this.scene);
    this.rate = Math.max(0.6, this.tune.rate + (+st.prefs.speed || 0));
    if (this.mode !== modeOf()) this.reorder(modeOf()); // 返嚟繼續之前轉咗模式
  }
  // ---- 中途切換 ----
  // loose = 未答緊嗰題，可以即刻用新模式重出；答咗就等下一題，唔會冇咗成績
  arm() { let no; const p = new Promise((_, r) => { no = r; }); p.catch(() => {}); this.flip = { p, no }; }
  swap(kind) {
    S.stopSpeaking(); this.bars();
    if (this.loose !== true && this.loose !== kind) return;
    this.draft = this.foot.querySelector('#ans')?.value || ''; this.loose = false; this.cancel?.();
    const f = this.flip; this.arm(); f.no(SWAP);
  }
  async item(fn, kind = true) { for (;;) { this.loose = kind; try { return await fn(); } catch (e) { if (e !== SWAP) throw e; } finally { this.loose = false; } } }
  reorder(mode) {
    this.mode = mode; this.typing = mode === 'type';
    const next = this.only ? { [this.typing ? 'dict' : 'shadow']: 4 } : E.plan(st.profile.pains, this.quick, mode);
    const spent = (this.elapsed - this.end() + this.budget[this.stages[this.idx]] * 60) / 60;
    Object.assign(this, E.replan(this.stages, this.budget, this.idx, spent, next));
  }
  setMode(mode) {
    if (mode === this.mode) return;
    chooseMode(mode); this.reorder(mode); this.snap(); save(); this.swap('mode');
    toast(this.typing ? '轉咗做無語音：打字或者默念' : '轉咗做有語音：可以開口講');
  }
  setMute(v) { this.mute = st.prefs.mute = v; save(false); S.setMuted(v); this.swap('mute'); toast(v ? '唔播聲，改為睇字' : '會播聲'); }
  cast(s) { [this.vA, this.vB] = S.pickPair(WOMEN.has(s.who), st.prefs.voice); }
  async w(p) { const r = await (this.loose ? Promise.race([p, this.flip.p]) : p); while (this.paused && this.alive) await sleep(150); if (!this.alive) throw STOP; return r; }
  end(stage = this.stages[this.idx]) { let n = 0; for (const s of this.stages) { n += this.budget[s] * 60; if (s === stage) break; } return n; }
  left() { return this.end() - this.elapsed; }
  say(t, o = {}) { return this.w(S.speak(fill(t), { rate: this.rate, voice: this.vA, ...o })); }
  bottom() { requestAnimationFrame(() => { if (this.body.scrollHeight > this.body.clientHeight + 4 && this.body.querySelector('.chat,.result')) this.body.scrollTop = 1e5; }); }
  async ans(o) {
    const draft = this.draft; this.draft = '';
    this.bottom();
    const a = await this.w(answer(this.foot, { maxWaitMs: this.tune.answerMs, type: this.typing, draft, onCancel: f => { this.cancel = f; }, ...o }));
    this.cancel = null; if (!this.typing && (a.mode === 'self' || (a.mode === 'voice' && a.text))) this.m.spoke++;
    return a;
  }
  get auto() { return !!st.prefs.autoPlay && !this.mute; } // 預設唔自動播，用戶撳先有聲
  btn(name, o = {}) { return this.w(new Promise(r => { const b = h('button', { class: `btn main ${o.cls || ''}`, onclick: () => { this.foot.replaceChildren(); r(true); }, onkeydown: e => { if (e.repeat) e.preventDefault(); } }, name); this.foot.replaceChildren(h('div', { class: 'acts' }, ...(o.extra || []), b)); b.focus({ preventScroll: true }); this.bottom(); })); }
  put(...kids) { this.replay = null; document.querySelector('.look')?.remove(); this.body.replaceChildren(...kids.flat().filter(Boolean)); this.body.scrollTop = 0; }
  snap() { setSession({ date: today(), scene: this.scene.id, round: this.round, isNew: this.isNew, quick: this.quick, mode: this.mode, idx: this.idx, elapsed: this.elapsed, counted: this.counted, total: this.total, plan: this.stages.map(s => [s, this.budget[s]]), m: this.m }); save(); }

  frame() {
    this.clock = h('span', { class: 'clock', role: 'timer' });
    this.dim = h('div', { class: 'dim', 'aria-label': '今日流程' }); this.sw = h('div', { class: 'sw', role: 'group', 'aria-label': '今課點樣練' });
    this.body = h('div', { class: 'body' }); this.foot = h('div', { class: 'foot' });
    this.pauseBtn = h('button', { class: 'link', onclick: () => { this.paused = !this.paused; this.pauseBtn.textContent = this.paused ? '繼續' : '暫停'; if (this.paused) S.stopSpeaking(); } }, '暫停');
    mount(h('div', { class: 'run' }, h('header', {}, h('div', { class: 'row between' }, h('button', { class: 'link', onclick: () => this.quit() }, '離開'), this.clock, this.pauseBtn), this.sw, this.dim), this.body, this.foot));
    this.bars();
  }
  // 流程條同兩個開關：轉模式之後重畫
  bars() {
    const name = s => (this.typing && s === 'talk' ? '回覆' : this.mute && s === 'listen' ? '閱讀' : this.mute && s === 'dict' ? '默寫' : NAMES[s]);
    this.segs = this.stages.map(s => h('div', { class: 'seg', style: `flex:${this.budget[s]}` }, h('i', {}), h('span', {}, name(s))));
    this.dim.replaceChildren(...this.segs);
    const focus = this.sw.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const b = (k, on, ic, text, f) => h('button', { type: 'button', 'data-k': k, 'aria-pressed': String(on), onclick: f }, icon(ic), text);
    this.sw.replaceChildren(b('mode', !this.typing, this.typing ? 'keys' : 'mic', this.typing ? '無語音' : '有語音', () => this.setMode(this.typing ? 'speak' : 'type')),
      b('mute', !this.mute, this.mute ? 'mute' : 'sound', this.mute ? '唔播聲' : '播放聲音', () => this.setMute(!this.mute)));
    if (focus) this.sw.querySelector(`[data-k=${focus}]`).focus({ preventScroll: true });
    this.tick();
  }
  tick() {
    const left = Math.max(0, Math.round(this.total - this.elapsed));
    this.clock.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    let start = 0;
    this.stages.forEach((s, i) => {
      const len = this.budget[s] * 60, f = i < this.idx ? 1 : i > this.idx ? 0 : Math.max(0.03, Math.min(1, (this.elapsed - start) / len));
      this.segs[i].firstChild.style.width = f * 100 + '%'; this.segs[i].classList.toggle('now', i === this.idx); start += len;
    });
  }
  // 鍵盤：淨撳 Ctrl = 播放；1／2／3 = 揀答案
  keys() {
    let solo = false; const typing = () => document.activeElement?.matches('textarea,input');
    const down = e => { solo = e.key === 'Control' && !e.repeat ? true : e.key === 'Control' ? solo : false; if (/^[1-3]$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey && !typing()) this.body.querySelectorAll('.opt:not(:disabled)')[+e.key - 1]?.click(); };
    const up = e => { if (e.key === 'Control' && solo && !this.paused) { solo = false; this.replay?.(false); } };
    const off = () => { solo = false; };
    document.addEventListener('keydown', down); document.addEventListener('keyup', up); document.addEventListener('pointerdown', off);
    return () => { document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); document.removeEventListener('pointerdown', off); };
  }
  quit() { this.unkey?.(); this.alive = false; clearInterval(this.timer); S.stopSpeaking(); this.cancel?.(); S.setMuted(false); if (!this.saved) { this.minutes(); this.snap(); } this.exit(); }
  minutes(extra = {}) {
    const t = today(), d = st.days[t] || { min: 0, done: false }, add = (this.elapsed - this.counted) / 60;
    this.counted = this.elapsed;
    const by = { ...(d.by || (d.min ? { old: d.min } : {})) }; by[DEVICE] = +((by[DEVICE] || 0) + Math.max(0, add)).toFixed(2);
    st.days[t] = { ...d, ...extra, by, t: Date.now() }; st.days[t].min = E.dayMin(st.days[t]);
    if (st.days[t].min >= 5) st.days[t].done = true; // 做夠五分鐘就算一日
  }
  async start() {
    this.counted = this.elapsed; S.setMuted(this.mute);
    this.frame(); this.unkey = this.keys();
    let last = Date.now();
    this.timer = setInterval(() => { const n = Date.now(); if (!this.paused && !document.hidden) this.elapsed += Math.min(2, (n - last) / 1000); last = n; this.tick(); }, 250);
    window.__run = this;
    try {
      for (; this.idx < this.stages.length; this.idx++) { if (this.elapsed < this.total || this.stages[this.idx] === 'wrap') { this.minutes(); this.snap(); await this.stage(); } }
      this.quit();
    } catch (e) { if (e !== STOP) { console.error(e); clearInterval(this.timer); this.foot.replaceChildren(h('p', { class: 'note' }, '呢度出咗錯，之前做嘅已經儲存。'), h('button', { class: 'btn main', onclick: () => this.quit() }, '返主頁')); } }
  }
  // 跟讀同聽寫中途轉模式會對調，要由新嗰段接落去
  async stage() { for (;;) { try { return await this[this.stages[this.idx]](); } catch (e) { if (e !== SWAP) throw e; } finally { this.loose = false; } } }
  async title(kick, t, sub) { this.put(h('div', { class: 'intro' }, h('p', { class: 'kicker' }, kick), h('h2', {}, t), h('p', { class: 'soft' }, sub))); await this.btn('開始'); }

  // ---- 1 回憶 ----
  async recall() {
    const t = today(), due = E.dueCards(st.cards, t), stop = this.isNew && !this.quick ? this.end() - 80 : this.end();
    let i = 0;
    if (due.length) for (const c of due) { if (this.elapsed >= stop) break; await this.card(c, `回憶 · 第 ${++i} 句`); }
    if (this.isNew) {
      await this.item(() => this.title('今日會用到', `四句語塊，${this.scene.title}用`, this.typing ? '先睇清楚，之後遮住，憑記憶打返出嚟，或者喺心入面講一次。' : '先聽，再自己講一次。之後對話就用得着。'));
      for (const [k, c] of this.scene.c.entries()) {
        const id = `${this.scene.id}:${k}`; if (st.cards[id]) continue;
        let known = false;
        const r = await this.item(async () => {
        const ex = h('p', { class: 'en' }, fill(c.ex)); known = false;
        this.foot.replaceChildren(); this.put(h('p', { class: 'kicker' }, `新語塊 ${k + 1}／4`), h('p', { class: 'en big' }, c.en), h('p', {}, c.zh), h('div', { class: 'card' }, ex, h('p', { class: 'soft' }, c.exZh)));
        const play = this.replay = slow => S.speak(fill(c.ex), { voice: this.vA, rate: this.rate * (slow ? 0.7 : 1) });
        if (this.auto) play(false);
        await this.btn(this.typing ? '試下打' : '到我講', { extra: [hearBtns(play), h('button', { class: 'btn', onclick: () => { known = true; this.foot.querySelector('.btn.main').click(); } }, '識咗')] });
        S.stopSpeaking();
        if (known) return null;
        if (this.typing) ex.textContent = '（遮住咗）';
        return this.typing ? this.typeLine(c.ex, { zh: c.exZh, hush: true }) : this.speakLine(c.ex, { peek: true });
        });
        if (known) { putCard({ ...E.newCard(id, { ...c }, t), s: 7, reps: 1, last: t, due: t + 7 }); save(); continue; } // 識咗：一個禮拜後先再問
        this.m.recall.push(r.score);
        putCard({ ...E.newCard(id, { ...c }, t), due: t + 1 }); save();
      }
    } else if (!due.length) {
      for (const [k, c] of this.scene.c.entries()) { if (this.elapsed >= stop) break; const id = `${this.scene.id}:${k}`; await this.card(st.cards[id] || E.newCard(id, { ...c }, t), `重溫 · ${k + 1}／4`); }
    }
  }
  async card(c, label) {
    const target = c.ex || c.en;
    const r = await this.item(() => {
      this.put(h('p', { class: 'kicker' }, label), h('p', { class: 'cue' }, c.exZh || c.zh), c.ex && this.tune.support ? h('p', { class: 'soft' }, `用：${c.en}`) : null);
      return this.typing ? this.typeLine(target, { audio: false, hush: true }) : this.speakLine(target, { hint: starter(target) });
    });
    const core = E.normalize((c.ex ? c.en : '').replace(/\.\.\.|\+.*$/g, ' ').replace(/[^\x00-\x7f]/g, ''));
    let score = r.score; if (core && !r.skipped && !r.self && ` ${E.normalize(r.text)} `.includes(` ${core} `)) score = Math.max(score, 0.75);
    this.m.recall.push(score);
    putCard(E.review(c, E.gradeFrom(score, r.latency, r.helped), today())); save();
  }
  // 講一句、即刻對返；peek=睇住字讀
  async speakLine(target, { hint, peek, again = true } = {}) {
    const t = fill(target), voice = this.vB; let helped = false;
    let a = await this.ans({ self: t });
    if (a.silent && hint) { helped = true; this.body.append(h('p', { class: 'en soft' }, `開頭係：${hint}`)); a = await this.ans({ self: t }); }
    this.loose = false; // 答咗：由呢度開始轉模式唔會重出呢題
    const r = a.mode === 'self' ? { words: [], score: a.score, text: t } : E.bestAlign(t, a.alts);
    if (a.mode === 'voice' && a.text) noteMiss(r, t);
    const good = r.score >= 0.85;
    const bad = r.words.find(w => !w.ok);
    this.body.append(h('div', { class: `result ${good ? 'good' : ''}`, 'aria-live': 'polite' }, h('b', {}, a.silent ? '答案' : good ? '啱喇' : `啱咗 ${Math.round(r.score * 100)}%`), a.mode === 'self' || a.silent ? h('p', { class: 'en' }, t) : diffLine(r), bad && !a.silent && !good && a.mode === 'voice' ? h('p', { class: 'small' }, tipOf(bad)) : null));
    this.body.scrollTop = 1e5;
    const play = this.replay = slow => S.speak(t, { voice, rate: this.rate * (slow ? 0.7 : 1) });
    if (this.auto && (!peek || !good)) await this.say(t, { voice });
    if (good) await this.w(sleep(600));
    else {
      let redo = false;
      await this.btn('下一句', { extra: [hearBtns(play)[0], again ? h('button', { class: 'btn', onclick: () => { redo = true; this.foot.querySelector('.btn.main').click(); } }, '再讀一次') : null] });
      if (redo) { this.body.lastChild.remove(); this.loose = true; let x; try { x = await this.speakLine(target, { peek: true, again: false }); } catch (e) { if (e !== SWAP) throw e; return { ...r, latency: a.latency, helped, skipped: !!a.silent, self: a.mode === 'self' }; } return { ...x, score: Math.max(r.score, x.score * 0.9), latency: a.latency, helped: true, text: x.text || r.text }; }
    }
    return { ...r, latency: a.latency, helped, skipped: !!a.silent, self: a.mode === 'self' };
  }

  // 打一句：可以播放、慢放、逐個字提示；第一次未啱晒，啱咗嘅字留低，改好再答
  async typeLine(target, { voice = this.vB, zh = '', audio = true, hush = false } = {}) {
    audio = audio && !this.mute;
    const t = fill(target), play = slow => S.speak(t, { voice, rate: this.rate * (slow ? 0.7 : 1) }), shown = new Set(), support = audio ? this.tune.support : Math.min(1, this.tune.support);
    const grade = v => { const fx = E.fixTypos(v, WORDS, t), r = E.align(t, fx.text); r.fixed = fx.fixed; r.score = Math.max(0, r.score - fx.fixed.length * 0.2 / Math.max(1, r.show.length)); return r; }; // 串錯一個字母當啱，但會話返正確串法
    const line = h('p', { class: 'en big bones' }), note = h('p', { class: 'note', 'aria-live': 'polite', hidden: '' }), say = m => { note.hidden = !m; note.textContent = m; };
    const draw = r => line.replaceChildren(...E.bones(r.show, shown, support).flatMap(x => [h('span', { class: x.state }, x.text), ' ']));
    draw(grade('')); this.body.append(line, note); this.replay = audio ? play : null;
    let first = null;
    const a = await this.w(new Promise(done => {
      const ta = h('textarea', { rows: 2, id: 'ans', lang: 'en', placeholder: audio ? '撳「播放」，聽到咩就打咩' : '喺度打英文', spellcheck: 'false', autocorrect: 'off', autocapitalize: 'none', autocomplete: 'off' });
      ta.value = this.draft; this.draft = '';
      const finish = x => { this.foot.replaceChildren(); done(x); }, back = () => ta.focus({ preventScroll: true });
      const ok = () => {
        const v = ta.value.trim(); if (!v) { back(); return toast('未有內容'); }
        const r = grade(v), n = r.show.filter(w => w.ok).length;
        if (first || r.show.every(w => w.ok)) return finish({ r, v, again: !!first });
        first = r; draw(r); say(`啱咗 ${n}／${r.show.length} 個字。${r.fixed.length ? `串法：${r.fixed.join('、')}。` : ''}睇下空格係邊啲，改好再撳「答」。`); back();
      };
      const hint = () => {
        const r = grade(ta.value), i = r.show.findIndex((w, k) => !w.ok && !shown.has(k));
        if (i < 0) say('已經提示晒，照住打就得。'); else { shown.add(i); say(''); }
        draw(r); back();
      };
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!e.repeat) ok(); } });
      const inHead = () => { const old = [...this.foot.children], away = [line, note].filter(x => !x.hidden); away.forEach(x => { x.hidden = true; }); selfCheck(this.foot, t, { hush: true, finish: v => finish({ self: v }), toType: () => { this.foot.replaceChildren(...old); away.forEach(x => { x.hidden = false; }); back(); } }); };
      this.foot.replaceChildren(h('label', { for: 'ans', class: 'sr' }, '你嘅英文答案'), ta, h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: ok }, '答'), hush ? h('button', { class: 'btn', onclick: inHead }, '默念') : null, audio ? hearBtns(play, ta) : null, h('button', { class: 'btn', onclick: hint }, '提示'), h('button', { class: 'link', onclick: () => finish({ r: grade(''), v: '', skipped: true }) }, '睇答案')),
        matchMedia('(pointer:fine)').matches ? h('p', { class: 'soft small' }, `鍵盤：${audio ? 'Ctrl 播放，' : ''}Enter 答`) : '');
      back(); if (audio && this.auto) play(false);
    }));
    this.loose = false; S.stopSpeaking(); line.remove(); note.remove(); this.replay = play;
    if (a.self != null) return { words: [], score: a.self, text: '', latency: null, helped: false, skipped: false, self: true };
    const { r } = a, miss = (first || r).words.filter(w => !w.ok), all = r.show.every(w => w.ok);
    if (!a.skipped) noteMiss(first || r, t, true);
    const raw = a.skipped ? 0 : a.again ? (first.score + r.score) / 2 : r.score, score = Math.max(0, raw - shown.size * 0.6 / Math.max(1, r.show.length));
    const mean = zh || zhOf(t);
    this.body.append(h('div', { class: `result ${all ? 'good' : ''}`, 'aria-live': 'polite' }, h('b', {}, a.skipped ? '答案' : all ? (a.again ? '改啱晒' : shown.size ? '啱晒，用咗提示' : '啱晒') : `啱咗 ${r.show.filter(w => w.ok).length}／${r.show.length} 個字`),
      a.skipped ? h('p', { class: 'en' }, ...tap(t)) : diffLine(r), audio && mean ? h('p', { class: 'soft small' }, mean) : null, r.fixed.length ? h('p', { class: 'small' }, `串法：${r.fixed.join('、')}`) : null, miss.length && !a.skipped ? h('p', { class: 'small' }, all ? `第一次漏咗：${miss.map(w => w.w).join('、')}` : tipOf(miss[0], true)) : null, h('div', { class: 'row' }, ...hearBtns(play), starBtn(t, mean)), h('p', { class: 'soft small' }, '撳任何一個字，可以聽讀音同查中文。')));
    if (this.auto && !all) play(false);
    await this.btn('下一句');
    S.stopSpeaking();
    return { ...r, score, text: a.v, latency: null, helped: shown.size > 0 || !!a.again, skipped: !!a.skipped };
  }

  // ---- 2 聽 ----
  async choose(q, opts, okIdx, play) {
    let heard = !play; const go = play && (slow => { heard = true; return play(slow); }); this.replay = go || null;
    const order = opts.map((o, i) => [o, i]).sort(() => Math.random() - 0.5);
    return this.w(new Promise(res => {
      const bs = order.map(([o, i]) => h('button', { class: 'opt', onclick: async () => { if (!heard) return toast('先撳「播放」聽一次'); S.stopSpeaking(); bs.forEach((b, k) => { b.disabled = true; if (order[k][1] === okIdx) b.classList.add('yes'); else if (order[k][1] === i) b.classList.add('nope'); }); await sleep(i === okIdx ? 700 : 1500); res(i === okIdx); } }, o));
      this.foot.replaceChildren(); this.body.append(h('div', { class: 'stack' }, go ? h('div', { class: 'row mid' }, ...hearBtns(go)) : null, q ? h('b', {}, q) : null, h('div', { class: 'opts' }, ...bs)));
      if (go && this.auto) go(false);
    }));
  }
  // 先睇問題，聽成段，再答；答之前可以再聽
  gist(s, label) { return this.item(() => this.gistOnce(s, label), 'mute'); }
  async gistOnce(s, label) {
    const pa = h('div', { class: 'who' }, s.who), pb = h('div', { class: 'who b' }, '對方'), stage = this.mute ? h('ul', { class: 'talk chat' }, ...s.d.map(l => h('li', { class: l.by === 'B' ? 'b' : '' }, h('div', {}, h('span', { class: 'en' }, fill(l.en)))))) : h('div', { class: 'duo' }, pa, pb), ask = h('h2', {}, s.q.q);
    let turn = 0;
    const playAll = async rate => { // 撳「播放」會由頭播過，舊嗰次即停
      const me = ++turn;
      for (const l of s.d) { if (me !== turn) break; pa.classList.toggle('on', l.by === 'A'); pb.classList.toggle('on', l.by === 'B'); await this.say(l.en, { voice: l.by === 'A' ? this.vA : this.vB, rate }); await this.w(sleep(180)); }
      if (me === turn) { pa.classList.remove('on'); pb.classList.remove('on'); }
    };
    const play = slow => playAll(this.rate * (slow ? 0.8 : 1)).catch(() => {}), hush = () => { turn++; S.stopSpeaking(); };
    this.foot.replaceChildren(); this.put(h('p', { class: 'kicker' }, label), ask, stage);
    const ok = await this.choose(null, s.q.o, 0, this.mute ? null : play); this.loose = false; hush(); this.heard(ok ? 1 : 0.4);
    if (!ok) { this.put(h('p', { class: 'kicker' }, this.mute ? '帶住答案再睇一次' : '帶住答案再聽一次'), h('h2', {}, s.q.q), h('p', { class: 'note' }, `答案：${s.q.o[0]}`), stage); this.replay = play; if (this.auto) play(true); await this.btn('繼續', { extra: hearBtns(play) }); hush(); }
    return ok;
  }
  heard(x) { if (!this.mute) this.m.listen.push(x); } // 睇字答嘅唔算聽力分
  async listen() {
    const s = this.scene;
    await this.item(() => this.title(this.mute ? '閱讀 · 先唔好查字' : '聽 · 先唔好睇字', `${s.who}（${s.role}）同一個同事傾偈`, this.mute ? '先睇問題，再睇對話。捉大意就得，唔使逐個字明。' : '先睇問題，撳「播放」先會有聲。捉大意就得，唔使逐個字聽明。'));
    await this.gist(s, this.mute ? '淨係睇' : '淨係聽'); let ok;
    const lines = s.d.map(l => h('li', { class: l.by === 'B' ? 'b' : '' }, h('button', { onclick: () => S.speak(fill(l.en), { voice: l.by === 'A' ? this.vA : this.vB, rate: this.rate * 0.9 }) }, h('span', { class: 'en' }, fill(l.en)), h('small', {}, l.zh))));
    this.put(h('p', { class: 'kicker' }, this.mute ? '對返中文意思' : '對返字，撳邊句就播邊句'), h('ul', { class: 'talk' }, ...lines)); await this.btn(this.mute ? '明喇，試下快答' : '明喇，試下快版');
    for (const l of s.d.slice().sort(() => Math.random() - 0.5)) {
      if (this.left() < 12) break;
      const others = E.wrongLines(s.d, l).sort(() => Math.random() - 0.5).slice(0, 2);
      const v = l.by === 'A' ? this.vA : this.vB, rate = Math.min(1.25, this.rate + 0.15);
      ok = await this.item(() => {
        this.put(h('p', { class: 'kicker' }, this.mute ? '快答 · 呢句咩意思？' : '快版 · 佢講咩？'), this.mute ? h('p', { class: 'en big' }, fill(l.en)) : null);
        return this.choose('揀返意思', [l.zh, ...others.map(x => x.zh)], 0, this.mute ? null : slow => S.speak(fill(l.en), { voice: v, rate: rate * (slow ? 0.75 : 1) }));
      }, 'mute'); this.heard(ok ? 1 : 0);
    }
  }

  // ---- 3 聽寫（聽＋打字模式） ----
  async dict(list = this.only) {
    const t = today(), voiceOf = l => (l.by === 'A' ? this.vA : this.vB);
    const weakEx = Object.values(st.weak).filter(w => w.n > 0 && w.kind !== 'point' && w.last < t).sort((a, b) => b.n - a.n).slice(0, 2).map(w => ({ en: w.ex, old: true }));
    const all = list ? list.map(en => ({ en })) : [...weakEx, ...this.scene.d, ...this.scene.c.map(c => ({ en: c.ex, zh: c.exZh }))], lines = [...new Map(all.map(l => [fill(l.en), l])).values()];
    this.loose = true;
    if (!this.told.has('dict' + this.mute)) await (this.mute ? this.title('默寫', '睇中文，打返英文出嚟', '唔使理大細楷同標點；唔記得可以撳「提示」，或者喺心入面講一次再對答案。') : this.title('聽寫', '聽一句，打返出嚟', '撳「播放」先會有聲。唔使理大細楷同標點；打到一半都可以撳「提示」，你打咗嘅字唔會冇咗。'));
    this.told.add('dict' + this.mute);
    for (const [i, l] of lines.entries()) {
      if (this.stages[this.idx] !== 'dict') throw SWAP;
      if (this.did.has(fill(l.en))) continue;
      if (i && this.left() < 20) break;
      await this.dictLine(l, l.old ? '上次漏過嘅句' : `${this.mute ? '默寫' : '聽寫'} · 第 ${i + 1} 句`, voiceOf(l));
    }
    save();
  }
  async dictLine(l, label, voice) {
    this.loose = true;
    const zh = l.zh || zhOf(fill(l.en)), quiet = this.mute;
    this.put(h('p', { class: 'kicker' }, label), quiet && zh ? h('p', { class: 'cue' }, zh) : null);
    if (quiet && !zh) { const p = h('p', { class: 'en big' }, fill(l.en)); this.body.append(p); await this.btn('記住咗，試下打'); p.remove(); }
    const r = await this.typeLine(l.en, { voice, zh, hush: quiet });
    this.did.add(fill(l.en)); (quiet ? this.m.recall : this.m.dict).push(r.score); if (r.score < 0.7) this.m.bad.push({ en: fill(l.en) });
  }
  // 仲有時間：聽多幾段，做過嘅情境行先
  async extra() {
    const lv = E.levelOf(st.ability), seen = s => st.scenes[s.id]?.last ?? 1e9;
    const pool = SCENES.filter(s => s !== this.scene && s.lv <= lv + 1).map(s => [s, Math.random()]).sort((a, b) => seen(a[0]) - seen(b[0]) || Math.abs(a[0].lv - lv) - Math.abs(b[0].lv - lv) || a[1] - b[1]);
    for (const [s] of pool) {
      if (this.left() < 60 || !this.typing) break;
      this.cast(s); await this.gist(s, `${this.mute ? '加時閱讀' : '加時聽力'} · ${s.title}`);
      for (const l of s.d.slice().sort(() => Math.random() - 0.5).slice(0, 2)) if (this.left() > 25 && this.typing) { const v = l.by === 'A' ? this.vA : this.vB; await this.item(async () => { if (this.typing) await this.dictLine(l, `${this.mute ? '默寫' : '聽寫'} · ${s.title}`, v); }); }
    }
    this.cast(this.scene);
  }

  // ---- 3 跟讀 ----
  async shadow(list = this.only) {
    const t = today();
    const weakEx = Object.values(st.weak).filter(w => w.n > 0 && w.kind !== 'point' && w.last < t).sort((a, b) => b.n - a.n).slice(0, 2).map(w => w.ex);
    const lines = list || [...new Set([...weakEx, ...this.scene.d.filter(l => l.by === 'B').map(l => l.en), ...this.scene.r.map(r => r.m)].map(fill))];
    this.loose = true;
    if (!this.told.has('shadow')) await (this.mute ? this.title('跟讀', '先睇熟一句，再遮住字自己講', '留意邊個字要讀重啲。') : this.title('跟讀', '第一次同佢一齊讀，第二次遮住字自己讀', '跟住佢嘅高低同停頓，唔好逐個字咬。'));
    this.told.add('shadow');
    for (const [i, line] of lines.entries()) {
      if (this.stages[this.idx] !== 'shadow') throw SWAP;
      if (this.did.has(line)) continue;
      if (i && this.left() < 15) break;
      this.loose = true;
      const spans = []; let pos = 0;
      for (const w of line.split(' ')) { spans.push([pos, h('span', {}, w + ' ')]); pos += w.length + 1; }
      const p = h('p', { class: 'en big kara' }, ...spans.map(x => x[1]));
      this.foot.replaceChildren(); this.put(h('p', { class: 'kicker' }, weakEx.includes(line) && !list ? '上次讀甩過嘅句' : `第 ${i + 1} 句 · ${this.mute ? '睇熟佢' : '一齊讀'}`), p);
      const onWord = k => { const n = spans.filter(x => x[0] <= k).length - 1; spans.forEach((x, j) => x[1].classList.toggle('lit', j <= n)); };
      if (this.mute) await this.btn('睇熟咗，到我講');
      else {
        if (!this.auto) await this.btn('播放，一齊讀');
        await this.say(line, { voice: this.vB, rate: this.rate * 0.9 });
        await this.w(sleep(250)); await this.say(line, { voice: this.vB, onWord });
      }
      this.body.firstChild.textContent = '輪到你，自己讀一次';
      if (this.tune.support < 2) p.classList.add('hide');
      const r = await this.speakLine(line, { hint: starter(line) });
      p.classList.remove('hide'); this.did.add(line); this.m.shadow.push(r.score);
      if (r.score < 0.7 && !r.skipped) this.m.bad.push({ en: line });
    }
    save();
  }

  // ---- 4 對話 ----
  bubble(cls, text, zh) { const b = h('li', { class: cls }, h('div', {}, h('span', { class: 'en' }, text), zh ? h('small', {}, zh) : null)); this.chat.append(b); this.body.scrollTop = 1e5; return b; }
  async talk() {
    const s = this.scene, r1 = this.round;
    await this.item(() => this.title(`${this.typing ? '回覆' : '對話'} · 對手係 ${s.who}`, s.goal, this.typing ? `${this.mute ? '睇' : '撳「播放」聽'}佢講咩，用自己嘅字打字回覆，或者喺心入面答。漏咗重點，佢會追問。` : r1 > 1 ? '今次提示少咗。講漏重點，佢會追問。' : '睇中文提示，用自己嘅字講。講漏重點，佢會追問。'));
    await this.pass(1);
    for (;;) { const m = this.mode; await (this.typing ? this.extra() : this.more()); if (m === this.mode || this.left() < 60) return; } // 中途轉咗，餘下時間用新模式
  }
  async more() {
    if (this.left() > 100 && !this.twice) { this.twice = true; await this.title('同一場，再嚟一次', '今次快啲，冇中文提示', '第二次講通常順好多，呢個就係流暢度。'); await this.pass(2); }
    if (this.typing) return;
    if (!this.quick) for (const sec of [45, 30]) if (this.left() > sec * 0.7 && !(await this.mono(sec))) break;
    // 做得快、仲有時間：自由講，題目每日唔同
    const pool = FREE[E.levelOf(st.ability)];
    for (let k = today(); !this.quick && this.left() > 50; k++) if (!(await this.mono(45, pool[k % pool.length]))) break;
  }
  async pass(no) {
    const s = this.scene, turns = [...s.r]; if (this.round > 1 || no === 2) turns.push(s.t);
    this.chat = h('ul', { class: 'talk chat' });
    this.put(h('p', { class: 'kicker' }, `${s.who} · ${s.role}`), this.chat);
    const rate = this.rate + (no === 2 ? 0.06 : 0), wait = this.tune.answerMs - (no === 2 ? 2000 : 0), hard = no === 2 || this.round >= 3;
    for (const [i, turn] of turns.entries()) {
      if (no === 2 && this.left() < 15) break;
      const veil = !this.mute && (hard || this.typing); let shown = !veil, played = false; const pb = this.bubble('', veil ? '（撳播放，聽佢講咩）' : turn.p), reveal = () => { shown = true; pb.querySelector('.en').textContent = turn.p; pb.querySelector('.link')?.remove(); }; this.foot.replaceChildren();
      const cue = h('div', { class: 'cuebar' }, hard ? h('button', { class: 'link', onclick: e => { cue.dataset.used = 1; e.target.replaceWith(turn.cue); } }, '要提示') : h('span', {}, h('small', {}, '你要講：'), turn.cue), !hard && this.tune.support === 2 ? h('small', { class: 'en' }, starter(turn.m)) : null);
      let said = '', miss = turn.pts, first = null, helped = false, tries = 0, ideas = 0, self = null;
      const words = fill(turn.m).split(/\s+/), idea = h('small', { class: 'en' }); // 提示：每撳一次畀多三個字，唔會清走你打緊嘅嘢
      const onHint = () => { helped = true; ideas += 3; idea.textContent = `可以咁講：${words.slice(0, ideas).join(' ')}${ideas < words.length ? ' …' : ''}`; if (!idea.isConnected) cue.append(idea); this.body.scrollTop = 1e5; };
      const model = fill(turn.m);
      while (tries < 2) {
        this.loose = true; let a;
        try {
        if (this.mute) reveal();
        else if (this.typing) { if (!shown && !pb.querySelector('.link')) pb.firstChild.append(h('button', { class: 'link', onclick: reveal }, '睇字')); }
        else if (!played) { cue.remove(); if (!this.auto) await this.btn('聽佢講'); await this.say(turn.p, { rate }); played = true; reveal(); }
        this.body.append(cue); this.body.scrollTop = 1e5;
        a = await this.ans({ maxWaitMs: Math.max(5000, wait), silenceMs: 1800, skip: '睇答案', self: model, ...(this.typing ? { onHint, replay: this.mute ? null : this.replay = async slow => { const q = tries ? miss[0].ask : turn.p; await S.speak(fill(q), { voice: this.vA, rate: rate * (slow ? 0.75 : 1) }); if (!tries) { played = true; reveal(); } } } : {}), ...(this.typing && this.auto && !tries ? { go: true } : {}) });
        } catch (e) { if (e !== SWAP) throw e; continue; }
        this.loose = false;
        if (this.typing) { S.stopSpeaking(); reveal(); }
        cue.remove();
        if (a.silent) {
          if (helped || this.typing) { helped = true; break; }
          helped = true; this.bubble('', 'Take your time.'); await this.say('Take your time.');
          cue.append(h('small', { class: 'en' }, `開頭可以係：${starter(turn.m)}`)); continue;
        }
        if (a.mode === 'self') { this.bubble('b', this.typing ? '（心入面答咗）' : '（講咗出聲）'); self = a.score; miss = self < 0.6 ? turn.pts : []; tries++; break; }
        if (a.latency != null && tries === 0) this.m.latency.push(a.latency);
        const fx = a.mode === 'type' ? E.fixTypos(a.text, WORDS, fill(`${turn.m} ${turn.pts.map(p => p.kw).join(' ')}`)) : { text: '', fixed: [] };
        this.bubble('b', a.text, fx.fixed.length ? `串法：${fx.fixed.join('、')}` : ''); said += ' ' + a.alts.join(' ') + ' ' + fx.text; first ??= a.text;
        miss = E.missingPoints(said, turn.pts, st.profile); tries++;
        if (!miss.length) break;
        if (tries < 2) { this.bubble('', miss[0].ask); if (!this.typing || this.auto) await this.say(miss[0].ask, { rate }); }
      }
      if (cue.dataset.used) helped = true;
      const hit = self ?? (turn.pts.length - miss.length) / turn.pts.length, score = hit * (tries > 1 ? 0.85 : 1) * (helped ? 0.8 : 1);
      this.m.talk.push(score);
      const key = `p:${s.id}:${i}`;
      if (miss.length) {
        putWeak(key, { kind: 'point', w: `${s.title}：${turn.cue}`, ex: fill(turn.m), n: (st.weak[key]?.n || 0) + 1, last: today() });
        const id = `m:${s.id}:${i}`; if (!st.cards[id]) putCard({ ...E.newCard(id, { en: turn.m, zh: `${s.title}：${turn.cue}` }, today()), due: today() + 1 });
        this.m.bad.push({ en: fill(turn.m), zh: turn.cue });
      } else if (no === 1 && this.round > 1) dropWeak(key);
      if (!miss.length && first) this.m.best.push(first);
      save();
      if (no === 1) {
        const tip = this.bubble('tip', ''); tip.querySelector('.en').append(...tap(fill(turn.m))); tip.firstChild.prepend(h('b', {}, miss.length ? '可以咁講' : '講到重點。對比下自然講法'));
        const play = this.replay = slow => S.speak(fill(turn.m), { voice: this.vB, rate: this.rate * (slow ? 0.7 : 1) });
        if (this.auto && miss.length) await play(false);
        await this.btn('繼續', { extra: [hearBtns(play)[0], starBtn(fill(turn.m), `${s.title}：${turn.cue}`)] }); S.stopSpeaking();
      }
    }
  }
  // 一口氣講：同一內容，時間越嚟越短
  async mono(sec, free) {
    if (this.typing || blocked || st.prefs.input === 'type' || !S.canListen()) return false;
    const s = this.scene;
    this.put(h('p', { class: 'kicker' }, `${free ? '自由講' : '一口氣講'} · ${sec} 秒`), h('h2', {}, free ? free[0] : sec === 45 ? '將成件事由頭講一次俾朋友聽' : '再講一次，短啲快啲'), h('ul', { class: 'plain' }, ...(free ? free.slice(1) : s.r.map(r => r.cue)).map(x => h('li', {}, x))), h('p', { class: 'soft small' }, '唔使背，停咗就接住講。'));
    this.loose = true; let a;
    try { await this.btn('準備好'); a = await this.ans({ auto: true, maxWaitMs: 8000, silenceMs: 4000, maxMs: sec * 1000 }); } catch (e) { if (e !== SWAP) throw e; return false; }
    this.loose = false; if (!a.text || a.mode !== 'voice') return false;
    const n = E.tokens(a.text).length, wpm = Math.round(n / Math.max(5, a.dur / 1000) * 60);
    if (n >= 8) this.m.wpm.push(wpm);
    this.body.append(h('div', { class: 'result good', 'aria-live': 'polite' }, h('b', {}, `講咗 ${n} 個字，每分鐘 ${wpm} 字`), h('p', { class: 'en' }, a.text)));
    await this.btn('繼續'); return true;
  }

  // ---- 5 收結 ----
  // 有語音嘅一課最少開口一次：之前未講過（例如臨尾先轉）就補一句，轉返無語音即跳過
  async once() {
    if (this.typing || this.m.spoke || st.prefs.input === 'type') return;
    const line = this.scene.c[0].ex; this.loose = true;
    try { this.put(h('p', { class: 'kicker' }, '收工前，開口講一句'), h('p', { class: 'en big' }, fill(line))); this.m.shadow.push((await this.speakLine(line, { peek: true, again: false })).score); } catch (e) { if (e !== SWAP) throw e; }
    this.loose = false;
  }
  async wrap() {
    await this.once(); this.sw.hidden = true;
    const t = today(), m = this.m, perf = E.dayPerf(m), avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const before = E.levelOf(st.ability), firstToday = !st.days[t]?.rated, mid = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
    setAbility(perf != null && firstToday ? E.adjustAbility(st.ability, perf) : st.ability, { perf: perf != null && firstToday ? [...st.perf, +perf.toFixed(3)].slice(-14) : st.perf, lastWasNew: this.isNew });
    const p100 = a => (a.length ? Math.round(avg(a) * 100) : null), keep = Object.fromEntries(Object.entries({ talk: p100(m.talk), shadow: p100(m.shadow), dict: p100(m.dict), listen: p100(m.listen) }).filter(x => x[1] != null));
    const lat = m.latency.length ? mid(m.latency) : null, wpm = m.wpm.length ? Math.max(...m.wpm) : null;
    this.minutes({ done: true, rated: true, ab: +st.ability.toFixed(2), ...keep, sc: [...new Set([...(st.days[t]?.sc || []), this.scene.id])].sort(), ...(perf != null ? { perf: +perf.toFixed(2) } : {}), ...(lat ? { lat } : {}), ...(wpm ? { wpm } : {}) });
    st.scenes[this.scene.id] = { round: this.round, last: t, score: +(avg(m.talk) ?? 0.5).toFixed(2) };
    setSession(null); this.saved = true;
    const lv = E.levelOf(st.ability), up = lv > (st.topLevel || 1); if (up) st.topLevel = lv; save();
    const s = E.streak(st.days, t), pct = x => (x == null ? '—' : Math.round(x * 100) + '%');
    const zh = h('input', { id: 'wz', placeholder: '中文意思', maxlength: 120 }), en = h('input', { id: 'we', placeholder: '英文點講（問到或者查到先填）', maxlength: 160, lang: 'en' });
    const add = h('button', { class: 'btn', onclick: () => { if (!zh.value.trim() || !E.tokens(en.value).length) return toast('中文同英文都要填'); const id = 'u:' + E.normalize(en.value).slice(0, 60); if (!st.cards[id] || st.cards[id].del) putCard({ ...E.newCard(id, { en: en.value.trim(), zh: zh.value.trim() }, t + 1), mine: true }); save(); zh.value = en.value = ''; toast('聽日會溫到'); } }, '加入語塊庫');
    const bad = [...new Map(m.bad.map(b => [b.en, b])).values()].slice(0, 3);
    this.put(h('div', { class: 'stack' },
      up ? h('div', { class: 'unlock' }, h('p', { class: 'kicker' }, '解鎖新能力'), h('h2', {}, `L${lv} ${E.LEVELS[lv].name}`), h('p', {}, `開始練：${E.LEVELS[lv].can}`)) : h('h2', {}, `做完喇，連續 ${s.n} 日`),
      h('div', { class: 'stats' }, ...[['重點', pct(avg(m.talk))], ['跟讀', pct(avg(m.shadow))], ['聽寫', pct(avg(m.dict))], ['聽力', pct(avg(m.listen))], ['反應', lat ? (lat / 1000).toFixed(1) + ' 秒' : '—'], ['回憶', pct(avg(m.recall))]].filter(x => x[1] !== '—').slice(0, 3).map(([a, b]) => h('div', {}, h('span', { class: 'soft small' }, a), h('p', {}, h('b', { class: 'num' }, b))))),
      h('p', { class: 'soft small' }, !firstToday ? '今日已經計過程度，今次當加操。' : lv < before ? `調低少少去 L${lv}，等你練返順先。` : perf == null ? '' : perf > 0.82 ? '做得順，聽日會難少少。' : perf < 0.68 ? '今日偏難，聽日會多啲提示、講慢啲。' : '難度啱啱好，保持。'),
      bad.length ? h('section', { class: 'card' }, h('b', {}, '聽日會再溫呢幾句'), h('ul', { class: 'list flat' }, ...bad.map(b => h('li', {}, h('div', { class: 'grow' }, h('p', { class: 'en' }, b.en), b.zh ? h('p', { class: 'soft small' }, b.zh) : null))))) : null,
      this.quick ? null : h('section', { class: 'card' }, h('b', {}, '今日有冇句嘢想講但講唔出？'), h('label', { for: 'wz' }, '中文'), zh, h('label', { for: 'we' }, '英文'), en, add)));
    for (const b of bad) if (!b.zh) { const id = 'x:' + E.normalize(b.en).slice(0, 60), l = SCENES.flatMap(x => x.d).find(d => fill(d.en) === b.en); if (l && !st.cards[id]) putCard({ ...E.newCard(id, { en: l.en, zh: l.zh }, t), due: t + 1 }); }
    save();
    requestSync(0);
    await this.btn('收工');
  }
}

// 弱點頁「即刻練」：只跑跟讀；聽＋打字模式就跑聽寫
export async function drill(lines, exit) {
  const r = new Run({ pick: { scene: SCENES[0], round: 1, isNew: false }, exit });
  const k = r.typing ? 'dict' : 'shadow'; r.only = lines;
  r.stages = [k]; r.budget = { [k]: 4 }; r.total = 240; r.saved = true;
  r.snap = () => {};
  r.start();
}
