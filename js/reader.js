// 短文同長聽力嘅畫面。全部用揀嘅，唔使開口；聽力都可以轉睇字。
import * as E from './engine.js';
import * as S from './speech.js';
import { SCENES } from './content.js';
import { wordCount } from './stories.js';
import { st, save, DEVICE } from './store.js';
import { requestSync } from './sync.js';
import { h, mount, toast } from './ui.js';
import { hearBtns, starBtn, tap } from './session.js';

const MAX_MIN = 20; // 開住個畫面走開咗，唔會計到成個鐘
const shuffle = a => a.map(x => [x, Math.random()]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
const chunkOf = id => { const [sc, k] = id.split(':'); return SCENES.find(s => s.id === sc)?.c[+k]; };

export function openStory(s, exit) {
  const listening = s.kind === 'listen', all = s.parts.flatMap(p => p.lines), total = s.parts.reduce((n, p) => n + p.qs.length, 0);
  const pair = listening ? S.pickPair(s.who.A.woman, st.prefs.voice) : [S.pickVoice('f', st.prefs.voice)];
  const voiceOf = l => (l.by === 'B' ? pair[1] : pair[0]);
  const rate = Math.max(0.6, E.tuning(st.ability, st.perf).rate + (+st.prefs.speed || 0));
  let right = 0, asked = 0, usedText = false, turn = 0, secs = 0, last = Date.now();

  const body = h('div', { class: 'body' }), foot = h('div', { class: 'foot' }), bar = h('i', { style: 'width:0' });
  mount(h('div', { class: 'run' }, h('header', {}, h('div', { class: 'row between' }, h('button', { class: 'link', onclick: () => leave() }, '離開'), h('span', { class: 'soft' }, `L${s.lv} · ${listening ? '長聽力' : '短文'}`)), h('div', { class: 'bar' }, bar)), body, foot));
  const put = (...kids) => { document.querySelector('.look')?.remove(); body.replaceChildren(...kids.flat().filter(Boolean)); body.scrollTop = 0; };
  const acts = (name, go, ...extra) => { const b = h('button', { class: 'btn main', onclick: go }, name); foot.replaceChildren(h('div', { class: 'acts' }, ...extra, b)); b.focus({ preventScroll: true }); };

  // ---- 播放：再撳就由頭播，舊嗰次即停 ----
  const hush = () => { turn++; S.stopSpeaking(); };
  async function playLines(lines, slow, onLine) {
    const me = ++turn;
    for (const l of lines) {
      if (me !== turn) return;
      onLine?.(l);
      const ok = await S.speak(l.en, { voice: voiceOf(l), rate: rate * (slow ? 0.8 : 1) });
      if (me !== turn) return;
      if (!ok && !S.listVoices().length) { onLine?.(null); return toast(listening ? '呢部機播唔到英文聲，可以撳「睇字」' : '呢部機播唔到英文聲'); }
      await new Promise(r => setTimeout(r, 220));
    }
    if (me === turn) onLine?.(null);
  }

  // ---- 時間、鍵盤、離開 ----
  const timer = setInterval(() => { const n = Date.now(); if (!document.hidden) secs += Math.min(2, (n - last) / 1000); last = n; }, 1000);
  const keys = e => { if (/^[1-3]$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) body.querySelectorAll('.opt:not(:disabled)')[+e.key - 1]?.click(); };
  document.addEventListener('keydown', keys);
  function minutes() {
    const add = Math.min(MAX_MIN, secs / 60); secs = 0;
    if (add < 0.05) return;
    const t = E.dayNo(), d = st.days[t] || { min: 0, done: false }, by = { ...(d.by || (d.min ? { old: d.min } : {})) };
    by[DEVICE] = +((by[DEVICE] || 0) + add).toFixed(2);
    const day = { ...d, by, t: Date.now() }; day.min = E.dayMin(day); if (day.min >= 5) day.done = true;
    st.days[t] = day;
  }
  function leave() { clearInterval(timer); document.removeEventListener('keydown', keys); hush(); minutes(); save(); requestSync(0); exit(); }

  // ---- 原文 ----
  const transcript = (lines, mark) => h('ul', { class: 'talk' }, ...lines.map(l => h('li', { class: l.by === 'B' ? 'b' : '' }, h('button', { class: l === mark ? 'mark' : '', onclick: () => playLines([l], true) }, h('span', { class: 'en' }, l.en), h('small', {}, l.zh)))));
  const passage = () => s.parts.map(p => {
    const zh = h('p', { class: 'soft', hidden: '' }, p.lines.map(l => l.zh).join(''));
    const b = h('button', { type: 'button', class: 'link', 'aria-expanded': 'false', onclick: () => { zh.hidden = !zh.hidden; b.textContent = zh.hidden ? '睇中文' : '收埋中文'; b.setAttribute('aria-expanded', String(!zh.hidden)); } }, '睇中文');
    return h('div', { class: 'para' }, h('p', { class: 'en' }, ...p.lines.flatMap(l => tap(l.en))), b, zh);
  });

  // ---- 流程 ----
  function intro() {
    put(h('div', { class: 'intro' }, h('p', { class: 'kicker' }, listening ? `${s.who.A.name}（${s.who.A.role}）同 ${s.who.B.name}（${s.who.B.role}）` : `大約 ${wordCount(s)} 個字`), h('h2', {}, s.title), h('p', {}, s.about),
      s.words.length ? h('section', { class: 'card' }, h('b', {}, '先識幾個字'), h('div', { class: 'words' }, ...s.words.map(w => h('span', { class: 'word' }, w.en, h('small', {}, w.zh))))) : null,
      h('p', { class: 'soft small' }, listening ? `分 ${s.parts.length} 段。每段先睇問題，再聽，之後先睇返字。唔使開口。` : '捉到大意就得，唔使逐個字識。撳個字可以查，唔使開口。')));
    acts('開始', () => (listening ? hear(0) : read()));
  }
  function read() {
    put(h('p', { class: 'kicker' }, '慢慢睇，睇完先答'), h('h2', {}, s.title), ...passage());
    acts('睇完，答問題', () => { hush(); quiz(s.parts.flatMap(p => p.qs), all, finish); }, ...hearBtns(slow => playLines(all, slow)));
  }
  function hear(i) {
    const p = s.parts[i], face = k => h('div', { class: `who ${k === 'B' ? 'b' : ''}` }, s.who[k].name), A = face('A'), B = face('B');
    const on = l => { A.classList.toggle('on', l?.by === 'A'); B.classList.toggle('on', l?.by === 'B'); };
    let ready = false;
    const text = h('div', { hidden: '' }, transcript(p.lines));
    const show = h('button', { class: 'link', onclick: () => { ready = usedText = true; text.hidden = false; show.remove(); } }, '而家唔方便聽？睇字');
    put(h('p', { class: 'kicker' }, `第 ${i + 1}／${s.parts.length} 段 · 帶住問題聽`), h('ul', { class: 'plain' }, ...p.qs.map(q => h('li', {}, h('b', {}, q.q)))), h('div', { class: 'duo' }, A, B), show, text);
    acts('答問題', () => { if (!ready) return toast('先撳「播放」聽一次'); hush(); quiz(p.qs, p.lines, () => check(i)); }, ...hearBtns(slow => { ready = true; playLines(p.lines, slow, on); }));
  }
  function quiz(qs, lines, next, i = 0) {
    if (i >= qs.length) return next();
    const q = qs[i], fb = h('div', { 'aria-live': 'polite' });
    const bs = shuffle(q.o.map((o, k) => [o, k === 0])).map(([o, ok]) => { const b = h('button', { class: 'opt', onclick: () => pick(b, ok) }, o); b.ok = ok; return b; });
    const pick = (b, ok) => {
      hush(); asked++; if (ok) right++;
      bar.style.width = `${Math.round(asked / total * 100)}%`;
      for (const x of bs) { x.disabled = true; if (x.ok) x.classList.add('yes'); } if (!ok) b.classList.add('nope');
      fb.replaceChildren(h('div', { class: `result ${ok ? 'good' : ''}` }, h('b', {}, ok ? '啱喇，答案喺呢句' : '差少少，答案喺呢句'), h('p', { class: 'en' }, ...tap(q.proof.en)), h('p', { class: 'soft small' }, q.proof.zh)));
      acts(i + 1 < qs.length ? '下一題' : '繼續', () => { hush(); quiz(qs, lines, next, i + 1); }, ...hearBtns(slow => playLines([q.proof], slow)));
      body.scrollTop = 1e5;
    };
    put(h('p', { class: 'kicker' }, `問題 ${asked + 1}／${total}`), h('h2', {}, q.q), h('div', { class: 'opts' }, ...bs), fb,
      listening ? null : h('details', {}, h('summary', {}, '睇返原文'), ...passage()));
    foot.replaceChildren(listening ? h('div', { class: 'acts' }, ...hearBtns(slow => playLines(lines, slow))) : h('p', { class: 'soft small' }, '揀一個答案。唔肯定可以睇返原文。'));
  }
  function check(i) {
    const more = i + 1 < s.parts.length;
    put(h('p', { class: 'kicker' }, '對返字，撳邊句就播邊句'), transcript(s.parts[i].lines));
    acts(more ? '下一段' : '睇結果', () => { hush(); if (more) hear(i + 1); else finish(); }, ...hearBtns(slow => playLines(s.parts[i].lines, slow)));
  }
  function finish() {
    const score = total ? right / total : 1, old = st.stories[s.id];
    st.stories[s.id] = { n: (old?.n || 0) + 1, last: E.dayNo(), score: +score.toFixed(2), best: Math.max(old?.best || 0, +score.toFixed(2)), ...(usedText ? { text: true } : {}), t: Date.now() };
    minutes(); save(); requestSync(0); bar.style.width = '100%';
    const seen = s.chunks.map(c => ({ ...c, c: chunkOf(c.id) })).filter(x => x.c);
    put(h('h2', {}, `做完喇，${total} 題啱 ${right} 題`), h('p', { class: 'soft' }, score === 1 ? '全部捉到重點。' : score >= 0.6 ? '大意捉到。過幾日再做一次會更加順。' : '呢篇偏難。隔一兩日再試，或者先做低一級。'),
      seen.length ? h('section', { class: 'card' }, h('b', {}, '今次撞返嘅語塊'), h('ul', { class: 'list flat' }, ...seen.map(x => h('li', {}, h('div', { class: 'grow' }, h('p', { class: 'en' }, x.c.en), h('p', { class: 'soft small' }, x.c.zh), h('p', { class: 'en small' }, x.line.en)), st.cards[x.id] ? h('span', { class: 'tag' }, '學過') : starBtn(x.line.en, x.line.zh))))) : null);
    acts('完成', leave);
  }
  intro();
}
