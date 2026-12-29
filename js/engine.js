// 學習引擎：全部係純計算（唔掂畫面、唔用網絡），所以可以離線測試。

// ---------- 文字統一 ----------
const ONES = { zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19 };
const TENS = { twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90 };
const PAIRS = [
  ['i am','im'],['i will','ill'],['i would','id'],['i have','ive'],['it is','its'],['that is','thats'],['what is','whats'],['there is','theres'],
  ['we are','were'],['you are','youre'],['they are','theyre'],['we have','weve'],['we will','well'],['you will','youll'],
  ['do not','dont'],['does not','doesnt'],['did not','didnt'],['is not','isnt'],['are not','arent'],['was not','wasnt'],['were not','werent'],
  ['can not','cant'],['cannot','cant'],['could not','couldnt'],['will not','wont'],['would not','wouldnt'],['should not','shouldnt'],['have not','havent'],['has not','hasnt'],['had not','hadnt'],
  ['lets','lets'],['let us','lets'],['gonna','going to'],['wanna','want to'],['per cent','percent'],['all right','alright'],['a m','am'],['p m','pm'],['wi fi','wifi'],['e mail','email'],
];
const SPELL = { millimeters:'millimetres', millimeter:'millimetre', mm:'millimetres', meters:'metres', meter:'metre', color:'colour', apologize:'apologise', apologized:'apologised', realized:'realised', realize:'realise', organized:'organised', neighbor:'neighbour', neighbors:'neighbours', favorite:'favourite', okay:'ok', center:'centre', gray:'grey', traveling:'travelling', specialized:'specialised' };
const NEG = 'not|dont|doesnt|didnt|isnt|arent|wasnt|werent|cant|couldnt|wont|wouldnt|shouldnt|havent|hasnt|hadnt';

function wordsToNumbers(tokens) {
  const out = [];
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (t in ONES || t in TENS) {
      let n = 0;
      if (t in TENS) {
        n = TENS[t]; i++;
        if (i < tokens.length && ONES[tokens[i]] > 0 && ONES[tokens[i]] < 10) { n += ONES[tokens[i]]; i++; }
      } else { n = ONES[t]; i++; }
      if (tokens[i] === 'hundred') {
        n *= 100; i++;
        let j = tokens[i] === 'and' ? i + 1 : i;
        if (tokens[j] in TENS) { n += TENS[tokens[j]]; i = j + 1; if (ONES[tokens[i]] > 0 && ONES[tokens[i]] < 10) { n += ONES[tokens[i]]; i++; } }
        else if (tokens[j] in ONES) { n += ONES[tokens[j]]; i = j + 1; }
      }
      out.push(String(n));
    } else { out.push(t); i++; }
  }
  return out;
}

export function normalize(text) {
  let s = String(text || '').toLowerCase()
    .replace(/[’‘`']/g, '').replace(/(\d),(\d{3})/g, '$1$2').replace(/%/g, ' percent ')
    .replace(/(\d)([a-z])/g, '$1 $2').replace(/[^a-z0-9]+/g, ' ').trim();
  s = ` ${s} `;
  for (const [a, b] of PAIRS) s = s.split(` ${a} `).join(` ${b} `);
  const toks = s.trim().split(/\s+/).filter(Boolean).map(t => SPELL[t] || t);
  return wordsToNumbers(toks).join(' ');
}
export const tokens = t => { const n = normalize(t); return n ? n.split(' ') : []; };

// ---------- 逐字比對（跟讀評分） ----------
const SAME = [['to','2','too'],['their','there','theyre'],['for','4'],['your','youre'],['its','it'],['ok','okay'],['were','where'],['by','bye','buy'],['right','write'],['metre','metres']];
const same = (a, b) => a === b || SAME.some(g => g.includes(a) && g.includes(b));

export function align(target, heard) {
  const a = tokens(target), b = tokens(heard);
  const n = a.length, m = b.length;
  const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    d[i][j] = Math.min(d[i-1][j-1] + (same(a[i-1], b[j-1]) ? 0 : 1), d[i-1][j] + 1, d[i][j-1] + 1);
  const words = [];
  let i = n, j = m;
  while (i > 0) {
    if (j > 0 && d[i][j] === d[i-1][j-1] + (same(a[i-1], b[j-1]) ? 0 : 1)) {
      const ok = same(a[i-1], b[j-1]);
      words.unshift({ w: a[i-1], ok, heard: ok ? null : b[j-1] }); i--; j--;
    } else if (d[i][j] === d[i-1][j] + 1) { words.unshift({ w: a[i-1], ok: false, heard: null }); i--; }
    else j--;
  }
  const good = words.filter(x => x.ok).length;
  return { words, show: original(target, words), score: n ? good / n : 0 };
}

// 比對用嘅係統一咗嘅字（ill、10），顯示要用返原句串法（I'll、ten）
function original(target, words) {
  const src = String(target).trim().split(/\s+/).filter(x => /[a-z0-9]/i.test(x)), out = [];
  let i = 0, p = 0;
  while (i < src.length) {
    let hit = 0;
    for (let k = 1; k <= 5 && i + k <= src.length && !hit; k++) {
      const t = tokens(src.slice(i, i + k).join(' '));
      if (t.length && t.every((x, j) => words[p + j]?.w === x)) { const seg = words.slice(p, p + t.length); out.push({ t: src.slice(i, i + k).join(' '), ok: seg.every(x => x.ok), heard: seg.filter(x => !x.ok && x.heard).map(x => x.heard).join(' ') || null }); p += t.length; i += k; hit = 1; }
    }
    if (!hit) return words.map(x => ({ t: x.w, ok: x.ok, heard: x.heard }));
  }
  return out;
}

// 聽寫有幾個估法，揀最貼近目標嗰個（唔會因為辨識器揀錯而冤枉用戶）
export function bestAlign(target, alts) {
  const list = (Array.isArray(alts) ? alts : [alts]).filter(Boolean);
  let best = { ...align(target, ''), text: '' };
  for (const t of list) { const r = align(target, t); if (!best.text || r.score > best.score) best = { ...r, text: t }; }
  return best;
}

// 廣東話母語者常見嘅五類甩漏
const SMALL = new Set(['a','an','the','is','are','was','were','to','of','in','on','at','for','and','it','its','im','do','does','be','that']);
export const MISS_KIND = {
  ending: { name: '尾音甩咗（-s、-ed、-t）', tip: '廣東話冇字尾 s 同 ed，所以好易食咗。讀到個字尾時刻意停半拍，將個 s／d／t 送出嚟。' },
  th:     { name: 'th 音', tip: '條脷輕輕伸出少少，擺喺上下排牙中間再吹氣。think 唔係 fink，this 唔係 dis。' },
  lnr:    { name: 'l／n／r 分唔開', tip: 'l：脷尖頂住上排牙後面。n：同一個位，但係用鼻出聲。r：脷唔掂任何嘢，嘴圓少少。' },
  vw:     { name: 'v／w 分唔開', tip: 'v：上排牙輕咬下唇，有震。w：兩片唇圓起，唔掂牙。' },
  small:  { name: '漏咗細字（a、the、is、to）', tip: '呢啲字英文讀得好輕好快，但唔可以冇咗。將佢黐住下一個字一齊讀。' },
  word:   { name: '成個字讀唔清', tip: '拆開音節慢慢讀三次，再放返入句。', hearName: '成個字聽唔到', hear: '慢速再聽一次，留意個字邊度讀得最重，再估係咩字。' },
  spell:  { name: '串錯字', tip: '聽得啱，只係串錯。將個字慢慢打一次就記得。' },
};
Object.assign(MISS_KIND.ending, { hearName: '字尾聽漏咗（-s、-ed、-t）', hear: '字尾讀得好輕，聽漏好正常。用文法幫手估：講過去多數有 ed，多過一個多數有 s。' });
Object.assign(MISS_KIND.small, { hearName: '細字聽漏咗（a、the、is、to）', hear: '呢啲字讀得又輕又快，會黐住前後個字。聽唔到就諗下文法上應該有邊個。' });
// 只差一個字母，而打嗰個又唔係真字 = 串錯，唔當唔識
function oneOff(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
export const isTypo = (w, typed, known) => !!typed && w.length >= 4 && !known.has(typed) && !/\d/.test(typed) && !(/[sdt]$/.test(w) && w.slice(0, -1) === typed) && oneOff(w, typed);
// 將串錯嘅字改返，先至睇講冇講到重點；fixed 係改咗邊啲
export function fixTypos(text, known, vocab) {
  const list = [...new Set((vocab.toLowerCase().match(/[a-z'’]+/g) || []).map(w => w.replace(/['’]/g, '')))], fixed = [];
  const out = String(text).replace(/[A-Za-z'’]{3,}/g, w => { const n = w.toLowerCase().replace(/['’]/g, ''); if (known.has(n)) return w; const hit = list.find(v => isTypo(v, n, known)); if (hit) fixed.push(hit); return hit || w; });
  return { text: out, fixed };
}
// 聽寫提示：2 = 每個字畀頭一個字母，1 = 淨係有幾多個字母，0 = 得字數
export function skeleton(t, support) {
  const ws = String(t).split(/\s+/).filter(w => /[a-z0-9]/i.test(w));
  return support ? ws.map(w => { const c = w.replace(/[^a-z0-9]/gi, ''); return (support > 1 ? c[0] : '_') + '_'.repeat(c.length - 1); }).join(' ') : `${ws.length} 個字`;
}
// 填空行：啱咗嘅字留低，提示過嘅字現出嚟，其餘係空格
export const bones = (show, shown, support) => show.map((w, i) => w.ok ? { text: w.t, state: 'ok' } : shown.has(i) ? { text: w.t, state: 'hint' } : { text: support ? skeleton(w.t, support) : '____', state: 'gap' });
// 兩句中文似唔似（0–1），揀錯選項用
export function alike(a, b) {
  const g = s => { const t = s.replace(/[^\p{L}\p{N}]/gu, ''), o = new Set(); for (let i = 0; i < t.length - 1; i++) o.add(t.slice(i, i + 2)); return o; };
  const A = g(a), B = g(b); let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.max(1, Math.min(A.size, B.size));
}
export const wrongLines = (lines, l) => lines.filter(x => x !== l && alike(x.zh, l.zh) < 0.3);
export function missKind(w, heard) {
  if (!heard) return SMALL.has(w) ? 'small' : 'word';
  const stem = (x, y) => x.length > y.length && x.startsWith(y) && /^(s|es|ed|d|t|ing|ly)$/.test(x.slice(y.length));
  if (stem(w, heard) || stem(heard, w)) return 'ending';
  if (w.includes('th') && [w.replace('th','f'), w.replace('th','d'), w.replace('th','t'), w.replace('th','s')].includes(heard)) return 'th';
  const f = x => x.replace(/[lnr]+/g, '~');
  if (/[lnr]/.test(w) && f(w) === f(heard)) return 'lnr';
  const g = x => x.replace(/[vw]/g, '~');
  if (/[vw]/.test(w) && g(w) === g(heard)) return 'vw';
  if (SMALL.has(w)) return 'small';
  return 'word';
}

// ---------- 對話重點判斷（唔使 AI） ----------
export function fill(text, profile = {}) {
  if (/^[aeiou]/i.test(profile.job || '')) text = String(text).replaceAll('a {job}', 'an {job}');
  return String(text).replaceAll('{name}', profile.name || 'Kit').replaceAll('{job}', profile.job || 'BIM modeller');
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function keywordRegex(alts, profile) {
  const parts = fill(alts, profile).split('/').map(x => x.trim()).filter(Boolean).map(k => {
    if (k === '#') return '(?!1\\b)\\d+';
    const star = k.endsWith('*');
    const n = normalize(star ? k.slice(0, -1) : k);
    if (!n) return null;
    if (n === 'not') return `(?:${NEG})`;
    if (n === 'would') return '(?:would|id|youd|theyd|wed|wouldnt)';
    if (n === 'will') return '(?:will|ill|youll|itll|theyll|well)';
    return esc(n) + (star ? '\\w*' : '');
  }).filter(Boolean);
  return new RegExp(`(?:^|\\s)(?:${parts.join('|')})(?=\\s|$)`);
}
// said 可以係幾次回答加埋；返回未講到嘅重點
export function missingPoints(said, points, profile) {
  const n = normalize(said);
  return points.filter(p => !keywordRegex(p.kw, profile).test(n));
}

// ---------- 課程解析 ----------
export function parseContent(src) {
  const scenes = [];
  let s = null;
  const cut = x => x.split('|').map(y => y.trim());
  src.split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) return;
    const bad = m => { throw new Error(`課程第 ${idx + 1} 行：${m}：${line.slice(0, 60)}`); };
    if (line.startsWith('# ')) {
      const [id, lv, theme, title, goal, who, role] = cut(line.slice(2));
      if (!role) bad('標題要有 7 格');
      s = { id, lv: +lv, theme, title, goal, who, role, d: [], q: null, c: [], r: [], t: null };
      scenes.push(s); return;
    }
    if (!s) bad('未有標題');
    const k = line[0], body = line.slice(2);
    if (k === 'D') {
      const m = body.match(/^([AB]): (.+)$/); if (!m) bad('對白格式');
      const [en, zh] = cut(m[2]); if (!zh) bad('對白冇中文');
      s.d.push({ by: m[1], en, zh });
    } else if (k === 'Q') { const [q, ...o] = cut(body); if (o.length !== 3) bad('問題要三個選項'); s.q = { q, o }; }
    else if (k === 'C') { const [en, zh, ex, exZh] = cut(body); if (!exZh) bad('語塊要四格'); s.c.push({ en, zh, ex, exZh }); }
    else if (k === 'R' || k === 'T') {
      const [p, cue, pts, m] = cut(body); if (!m) bad('對話要四格');
      const turn = { p, cue, m, pts: pts.split(';;').map(x => { const [kw, ask] = x.split('=>').map(y => y.trim()); if (!ask) bad('重點冇追問'); return { kw, ask }; }) };
      if (k === 'R') s.r.push(turn); else s.t = turn;
    } else bad('唔識呢種行');
  });
  return scenes;
}

// ---------- 日期 ----------
export const dayNo = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);

// ---------- 間隔重複 ----------
export const MASTER_DAYS = 21;
export const newCard = (id, data, today) => ({ id, ...data, s: 0, ease: 1, due: today, last: null, reps: 0, lapses: 0 });
export const isMastered = c => c.s >= MASTER_DAYS;
export function gradeFrom(score, latencyMs, helped) {
  if (score < 0.6) return 'again';
  if (helped || score < 0.85 || latencyMs > 6000) return 'hard';
  if (score >= 0.95 && latencyMs != null && latencyMs < 2500) return 'easy';
  return 'good';
}
export function review(card, grade, today) {
  const c = { ...card };
  if (c.last === today && c.reps > 0 && grade !== 'again') return c; // 同一日再練，唔可以靠撳多幾次拉長間隔
  const elapsed = c.last == null ? 0 : today - c.last;
  if (grade === 'again') {
    c.s = Math.max(1, c.s * 0.3); if (c.reps > 0) c.lapses++; c.ease = Math.max(0.7, c.ease - 0.1);
  } else if (c.reps === 0 || c.s === 0) c.s = { hard: 1, good: 2, easy: 4 }[grade];
  else {
    const g = { hard: 1.25, good: 2.2, easy: 3 }[grade] * c.ease;
    const waited = Math.min(1.5, Math.max(0.3, elapsed / c.s)); // 過咗期都記得，代表記得更穩
    c.s = Math.min(365, c.s * (1 + (Math.max(1.1, g) - 1) * waited));
    if (grade === 'easy') c.ease = Math.min(1.3, c.ease + 0.05);
    if (grade === 'hard') c.ease = Math.max(0.7, c.ease - 0.05);
  }
  c.reps++; c.last = today; c.due = today + Math.max(1, Math.round(c.s));
  return c;
}
export function dueCards(cards, today) {
  return Object.values(cards).filter(c => c.due <= today)
    .sort((a, b) => (today - b.due) / Math.max(1, b.s) - (today - a.due) / Math.max(1, a.s) || a.s - b.s);
}

// ---------- 分級 ----------
export const LEVELS = [
  null,
  { name: '生存對話', can: '介紹自己、叫嘢食、聽唔明識得請人再講' },
  { name: '日常應對', can: '交代遲到、退貨、約人食飯、處理行李唔見咗' },
  { name: '工作溝通', can: '報告問題、講進度、形容病徵、推介一套劇' },
  { name: '解釋同商量', can: '同人傾條件、爭取時間、由頭到尾講一件事' },
  { name: '說服同爭論', can: '企硬立場、拆解反對、見工用故事答問題' },
  { name: '深度自由表達', can: '應付尖銳問題、調解爭執、講內心想法' },
];
export const levelOf = a => Math.max(1, Math.min(6, Math.floor(a)));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// 每日表現 0–1：對話佔最重，因為目標係同人傾偈
export function dayPerf(m) {
  const parts = [];
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  if (m.recall?.length) parts.push([0.2, avg(m.recall)]);
  if (m.listen?.length) parts.push([0.15, avg(m.listen)]);
  if (m.shadow?.length) parts.push([0.2, avg(m.shadow)]);
  if (m.dict?.length) parts.push([0.25, avg(m.dict)]);
  if (m.talk?.length) {
    const hit = avg(m.talk);
    const lat = (m.latency || []).slice().sort((a, b) => a - b);
    const mid = lat.length ? lat[Math.floor(lat.length / 2)] : null;
    const speed = mid == null ? 1 : clamp(1 - (mid - 1500) / 6500, 0, 1);
    parts.push([0.45, hit * (0.7 + 0.3 * speed)]); // 講中先計速度
  }
  if (!parts.length) return null;
  const w = parts.reduce((x, p) => x + p[0], 0);
  return parts.reduce((x, p) => x + p[0] * p[1], 0) / w;
}
export const adjustAbility = (a, perf) => perf == null ? a : clamp(a + clamp((perf - 0.75) * 0.5, -0.1, 0.12), 1, 6.99);

// 即時支援程度：最近三日太順就收起提示，太難就畀多啲
export function tuning(ability, recent = []) {
  const lv = levelOf(ability), frac = ability - lv;
  const r = recent.slice(-3);
  const avg = r.length ? r.reduce((x, y) => x + y, 0) / r.length : 0.75;
  const support = avg < 0.6 ? 2 : avg > 0.88 ? 0 : 1;
  return {
    support,
    rate: +clamp(0.78 + 0.05 * (lv - 1) + 0.04 * frac + (support === 0 ? 0.05 : support === 2 ? -0.08 : 0), 0.7, 1.1).toFixed(2),
    answerMs: Math.round(clamp(12000 - 1000 * (lv - 1) + (support === 2 ? 3000 : support === 0 ? -1500 : 0), 6000, 15000)),
  };
}

// ---------- 揀今日情境 ----------
const GAPS = [0, 2, 7, 21, 45];
export function pickScene(scenes, st, today) {
  const hist = st.scenes || {};
  const lv = levelOf(st.ability), frac = st.ability - lv;
  const likes = st.profile?.themes || [];
  const due = scenes.filter(s => hist[s.id] && today - hist[s.id].last >= GAPS[Math.min(hist[s.id].round, 4)] && Math.abs(s.lv - lv) <= 1)
    .sort((a, b) => hist[a.id].score - hist[b.id].score || hist[a.id].last - hist[b.id].last);
  const fresh = scenes.filter(s => !hist[s.id]);
  const rank = s => Math.abs(s.lv - (frac >= 0.6 ? lv + 0.6 : lv)) * 10 + (s.lv < lv ? 3 : 0) - (likes.includes(s.theme) ? 4 : 0);
  const nextNew = fresh.sort((a, b) => rank(a) - rank(b) || a.lv - b.lv)[0];
  const newOk = nextNew && Math.abs(nextNew.lv - lv) <= 1;
  if (due.length && (st.lastWasNew || !newOk)) return { scene: due[0], round: hist[due[0].id].round + 1, isNew: false };
  if (newOk) return { scene: nextNew, round: 1, isNew: true };
  const old = scenes.filter(s => hist[s.id]).sort((a, b) => Math.abs(a.lv - lv) - Math.abs(b.lv - lv) || hist[a.id].last - hist[b.id].last)[0];
  if (old) return { scene: old, round: hist[old.id].round + 1, isNew: false };
  return { scene: nextNew || scenes[0], round: 1, isNew: true };
}

// ---------- 20 分鐘分配（分鐘） ----------
export const STAGES = ['recall', 'listen', 'shadow', 'dict', 'talk', 'wrap'];
// mode：type = 聽＋打字，唔使開口；speak = 加埋開口講
export function plan(pains = [], quick = false, mode = 'speak') {
  if (mode === 'type') {
    if (quick) return { recall: 1.5, listen: 3, wrap: 0.5 };
    const p = { recall: 3, listen: 5, dict: 5, talk: 5, wrap: 2 };
    if (pains.includes('listen')) { p.listen++; p.talk--; }
    if (pains.includes('slow')) { p.talk++; p.dict--; }
    if (pains.includes('words')) { p.recall++; p.dict--; }
    return p;
  }
  if (quick) return { recall: 1.5, listen: 0, shadow: 0, talk: 3, wrap: 0.5 };
  const p = { recall: 3, listen: 4, shadow: 4, talk: 7, wrap: 2 };
  if (pains.includes('listen')) { p.listen++; p.shadow--; }
  if (pains.includes('pron')) { p.shadow++; p.listen--; }
  if (pains.includes('slow')) { p.talk++; p[p.listen >= p.shadow ? 'listen' : 'shadow']--; }
  if (pains.includes('words')) { p.recall++; p[p.listen >= p.shadow ? 'listen' : 'shadow']--; }
  return p;
}

// 課程中途轉模式：做咗嘅段唔郁，總時間不變，淨係重排之後嘅段。跟讀同聽寫對調，其他段兩種模式都做得
const TWIN = { shadow: 'dict', dict: 'shadow' };
export function replan(stages, budget, idx, spent, next) {
  const now = stages[idx], past = stages.slice(0, idx), cur = !next[now] && next[TWIN[now]] ? TWIN[now] : now;
  const b = Object.fromEntries([...past.map(s => [s, budget[s]]), [cur, budget[now]]]);
  const later = STAGES.filter(s => next[s] > 0 && s !== cur && !past.includes(s) && STAGES.indexOf(s) > STAGES.indexOf(now));
  if (!next[cur] && later.length > 1) b[cur] = Math.min(b[cur], Math.max(0.25, spent)); // 新模式冇呢段：做完手頭嗰題就過
  const sum = o => Object.values(o).reduce((x, y) => x + y, 0), rest = sum(budget) - sum(b), w = later.reduce((n, s) => n + next[s], 0);
  for (const s of later) b[s] = next[s] * rest / w;
  return { stages: [...past, cur, ...later], budget: b };
}

// ---------- 連續日數（每連續 7 日儲一張補假，最多兩張） ----------
export function streak(days, today) {
  const done = Object.keys(days).map(Number).filter(d => days[d].done && d <= today).sort((a, b) => a - b);
  let n = 0, best = 0, freeze = 0, prev = null, used = [];
  const step = d => {
    if (prev != null) {
      const gap = d - prev - 1;
      if (gap > 0) { if (gap <= freeze) { freeze -= gap; for (let k = 1; k <= gap; k++) used.push(prev + k); } else { n = 0; freeze = 0; } }
    }
  };
  for (const d of done) { step(d); n++; prev = d; if (n % 7 === 0) freeze = Math.min(2, freeze + 1); best = Math.max(best, n); }
  if (prev != null && prev < today) { // 今日未做唔算斷
    const gap = today - prev - 1;
    if (gap > freeze) { n = 0; freeze = 0; } else if (gap > 0) { freeze -= gap; for (let k = 1; k <= gap; k++) used.push(prev + k); }
  }
  return { n, best, freeze, used };
}

// ---------- 起始診斷（上落樓梯式） ----------
export function placementNext(log, start = 2) {
  // log: [{lv, ok}]，每級一題聽、一題講；兩題都過先上，全部唔過先落
  const by = {};
  for (const x of log) (by[x.lv] ||= []).push(x.ok);
  let lv = start;
  const seen = new Set();
  for (;;) {
    const r = by[lv];
    if (!r || r.length < 2) return { lv, kind: r ? 'say' : 'listen' };
    seen.add(lv);
    const pass = r.filter(Boolean).length;
    if (pass === 2) { if (lv === 6 || seen.has(lv + 1)) return { done: true, ability: lv === 6 ? 6.2 : lv + 0.6 }; lv++; }
    else if (pass === 1) return { done: true, ability: lv + 0.1 };
    else { if (lv === 1) return { done: true, ability: 1 }; if (seen.has(lv - 1)) return { done: true, ability: lv - 1 + 0.6 }; lv--; }
  }
}

// ---------- 兩部機合併紀錄 ----------
// 規則：同一樣嘢以最新改動為準（t = 毫秒時間）；每日分鐘按部機分開記再加埋；刪除留低記號，唔會翻生。
// 次序調轉、重複合併，結果都一樣（測試有核對）。
export function canon(v) {
  if (Array.isArray(v)) return `[${v.map(x => canon(x === undefined ? null : x)).join()}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join()}}`;
  return JSON.stringify(v);
}
function newest(x, y, ...keys) {
  if (x == null) return y; if (y == null) return x;
  for (const k of keys) { const a = x[k] ?? -1, b = y[k] ?? -1; if (a !== b) return b > a ? y : x; }
  return canon(y) > canon(x) ? y : x;
}
const mix = (x, y, pick) => { const o = { ...x }; for (const k in y || {}) o[k] = k in o ? pick(o[k], y[k]) : y[k]; return o; };
export const dayMin = d => +Object.values(d.by || { old: d.min || 0 }).reduce((a, b) => a + b, 0).toFixed(1);
function mergeDay(x, y) {
  const by = mix(x.by || { old: x.min || 0 }, y.by || { old: y.min || 0 }, Math.max), o = { ...newest(x, y, 't', 'min'), by };
  if (x.done || y.done) o.done = true; if (x.rated || y.rated) o.rated = true;
  const sc = [...new Set([...(x.sc || []), ...(y.sc || [])])].sort(); if (sc.length) o.sc = sc;
  o.min = dayMin(o); return o;
}
export function mergeState(a, b) {
  const top = newest({ t: a.abAt || 0, ability: a.ability, perf: a.perf, lastWasNew: a.lastWasNew }, { t: b.abAt || 0, ability: b.ability, perf: b.perf, lastWasNew: b.lastWasNew }, 't');
  const ses = newest({ t: a.sesAt || 0, s: a.session || null }, { t: b.sesAt || 0, s: b.session || null }, 't');
  return {
    v: 1, abAt: top.t, ability: top.ability, perf: top.perf || [], lastWasNew: !!top.lastWasNew,
    topLevel: Math.max(a.topLevel || 1, b.topLevel || 1), sesAt: ses.t, session: ses.s,
    profile: newest(a.profile, b.profile, 'at') || null,
    cards: mix(a.cards, b.cards, (x, y) => newest(x, y, 't', 'last', 'reps')),
    scenes: mix(a.scenes, b.scenes, (x, y) => newest(x, y, 'round', 'last')),
    days: Object.fromEntries(Object.entries(mix(a.days, b.days, mergeDay)).map(([k, d]) => [k, mergeDay(d, d)])),
    weak: mix(a.weak, b.weak, (x, y) => newest(x, y, 't', 'last', 'n')),
  };
}
