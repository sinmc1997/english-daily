// 每日 20 分鐘流程：回憶 → 聽 → 跟讀 → 對話 → 收結
import * as E from './engine.js';
import * as S from './speech.js';
import { SCENES, FREE } from './content.js';
import { st, save, putCard, putWeak, dropWeak, setAbility, setSession, DEVICE } from './store.js';
import { requestSync } from './sync.js';
import { h, mount, toast, icon } from './ui.js';

const STOP = Symbol('離開');
const today = () => E.dayNo();
const NAMES = { recall: '回憶', listen: '聽', shadow: '跟讀', talk: '對話', wrap: '收結' };
const WOMEN = new Set(['Emma', 'Sophie', 'Nina', 'Amy', 'Karen', 'Mrs Grant', 'Ms Rowe', 'Ms Lang']);
const fill = t => E.fill(t, st.profile || {});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const starter = m => fill(m).split(/\s+/).slice(0, 3).join(' ') + ' …';

// ---------- 回答元件：開口、鍵盤咪、打字都得 ----------
export function answer(box, { auto = st.prefs.autoMic, maxWaitMs = 12000, silenceMs = 1600, maxMs = 30000, self = null } = {}) {
  return new Promise(done => {
    const seenAt = performance.now();
    let cur = null, over = false;
    const finish = r => { if (over) return; over = true; cur?.stop(); box.replaceChildren(); done({ alts: [], text: '', latency: null, dur: 0, mode: 'voice', ...r }); };
    const typed = why => {
      const ta = h('textarea', { rows: 2, id: 'ans', lang: 'en', placeholder: '喺度打英文，或者撳鍵盤上面個咪講' });
      const ok = () => { const v = ta.value.trim(); if (!v) return toast('未有內容'); finish({ alts: [v], text: v, mode: 'type' }); };
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ok(); } });
      box.replaceChildren(why ? h('p', { class: 'note' }, why) : '', h('label', { for: 'ans', class: 'sr' }, '你嘅英文答案'), ta,
        h('div', { class: 'row' }, h('button', { class: 'btn main', onclick: ok }, '答'), S.canListen() ? h('button', { class: 'link', onclick: () => { st.prefs.input = 'voice'; save(false); voice(true); } }, '用返咪講') : null,
          self ? h('button', { class: 'link', onclick: selfRate }, '唔打字，自己評') : null));
      ta.focus({ preventScroll: true });
    };
    // 認字用唔到：錄低自己把聲，同示範對比
    const selfRate = () => {
      let rec = null, url = null;
      const rate = h('div', { class: 'row' }, ...[['似足', 1], ['差少少', 0.7], ['讀唔到', 0.3]].map(([n, v]) => h('button', { class: 'btn', onclick: () => finish({ mode: 'self', score: v }) }, n)));
      const mine = h('div', { class: 'row' });
      const b = h('button', { class: 'btn main', onclick: async () => {
        try {
          if (!rec) { rec = await S.record(); b.textContent = '停止錄音'; return; }
          url = await rec.stop(); rec = null; b.textContent = '再錄一次';
          mine.replaceChildren(h('button', { class: 'btn', onclick: () => new Audio(url).play() }, '聽自己'), h('button', { class: 'btn', onclick: () => S.speak(self) }, '聽示範'));
        } catch { toast('開唔到咪，可以淨係讀出聲再評分'); }
      } }, '錄低自己把聲');
      box.replaceChildren(h('div', { class: 'row' }, b), mine, h('p', { class: 'soft small' }, '同示範比，似唔似？'), rate);
    };
    const voice = async click => {
      if (!S.canListen()) return typed('呢個瀏覽器收唔到音認字，可以用鍵盤個咪。電腦用 Edge 或者 Chrome 就得。');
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
        if (r.error === 'denied') return typed('未有咪嘅權限。撳網址列個咪圖示允許，或者用鍵盤個咪。');
        if (r.error === 'nomic') return typed('搵唔到咪。插返耳機咪，或者打字。');
        if (r.error === 'network') return typed('收音認字要上網，而家連唔到。可以打字。');
        if (r.error === 'no-speech' && click !== 'again') return finish({ silent: true });
        mic.className = 'mic'; txt.textContent = '收唔到音，撳一下再講';
      };
      mic.onclick = go;
      if (auto || click === true) go();
    };
    if (st.prefs.input === 'type') typed(); else voice();
    void seenAt;
  });
}

export function diffLine(r) {
  return h('p', { class: 'en diff' }, ...r.show.flatMap(w => [w.ok ? h('span', { class: 'ok' }, w.t) : h('span', { class: 'no' }, w.t, w.heard ? h('small', {}, w.heard) : null), ' ']));
}
function noteMiss(r, sentence) {
  for (const w of r.words) {
    const hit = Object.keys(st.weak).find(k => k.startsWith('s:') && k.endsWith(':' + w.w) && st.weak[k].n > 0);
    if (w.ok) { if (hit) { const x = st.weak[hit]; if (x.n > 1) putWeak(hit, { ...x, n: x.n - 1 }); else dropWeak(hit); } continue; }
    if (/^\d+$/.test(w.w)) continue;
    const kind = E.missKind(w.w, w.heard), k = `s:${kind}:${w.w}`, o = st.weak[k];
    putWeak(k, { kind, w: w.w, heard: w.heard, n: Math.min(9, (o?.n || 0) + 1), ex: sentence, last: today() });
  }
}

// ---------- 一課 ----------
export class Run {
  constructor({ pick, quick = false, resume = null, exit }) {
    this.scene = pick.scene; this.round = pick.round; this.isNew = pick.isNew; this.exit = exit;
    this.quick = resume ? resume.quick : quick;
    this.budget = E.plan(st.profile.pains, this.quick);
    this.stages = E.STAGES.filter(s => this.budget[s] > 0);
    this.total = this.stages.reduce((n, s) => n + this.budget[s] * 60, 0);
    this.elapsed = resume?.elapsed || 0; this.counted = resume?.counted || 0; this.idx = resume?.idx || 0;
    this.m = resume?.m || { recall: [], listen: [], shadow: [], talk: [], latency: [], wpm: [], best: [], bad: [] };
    this.tune = E.tuning(st.ability, st.perf);
    this.alive = true; this.paused = false;
    const woman = WOMEN.has(this.scene.who);
    this.vA = S.pickVoice(woman ? 'f' : 'm', st.prefs.voice); this.vB = S.pickVoice(woman ? 'm' : 'f');
    this.rate = Math.max(0.6, this.tune.rate + (+st.prefs.speed || 0));
  }
  async w(p) { const r = await p; while (this.paused && this.alive) await sleep(150); if (!this.alive) throw STOP; return r; }
  end(stage = this.stages[this.idx]) { let n = 0; for (const s of this.stages) { n += this.budget[s] * 60; if (s === stage) break; } return n; }
  left() { return this.end() - this.elapsed; }
  say(t, o = {}) { return this.w(S.speak(fill(t), { rate: this.rate, voice: this.vA, ...o })); }
  bottom() { requestAnimationFrame(() => { if (this.body.scrollHeight > this.body.clientHeight + 4 && this.body.querySelector('.chat,.result')) this.body.scrollTop = 1e5; }); }
  ans(o) { this.bottom(); return this.w(answer(this.foot, { maxWaitMs: this.tune.answerMs, ...o })); }
  btn(name, o = {}) { return this.w(new Promise(r => { const b = h('button', { class: `btn main ${o.cls || ''}`, onclick: () => { this.foot.replaceChildren(); r(true); } }, name); this.foot.replaceChildren(h('div', { class: 'acts' }, ...(o.extra || []), b)); b.focus({ preventScroll: true }); this.bottom(); })); }
  put(...kids) { this.body.replaceChildren(...kids.flat().filter(Boolean)); this.body.scrollTop = 0; }
  snap() { setSession({ date: today(), scene: this.scene.id, round: this.round, isNew: this.isNew, quick: this.quick, idx: this.idx, elapsed: this.elapsed, counted: this.counted, total: this.total, m: this.m }); save(); }

  frame() {
    this.clock = h('span', { class: 'clock', role: 'timer' });
    this.segs = this.stages.map(s => h('div', { class: 'seg', style: `flex:${this.budget[s]}` }, h('i', {}), h('span', {}, NAMES[s])));
    this.body = h('div', { class: 'body' }); this.foot = h('div', { class: 'foot' });
    this.pauseBtn = h('button', { class: 'link', onclick: () => { this.paused = !this.paused; this.pauseBtn.textContent = this.paused ? '繼續' : '暫停'; if (this.paused) S.stopSpeaking(); } }, '暫停');
    mount(h('div', { class: 'run' }, h('header', {}, h('div', { class: 'row between' }, h('button', { class: 'link', onclick: () => this.quit() }, '離開'), this.clock, this.pauseBtn), h('div', { class: 'dim', 'aria-label': '今日流程' }, ...this.segs)), this.body, this.foot));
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
  quit() { this.alive = false; clearInterval(this.timer); S.stopSpeaking(); if (!this.saved) { this.minutes(); this.snap(); } this.exit(); }
  minutes(extra = {}) {
    const t = today(), d = st.days[t] || { min: 0, done: false }, add = (this.elapsed - this.counted) / 60;
    this.counted = this.elapsed;
    const by = { ...(d.by || (d.min ? { old: d.min } : {})) }; by[DEVICE] = +((by[DEVICE] || 0) + Math.max(0, add)).toFixed(2);
    st.days[t] = { ...d, ...extra, by, t: Date.now() }; st.days[t].min = E.dayMin(st.days[t]);
    if (st.days[t].min >= 5) st.days[t].done = true; // 做夠五分鐘就算一日
  }
  async start() {
    this.counted = this.elapsed;
    this.frame();
    let last = Date.now();
    this.timer = setInterval(() => { const n = Date.now(); if (!this.paused && !document.hidden) this.elapsed += Math.min(2, (n - last) / 1000); last = n; this.tick(); }, 250);
    window.__run = this;
    try {
      for (; this.idx < this.stages.length; this.idx++) { if (this.elapsed < this.total || this.stages[this.idx] === 'wrap') { this.minutes(); this.snap(); await this[this.stages[this.idx]](); } }
      this.quit();
    } catch (e) { if (e !== STOP) { console.error(e); clearInterval(this.timer); this.foot.replaceChildren(h('p', { class: 'note' }, '呢度出咗錯，之前做嘅已經儲存。'), h('button', { class: 'btn main', onclick: () => this.quit() }, '返主頁')); } }
  }
  async title(kick, t, sub) { this.put(h('div', { class: 'intro' }, h('p', { class: 'kicker' }, kick), h('h2', {}, t), h('p', { class: 'soft' }, sub))); await this.btn('開始'); }

  // ---- 1 回憶 ----
  async recall() {
    const t = today(), due = E.dueCards(st.cards, t), stop = this.isNew && !this.quick ? this.end() - 80 : this.end();
    let i = 0;
    if (due.length) for (const c of due) { if (this.elapsed >= stop) break; await this.card(c, `回憶 · 第 ${++i} 句`); }
    if (this.isNew) {
      await this.title('今日會用到', `四句語塊，${this.scene.title}用`, '先聽，再自己講一次。之後對話就用得着。');
      for (const [k, c] of this.scene.c.entries()) {
        const id = `${this.scene.id}:${k}`; if (st.cards[id]) continue;
        this.put(h('p', { class: 'kicker' }, `新語塊 ${k + 1}／4`), h('p', { class: 'en big' }, c.en), h('p', {}, c.zh), h('div', { class: 'card' }, h('p', { class: 'en' }, fill(c.ex)), h('p', { class: 'soft' }, c.exZh)));
        await this.say(c.ex); await this.say(c.ex, { rate: this.rate * 0.85 });
        const r = await this.speakLine(c.ex, { peek: true });
        this.m.recall.push(r.score);
        putCard({ ...E.newCard(id, { ...c }, t), due: t + 1 }); save();
      }
    } else if (!due.length) {
      for (const [k, c] of this.scene.c.entries()) { if (this.elapsed >= stop) break; const id = `${this.scene.id}:${k}`; await this.card(st.cards[id] || E.newCard(id, { ...c }, t), `重溫 · ${k + 1}／4`); }
    }
  }
  async card(c, label) {
    const target = c.ex || c.en;
    this.put(h('p', { class: 'kicker' }, label), h('p', { class: 'cue' }, c.exZh || c.zh), c.ex && this.tune.support ? h('p', { class: 'soft' }, `用：${c.en}`) : null);
    const r = await this.speakLine(target, { hint: starter(target) });
    const core = E.normalize((c.ex ? c.en : '').replace(/\.\.\.|\+.*$/g, ' ').replace(/[^\x00-\x7f]/g, ''));
    let score = r.score; if (core && !r.skipped && ` ${E.normalize(r.text)} `.includes(` ${core} `)) score = Math.max(score, 0.75);
    this.m.recall.push(score);
    putCard(E.review(c, E.gradeFrom(score, r.latency, r.helped), today())); save();
  }
  // 講一句、即刻對返；peek=睇住字讀
  async speakLine(target, { hint, peek, again = true } = {}) {
    const t = fill(target); let helped = false;
    let a = await this.ans({ self: t });
    if (a.silent && hint) { helped = true; this.body.append(h('p', { class: 'en soft' }, `開頭係：${hint}`)); a = await this.ans({ self: t }); }
    const r = a.mode === 'self' ? { words: [], score: a.score, text: t } : E.bestAlign(t, a.alts);
    if (a.mode === 'voice' && a.text) noteMiss(r, t);
    const good = r.score >= 0.85;
    const bad = r.words.find(w => !w.ok);
    this.body.append(h('div', { class: `result ${good ? 'good' : ''}`, 'aria-live': 'polite' }, h('b', {}, a.silent ? '答案' : good ? '啱喇' : `啱咗 ${Math.round(r.score * 100)}%`), a.mode === 'self' || a.silent ? h('p', { class: 'en' }, t) : diffLine(r), !good && bad && !a.silent && a.mode === 'voice' ? h('p', { class: 'small' }, E.MISS_KIND[E.missKind(bad.w, bad.heard)].tip) : null));
    this.body.scrollTop = 1e5;
    if (!peek || !good) await this.say(t, { voice: this.vB });
    if (good) await this.w(sleep(600));
    else {
      let redo = false;
      await this.btn('下一句', { extra: again ? [h('button', { class: 'btn', onclick: () => { redo = true; this.foot.querySelector('.btn.main').click(); } }, '再讀一次')] : [] });
      if (redo) { this.body.lastChild.remove(); const x = await this.speakLine(target, { peek: true, again: false }); return { ...x, score: Math.max(r.score, x.score * 0.9), latency: a.latency, helped: true, text: x.text || r.text }; }
    }
    return { ...r, latency: a.latency, helped, skipped: !!a.silent };
  }

  // ---- 2 聽 ----
  async choose(q, opts, okIdx) {
    const order = opts.map((o, i) => [o, i]).sort(() => Math.random() - 0.5);
    return this.w(new Promise(res => {
      const bs = order.map(([o, i]) => h('button', { class: 'opt', onclick: async () => { bs.forEach((b, k) => { b.disabled = true; if (order[k][1] === okIdx) b.classList.add('yes'); else if (order[k][1] === i) b.classList.add('nope'); }); await sleep(i === okIdx ? 700 : 1500); res(i === okIdx); } }, o));
      this.foot.replaceChildren(); this.body.append(h('div', { class: 'stack' }, h('b', {}, q), h('div', { class: 'opts' }, ...bs)));
    }));
  }
  async listen() {
    const s = this.scene;
    await this.title('聽 · 先唔好睇字', `${s.who}（${s.role}）同一個同事傾偈`, '捉大意就得，唔使逐個字聽明。');
    const pa = h('div', { class: 'who' }, s.who), pb = h('div', { class: 'who b' }, '對方');
    const playAll = async rate => { for (const l of s.d) { pa.classList.toggle('on', l.by === 'A'); pb.classList.toggle('on', l.by === 'B'); await this.say(l.en, { voice: l.by === 'A' ? this.vA : this.vB, rate }); await this.w(sleep(180)); } pa.classList.remove('on'); pb.classList.remove('on'); };
    const stage = h('div', { class: 'duo' }, pa, pb);
    this.put(h('p', { class: 'kicker' }, '淨係聽'), stage); await playAll(this.rate);
    let ok = await this.choose(s.q.q, s.q.o, 0);
    if (!ok) { this.put(h('p', { class: 'kicker' }, '再聽一次，慢少少'), stage); await playAll(this.rate * 0.85); this.m.listen.push(0.4); } else this.m.listen.push(1);
    const lines = s.d.map(l => h('li', { class: l.by === 'B' ? 'b' : '' }, h('button', { onclick: () => S.speak(fill(l.en), { voice: l.by === 'A' ? this.vA : this.vB, rate: this.rate * 0.9 }) }, h('span', { class: 'en' }, fill(l.en)), h('small', {}, l.zh))));
    this.put(h('p', { class: 'kicker' }, '對返字，聽唔到嗰句撳一下再聽'), h('ul', { class: 'talk' }, ...lines)); await this.btn('明喇，試下快版');
    for (const l of s.d.slice().sort(() => Math.random() - 0.5)) {
      if (this.left() < 12) break;
      const others = s.d.filter(x => x !== l).sort(() => Math.random() - 0.5).slice(0, 2);
      const v = l.by === 'A' ? this.vA : this.vB, rate = Math.min(1.25, this.rate + 0.15);
      this.put(h('p', { class: 'kicker' }, '快版 · 佢講咩？'), h('button', { class: 'btn', onclick: () => S.speak(fill(l.en), { voice: v, rate }) }, icon('sound'), ' 再聽'));
      await this.say(l.en, { voice: v, rate });
      ok = await this.choose('揀返意思', [l.zh, ...others.map(x => x.zh)], 0); this.m.listen.push(ok ? 1 : 0);
    }
  }

  // ---- 3 跟讀 ----
  async shadow(list) {
    const t = today();
    const weakEx = Object.values(st.weak).filter(w => w.n > 0 && w.kind !== 'point' && w.last < t).sort((a, b) => b.n - a.n).slice(0, 2).map(w => w.ex);
    const lines = list || [...new Set([...weakEx, ...this.scene.d.filter(l => l.by === 'B').map(l => l.en), ...this.scene.r.map(r => r.m)].map(fill))];
    await this.title('跟讀', '第一次同佢一齊讀，第二次遮住字自己讀', '跟住佢嘅高低同停頓，唔好逐個字咬。');
    for (const [i, line] of lines.entries()) {
      if (i && this.left() < 15) break;
      const spans = []; let pos = 0;
      for (const w of line.split(' ')) { spans.push([pos, h('span', {}, w + ' ')]); pos += w.length + 1; }
      const p = h('p', { class: 'en big kara' }, ...spans.map(x => x[1]));
      this.foot.replaceChildren(); this.put(h('p', { class: 'kicker' }, weakEx.includes(line) && !list ? '上次讀甩過嘅句' : `第 ${i + 1} 句 · 一齊讀`), p);
      const onWord = k => { const n = spans.filter(x => x[0] <= k).length - 1; spans.forEach((x, j) => x[1].classList.toggle('lit', j <= n)); };
      await this.say(line, { voice: this.vB, rate: this.rate * 0.9 });
      await this.w(sleep(250)); await this.say(line, { voice: this.vB, onWord });
      this.body.firstChild.textContent = '輪到你，自己讀一次';
      if (this.tune.support < 2) p.classList.add('hide');
      const r = await this.speakLine(line, { hint: starter(line) });
      p.classList.remove('hide'); this.m.shadow.push(r.score);
      if (r.score < 0.7 && !r.skipped) this.m.bad.push({ en: line });
    }
    save();
  }

  // ---- 4 對話 ----
  bubble(cls, text, zh) { const b = h('li', { class: cls }, h('div', {}, h('span', { class: 'en' }, text), zh ? h('small', {}, zh) : null)); this.chat.append(b); this.body.scrollTop = 1e5; return b; }
  async talk() {
    const s = this.scene, r1 = this.round;
    await this.title(`對話 · 對手係 ${s.who}`, s.goal, r1 > 1 ? '今次提示少咗。講漏重點，佢會追問。' : '睇中文提示，用自己嘅字講。講漏重點，佢會追問。');
    await this.pass(1);
    if (this.left() > 100) { await this.title('同一場，再嚟一次', '今次快啲，冇中文提示', '第二次講通常順好多，呢個就係流暢度。'); await this.pass(2); }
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
      const pb = this.bubble('', hard ? '（聽）' : turn.p); await this.say(turn.p, { rate });
      if (hard) pb.querySelector('.en').textContent = turn.p;
      const cue = h('div', { class: 'cuebar' }, hard ? h('button', { class: 'link', onclick: e => { cue.dataset.used = 1; e.target.replaceWith(turn.cue); } }, '要提示') : h('span', {}, h('small', {}, '你要講：'), turn.cue), !hard && this.tune.support === 2 ? h('small', { class: 'en' }, starter(turn.m)) : null);
      let said = '', miss = turn.pts, first = null, helped = false, tries = 0;
      while (tries < 2) {
        this.body.append(cue); this.body.scrollTop = 1e5;
        const a = await this.ans({ maxWaitMs: Math.max(5000, wait), silenceMs: 1800 });
        cue.remove();
        if (a.silent) {
          if (helped) break;
          helped = true; this.bubble('', 'Take your time.'); await this.say('Take your time.');
          cue.append(h('small', { class: 'en' }, `開頭可以係：${starter(turn.m)}`)); continue;
        }
        if (a.latency != null && tries === 0) this.m.latency.push(a.latency);
        this.bubble('b', a.text); said += ' ' + a.alts.join(' '); first ??= a.text;
        miss = E.missingPoints(said, turn.pts, st.profile); tries++;
        if (!miss.length) break;
        if (tries < 2) { this.bubble('', miss[0].ask); await this.say(miss[0].ask, { rate }); }
      }
      if (cue.dataset.used) helped = true;
      const hit = (turn.pts.length - miss.length) / turn.pts.length, score = hit * (tries > 1 ? 0.85 : 1) * (helped ? 0.8 : 1);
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
        const tip = this.bubble('tip', fill(turn.m)); tip.firstChild.prepend(h('b', {}, miss.length ? '可以咁講' : '講到重點。對比下自然講法'));
        if (miss.length) await this.say(turn.m, { voice: this.vB });
        await this.btn('繼續', { extra: [h('button', { class: 'btn', onclick: () => S.speak(fill(turn.m), { voice: this.vB, rate: this.rate }) }, icon('sound'), ' 聽')] });
      }
    }
  }
  // 一口氣講：同一內容，時間越嚟越短
  async mono(sec, free) {
    if (st.prefs.input === 'type' || !S.canListen()) return false;
    const s = this.scene;
    this.put(h('p', { class: 'kicker' }, `${free ? '自由講' : '一口氣講'} · ${sec} 秒`), h('h2', {}, free ? free[0] : sec === 45 ? '將成件事由頭講一次俾朋友聽' : '再講一次，短啲快啲'), h('ul', { class: 'plain' }, ...(free ? free.slice(1) : s.r.map(r => r.cue)).map(x => h('li', {}, x))), h('p', { class: 'soft small' }, '唔使背，停咗就接住講。'));
    await this.btn('準備好');
    const a = await this.ans({ auto: true, maxWaitMs: 8000, silenceMs: 4000, maxMs: sec * 1000 });
    if (!a.text) return false;
    const n = E.tokens(a.text).length, wpm = Math.round(n / Math.max(5, a.dur / 1000) * 60);
    if (n >= 8) this.m.wpm.push(wpm);
    this.body.append(h('div', { class: 'result good', 'aria-live': 'polite' }, h('b', {}, `講咗 ${n} 個字，每分鐘 ${wpm} 字`), h('p', { class: 'en' }, a.text)));
    await this.btn('繼續'); return true;
  }

  // ---- 5 收結 ----
  async wrap() {
    const t = today(), m = this.m, perf = E.dayPerf(m), avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const before = E.levelOf(st.ability), firstToday = !st.days[t]?.rated, mid = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
    setAbility(perf != null && firstToday ? E.adjustAbility(st.ability, perf) : st.ability, { perf: perf != null && firstToday ? [...st.perf, +perf.toFixed(3)].slice(-14) : st.perf, lastWasNew: this.isNew });
    const p100 = a => (a.length ? Math.round(avg(a) * 100) : null), keep = Object.fromEntries(Object.entries({ talk: p100(m.talk), shadow: p100(m.shadow), listen: p100(m.listen) }).filter(x => x[1] != null));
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
      h('div', { class: 'stats' }, ...[['對話講中重點', pct(avg(m.talk))], ['跟讀', pct(avg(m.shadow))], ['反應', lat ? (lat / 1000).toFixed(1) + ' 秒' : '—']].map(([a, b]) => h('div', {}, h('span', { class: 'soft small' }, a), h('p', {}, h('b', { class: 'num' }, b))))),
      h('p', { class: 'soft small' }, !firstToday ? '今日已經計過程度，今次當加操。' : lv < before ? `調低少少去 L${lv}，等你練返順先。` : perf == null ? '' : perf > 0.82 ? '做得順，聽日會難少少。' : perf < 0.68 ? '今日偏難，聽日會多啲提示、講慢啲。' : '難度啱啱好，保持。'),
      bad.length ? h('section', { class: 'card' }, h('b', {}, '聽日會再溫呢幾句'), h('ul', { class: 'list flat' }, ...bad.map(b => h('li', {}, h('div', { class: 'grow' }, h('p', { class: 'en' }, b.en), b.zh ? h('p', { class: 'soft small' }, b.zh) : null))))) : null,
      this.quick ? null : h('section', { class: 'card' }, h('b', {}, '今日有冇句嘢想講但講唔出？'), h('label', { for: 'wz' }, '中文'), zh, h('label', { for: 'we' }, '英文'), en, add)));
    for (const b of bad) if (!b.zh) { const id = 'x:' + E.normalize(b.en).slice(0, 60), l = SCENES.flatMap(x => x.d).find(d => fill(d.en) === b.en); if (l && !st.cards[id]) putCard({ ...E.newCard(id, { en: l.en, zh: l.zh }, t), due: t + 1 }); }
    save();
    requestSync(0);
    await this.btn('收工');
  }
}

// 弱點頁「即刻練」：只跑跟讀
export async function drill(lines, exit) {
  const r = new Run({ pick: { scene: SCENES[0], round: 1, isNew: false }, exit });
  r.stages = ['shadow']; r.budget = { shadow: 4 }; r.total = 240; r.saved = true;
  r.shadow = Run.prototype.shadow.bind(r, lines);
  r.snap = () => {};
  r.start();
}
