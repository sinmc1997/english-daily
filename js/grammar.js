// 對話後糾錯：全部係寫死嘅規則，喺瀏覽器入面行，唔上網、唔使 AI、唔使 token。
// 原則：寧願漏，唔好冤枉。每條規則只認好窄、差唔多一定錯嘅寫法；有第二個可能就唔出聲。
// 做唔到嘅：字詞用得啱唔啱、冠詞、眾數、介詞、長句結構、語氣。搵唔到錯 ≠ 句子完全正確。

export const KINDS = {
  neg:   { name: '否定', rank: 1 },
  tense: { name: '時態', rank: 2 },
  be:    { name: 'be 動詞', rank: 3 },
  order: { name: '語序', rank: 4 },
  agree: { name: '動詞形式', rank: 5 },
};

// ---------- 動詞表 ----------
const IRR = Object.fromEntries(`be was been;go went gone;come came come;eat ate eaten;buy bought bought;see saw seen;meet met met;do did done;make made made;take took taken;leave left left;lose lost lost;get got got;forget forgot forgotten;break broke broken;fall fell fallen;send sent sent;tell told told;give gave given;have had had;know knew known;think thought thought;say said said;speak spoke spoken;write wrote written;find found found;feel felt felt;understand understood understood;bring brought brought;pay paid paid;sleep slept slept;drink drank drunk;drive drove driven;teach taught taught;sell sold sold;spend spent spent;wear wore worn;choose chose chosen;begin began begun;keep kept kept;hear heard heard;catch caught caught;wake woke woken`
  .split(';').map(x => { const [b, p, pp] = x.split(' '); return [b, [p, pp]]; }));
const REG = 'work call want need like finish start stay live ask talk walk wait help play visit cook order book arrive miss try use show open close check change move watch look listen love enjoy learn study travel agree cancel reply join fix hope explain receive return plan believe remember seem sound'.split(' ');
const DOUBLE = { plan: 'plann', travel: 'travell', cancel: 'cancell', get: 'gett', forget: 'forgett', begin: 'beginn' };
const BASE = new Set([...Object.keys(IRR), ...REG].filter(v => v !== 'be'));
const y = v => /[^aeiou]y$/.test(v);
const past = v => IRR[v]?.[0] || (v === 'show' ? 'showed' : y(v) ? v.slice(0, -1) + 'ied' : /e$/.test(v) ? v + 'd' : (DOUBLE[v] || v) + 'ed');
const part = v => IRR[v]?.[1] || past(v);
const third = v => v === 'have' ? 'has' : y(v) ? v.slice(0, -1) + 'ies' : /(s|x|ch|sh|o)$/.test(v) ? v + 'es' : v + 's';
const ing = v => /[^e]e$/.test(v) && v !== 'be' ? v.slice(0, -1) + 'ing' : (DOUBLE[v] || v) + 'ing';
const back = f => new Map([...BASE].map(v => [f(v), v]));
const S3 = back(third), ING = back(ing), PART = back(part), PAST = back(past);
const IRRPAST = new Map([...PAST].filter(([, v]) => IRR[v])), IRRPART = new Map([...PART].filter(([p, v]) => IRR[v] && !BASE.has(p)));
const NOUNISH = new Set('work need plan call visit order change talk hope play study book help show look love drink walk use move check return reply start finish sleep wait'.split(' '));
// 講具體動作嘅字：配 yesterday 用現在式先敢話錯（know、think、need 唔入）
const ACTION = new Set('go come eat buy meet make take leave lose get break send tell give sleep drink drive spend bring pay work call finish start stay walk wait play visit cook arrive watch talk join order'.split(' '));

const set = s => new Set(s.split(' '));
const SUBJ = set('i he she we they'), PRON = set('i he she we they you it');
const ADJ = set('happy busy late hungry thirsty sick sad angry afraid sorry nervous tired hot cold wrong sure glad available ready new');
const ADJ2 = new Set([...ADJ, ...'good bad nice expensive cheap big small difficult easy dangerous important beautiful delicious slow fast noisy dirty clean heavy'.split(' ')]);
const NEEDBE = set('late busy happy sick hungry thirsty tired angry afraid available nervous difficult expensive dangerous');
const MODAL = set("will can could should must would may might can't won't couldn't shouldn't wouldn't"), BE = set('am is are was were');
const AUX = new Set([...MODAL, ...BE, ...set("do does did don't doesn't didn't have has had haven't hasn't hadn't isn't aren't wasn't weren't let")]);
const OPEN = set('and but because so if that when while then yes yeah no ok okay well actually sorry yesterday today tomorrow now sometimes maybe think although though');
const CUT = set('and but because that which who if when while where what so before after until since than or although though whether why how');
const WH = set('what where when why who whom whose which how');
const HABIT = set('usually always every often still now never sometimes normally generally');
const NOTPAST = set('from about since for of until till like than as before after the by due in on to with');
const JOBS = set('designer engineer modeller modeler supervisor worker salesperson student manager teacher nurse architect accountant clerk driver');
const BARE = { dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", couldnt: "couldn't", havent: "haven't", hasnt: "hasn't", im: "i'm", ive: "i've", youre: "you're", youve: "you've", theyre: "they're", theyve: "they've", weve: "we've", cannot: "can't" };
const TAIL = { "'m": 'am', "'re": 'are', "'ve": 'have', "'ll": 'will', "'s": "'s", "'d": "'d" };

// 拆字：I'm → i ＋ am（同一個位置），方便規則睇
function read(text) {
  const out = [];
  for (const m of String(text).matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*|\d+(?:[:.,]\d+)*|[.!?;:,()\n—–]|\.{3}/g)) {
    const from = m.index, to = from + m[0].length; let w = m[0].toLowerCase().replace(/’/g, "'");
    if (/^[^a-z0-9]/.test(w)) { out.push({ w, p: true, from, to }); continue; }
    w = BARE[w] || w;
    const c = w.match(/^(i|you|he|she|it|we|they|there)('m|'re|'ve|'ll|'s|'d)$/);
    if (c) out.push({ w: c[1], from, to, short: true }, { w: TAIL[c[2]], from, to, short: true }); else out.push({ w, from, to });
  }
  return out;
}
const I = p => (p === 'i' ? 'I' : p), be = (p, old) => (old ? (p === 'we' || p === 'they' || p === 'you' ? 'were' : 'was') : p === 'i' ? 'am' : p === 'we' || p === 'they' || p === 'you' ? 'are' : 'is');
const isBe = (p, old) => (old ? `${I(p)} ${be(p, old)}` : { i: "I'm", he: "he's", she: "she's", it: "it's", we: "we're", they: "they're", you: "you're" }[p]);
const third1 = p => p === 'he' || p === 'she' || p === 'it';
const cap = s => s[0].toUpperCase() + s.slice(1);

// 搵錯。voice = 由收音認字嚟：冇標點、字尾 s／ed 又成日收漏，所以嗰啲規則唔用
export function findErrors(text, { voice = false, job = '', name = '' } = {}) {
  const T = read(text), out = [], n = T.length;
  const w = i => (T[i] && !T[i].p ? T[i].w : ''), edge = i => !T[i] || !!T[i].p;
  const add = (rule, kind, a, b, fix, why) => out.push({ rule, kind, from: T[a].from, to: T[b].to, wrong: String(text).slice(T[a].from, T[b].to), fix: T[a].from === 0 || /[.!?]\s*$/.test(String(text).slice(0, T[a].from)) ? cap(fix) : fix, why });
  const sentence = i => { let a = i, b = i; const stop = j => !T[j] || /^[.!?\n]$/.test(T[j].w) && T[j].p; while (!stop(a - 1)) a--; while (!stop(b + 1)) b++; return [a, b, T[b + 1]?.w || '']; };
  const words = (a, b) => T.slice(a, b + 1).filter(t => !t.p).map(t => t.w);
  // 代名詞真係做緊主語：句首，或者跟住連接詞
  const start = i => {
    if (edge(i - 1) || (markLen(i - 2) === 2 && edge(i - 3)) || w(i - 1) === 'ago') return true; if (!OPEN.has(w(i - 1))) return false;
    return w(i - 1) !== 'and' || !AUX.has(w(sentence(i)[0])) && !WH.has(w(sentence(i)[0]));
  };
  const markLen = i => (w(i) === 'yesterday' ? 1 : w(i) === 'last' && /^(night|week|month|year|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.test(w(i + 1)) ? 2 : 0);
  const clause = i => {
    let a = i, b = i; while (!edge(a - 1) && !CUT.has(w(a - 1))) a--; while (!edge(b + 1) && !CUT.has(w(b + 1))) b++;
    if (T[a - 1]?.w === ',') for (const k of [1, 2]) if (markLen(a - 1 - k) === k && edge(a - 2 - k)) a -= k + 1; // Yesterday, I …
    return [a, b];
  };
  // 呢個分句有冇講明係過去；strict = 時間字一定要喺頭或者尾
  const pastTime = (i, strict) => {
    const [a, b] = clause(i);
    for (let j = a; j <= b; j++) {
      const k = markLen(j);
      if (k && !NOTPAST.has(w(j - 1)) && (!strict || j === a || j + k - 1 === b)) return true;
      if (w(j) === 'ago' && j === b && j - 2 > i && !NOTPAST.has(w(j - 3))) return true;
    }
    return false;
  };
  const pastWord = x => IRRPAST.has(x) || IRRPART.has(x) || (/ed$/.test(x) && x.length > 4 && !/^(need|speed|indeed|agreed)$/.test(x));
  // 分句入面除咗 skip 呢幾個字，冇第二個動詞或者主語，先敢改時態
  const alone = (i, skip) => { const [a, b] = clause(i); for (let j = a; j <= b; j++) if (!T[j].p && !skip.includes(j) && (SUBJ.has(w(j)) || AUX.has(w(j)) || w(j) === "'s" || pastWord(w(j)) || HABIT.has(w(j)) || WH.has(w(j)))) return false; return true; };
  const doNot = (p, i) => (pastTime(i) ? "didn't" : third1(p) ? "doesn't" : "don't");

  for (let i = 0; i < n; i++) {
    const x = w(i), a = w(i + 1), b = w(i + 2), c = w(i + 3); if (!x) continue;
    const subj = SUBJ.has(x) || ((x === 'you' || x === 'it') && start(i)), prev = w(i - 1);

    // ===== 否定 =====
    if (subj && !AUX.has(prev) && (a === 'no' || a === 'not') && BASE.has(b)) add('no-verb', 'neg', i, i + 2, a === 'not' && w(clause(i)[1]) === 'yet' ? `${I(x)} ${third1(x) ? "hasn't" : "haven't"} ${part(b)}` : `${I(x)} ${doNot(x, i)} ${b}`, `英文唔可以淨係用 ${a} 否定動詞。要加 don't／doesn't；講過去就用 didn't，後面動詞用返原形。`);
    else if (subj && !AUX.has(prev) && (a === 'no' || a === 'not') && b === 'can') add('no-can', 'neg', i, i + 2, `${I(x)} can't`, '「唔可以、唔識」係 can\'t，not 要擺喺 can 後面。');
    else if (subj && !AUX.has(prev) && a === 'not' && (ADJ.has(b) || ING.has(b)) && start(i)) add('not-be', 'be', i, i + 2, `${isBe(x, pastTime(i))} not ${b}`, `${b} 前面要有 be 動詞（am／is／are），not 擺喺 be 後面。`);
    else if (edge(i - 1) && x === 'no' && /^(have|know|want|understand)$/.test(a)) add('no-verb', 'neg', i, i + 1, `I ${pastTime(i) ? "didn't" : "don't"} ${a}`, '「冇、唔」喺動詞前面唔係用 no，要講 I don\'t …；講過去就用 didn\'t。');
    if (/^(my|your|our|his|her)$/.test(x) && edge(i - 1) && a && !AUX.has(a) && !BASE.has(a) && !/^(no|not|one)$/.test(a) && b === 'no' && BASE.has(c) && (c === 'work' || !NOUNISH.has(c))) add('no-verb', 'neg', i, i + 3, `${x} ${a} ${pastTime(i) ? "didn't" : /[^s]s$/.test(a) ? "don't" : "doesn't"} ${c}`, '英文唔可以淨係用 no 否定動詞，要用 don\'t／doesn\'t；講過去就用 didn\'t。');
    if (/^(don't|doesn't|didn't)$/.test(x)) {
      const v = IRRPAST.get(a) || IRRPART.get(a) || (x === "doesn't" || x === "didn't" ? S3.get(a) : a === 'has' ? 'have' : null) || (a === 'been' ? 'be' : null);
      if (v && v !== a) add('dont-form', 'neg', i, i + 1, `${x} ${v}`, `${x} 後面嘅動詞一定用原形，過去或者第三身已經由 ${x} 表達咗。`);
      else if (NEEDBE.has(a) || a === 'sure') { const p = PRON.has(prev) ? prev : ''; if (p) add('dont-adj', 'neg', i - 1, i + 1, `${x === "didn't" ? `${I(p)} ${be(p, true)}n't` : `${isBe(p)} not`} ${a}`, `${a} 係形容詞，否定要用 be 動詞加 not，唔係用 ${x}。`); }
      else if (/^(can|could|will|must)$/.test(a) && PRON.has(prev)) add('dont-can', 'neg', i, i + 1, a === 'will' ? "won't" : a === 'must' ? "mustn't" : a + "n't".replace(a === 'can' ? /^n/ : /^$/, ''), `${a} 自己識做否定，唔使再加 ${x}。`);
      if (x === "don't" && (prev === 'he' || prev === 'she' || (prev === 'it' && start(i - 1))) && !voice) add('dont-agree', 'agree', i - 1, i, `${prev} doesn't`, '主語係 he／she／it，要用 doesn\'t。');
      if (x === "doesn't" && /^(i|we|they)$/.test(prev)) add('dont-agree', 'agree', i - 1, i, `${I(prev)} don't`, '主語係 I／we／they，要用 don\'t。');
    }
    // Did you went、Does he works
    if (/^(do|does|did|didn't|don't|doesn't)$/.test(x) && PRON.has(a) && (IRRPAST.get(b) || (x === 'does' && third1(a) && S3.get(b)))) { const v = IRRPAST.get(b) || S3.get(b); if (v !== b) add('did-form', 'tense', i, i + 2, `${x} ${I(a)} ${v}`, `前面有咗 ${x}，後面動詞用返原形。`); }

    // ===== 時態 =====
    if (subj && start(i) && !T[i].short && !AUX.has(prev)) {
      if (ACTION.has(a) && !(voice && !IRR[a]) && pastTime(i, true) && alone(i, [i, i + 1])) add('past', 'tense', i + 1, i + 1, past(a), `句入面有過去嘅時間（例如 yesterday、last week），動詞要用過去式：${a} → ${past(a)}。`);
      else if (a === 'have' && /^(a|an|no|lunch|dinner|breakfast|some|many|two|three)$/.test(b) && pastTime(i, true) && alone(i, [i, i + 1])) add('past', 'tense', i + 1, i + 1, 'had', '句入面有過去嘅時間，have 要變 had。');
    }
    if (/^(do|does)$/.test(x) && PRON.has(a) && (ACTION.has(b) || b === 'do') && pastTime(i, true) && alone(i, [i, i + 1]) && (edge(i - 1) || WH.has(prev))) add('past', 'tense', i, i, 'did', '問過去嘅事用 did，後面動詞用原形。');
    if (subj && start(i) && (BE.has(a) && !/^(was|were)$/.test(a) || a === "'s")) {
      const k = /^(not|very|so|too|really)$/.test(b) ? i + 3 : i + 2, z = w(k);
      if (((ADJ2.has(z) && !/^(sorry|afraid|glad|sure|happy|new)$/.test(z)) || ING.has(z) || (a !== "'s" && k === i + 2 && /^(in|at)$/.test(z))) && z !== 'going' && pastTime(i, true) && alone(i, [i, i + 1])) add('past-be', 'tense', i, i + 1, `${I(x)} ${be(x, true)}`, '講過去嘅狀態，am／is 要變 was，are 要變 were。');
    }
    if (subj && !AUX.has(prev)) {
      const neg = /^(haven't|hasn't)$/.test(a), adv = /^(already|just|never|ever|not|also)$/.test(b), k = adv ? i + 3 : i + 2, v = w(k);
      if (neg || a === 'have' || a === 'has') {
        // I haven't finish、I have already eat
        if (BASE.has(v) && part(v) !== v && v !== 'have' && (neg || adv || T[i].short || v === 'finish') && (adv || !NOUNISH.has(v) || v === 'finish') && !(voice && !IRR[v]) && !(adv && b === 'not' && NOUNISH.has(v))) add('perfect', 'tense', i + 1, k, `${a}${adv ? ' ' + b : ''} ${part(v)}`, `${neg ? a : 'have／has'} 後面講「做咗未」，動詞要用完成式：${v} → ${part(v)}。`);
        // I have finished it yesterday
        else if (PART.has(v) && v !== 'got' && b !== 'never' && b !== 'ever' && start(i) && pastTime(i, true) && alone(i, [i, i + 1, k])) { const q = PART.get(v), no = neg || b === 'not'; add('perfect-past', 'tense', i, k, `${I(x)} ${no ? "didn't " + q : past(q)}`, '有講明幾時（例如 yesterday），就用過去式，唔用 have ＋ 完成式。'); }
      }
      // I will went、he can speaks、I can to go
      if (MODAL.has(a)) {
        const m = b === 'not' ? i + 3 : i + 2, z = w(m), v2 = IRRPAST.get(z) || (S3.has(z) && !voice ? S3.get(z) : null) || ING.get(z) || (voice || !/ed$/.test(z) ? null : PAST.get(z));
        if (v2 && v2 !== z) add('modal-form', 'tense', i + 1, m, `${a}${b === 'not' ? ' not' : ''} ${v2}`, `${a} 後面嘅動詞一定用原形。`);
        else if (z === 'to' && start(i) && BASE.has(w(m + 1))) add('modal-to', 'tense', i + 1, m + 1, `${a} ${w(m + 1)}`, `${a} 後面直接跟動詞，唔使加 to。`);
        else if (NEEDBE.has(z)) add('modal-be', 'be', i + 1, m, `${a}${b === 'not' ? ' not' : ''} be ${z}`, `${z} 係形容詞，${a} 後面要加 be。`);
      }
    }
    if (SUBJ.has(x) && a === 'already' && /^(finish|send|tell)$/.test(b) && !AUX.has(prev) && c !== 'at' && !(voice && b === 'finish')) add('perfect', 'tense', i, i + 2, `${I(x)}${third1(x) ? "'s" : "'ve"} already ${part(b)}`, `「已經做咗」用 have／has ＋ 完成式：${b} → ${part(b)}。`);
    if (PRON.has(x) && /^(want|need|wants|needs)$/.test(a) && /^(go|buy|eat|know|see|ask|learn|make|take|get|tell|send|meet|speak|find)$/.test(b)) add('want-to', 'agree', i + 1, i + 2, `${a} to ${b}`, `${a} 後面跟另一個動詞，中間要有 to。`);
    if (x === 'to' && /^(went|bought|ate|came|took|gave|told|knew|spoke|wrote|forgot|did)$/.test(a)) add('to-past', 'tense', i, i + 1, `to ${IRRPAST.get(a)}`, 'to 後面用動詞原形，唔用過去式。');

    // ===== be 動詞 =====
    if (subj && (BE.has(a) || a === "'s") && (SUBJ.has(x) || x === 'you')) {
      const k = /^(not|also|really|still|totally|very)$/.test(b) ? i + 3 : i + 2, v = w(k);
      if (/^(agree|go|know|understand|want|need|think|work|forget|hope|believe|remember|speak|eat|buy|have|finish|come)$/.test(v) && !(a === "'s" && /^(work|need|hope)$/.test(v)) && !AUX.has(prev) && !(voice && v === 'finish')) {
        const old = /^wa?s|^were/.test(a) || pastTime(i), no = b === 'not', plain = no ? `${I(x)} ${old ? "didn't" : third1(x) ? "doesn't" : "don't"} ${v}` : `${I(x)} ${old ? past(v) : third1(x) ? third(v) : v}`;
        add('be-verb', 'be', i, k, /^(go|work|eat|buy|speak)$/.test(v) ? `${plain}（或者 ${old ? `${I(x)} ${be(x, true)}` : isBe(x)}${no ? ' not' : ''} ${ing(v)}）` : plain, `${v} 本身係動詞，前面唔使再加 am／is／are。想講「做緊」先用 be ＋ -ing。`);
      }
    }
    if (SUBJ.has(x) && start(i)) {
      const k = /^(very|so|too|really)$/.test(a) ? i + 2 : i + 1, z = w(k), nx = w(k + 1), old = pastTime(i);
      if ((k > i + 1 ? ADJ2 : ADJ).has(z) && !BASE.has(nx) && !AUX.has(nx) && !PRON.has(nx) && !(z === 'tired' && /^(of|quickly|easily)$/.test(nx)) && !(z === 'late' && /^(last|at|in|this)$/.test(nx)) && !(z === 'ready' && /^(the|my|our)$/.test(nx))) add('miss-be', 'be', i, k, `${isBe(x, old)} ${k > i + 1 ? a + ' ' : ''}${z}`, `廣東話「我好攰」唔使動詞，但英文形容詞前面一定要有 am／is／are。`);
      else if (a === 'interested' && b === 'in') add('miss-be', 'be', i, i + 1, `${isBe(x, old)} interested`, '「有興趣」係 be interested in，前面要有 am／is／are。');
      else if (/^(he|she)$/.test(x) && /^(my|your|our)$/.test(a) && b) add('miss-be', 'be', i, i + 1, `${isBe(x, old)} ${a}`, '「佢係…」要有 be 動詞：He\'s my …');
      else if (x === 'i' && a && a === String(name).toLowerCase()) add('miss-be', 'be', i, i + 1, `I'm ${cap(a)}`, '「我係…」要有 be 動詞：I\'m …');
      else if (a === 'at' && b === 'home') add('miss-be', 'be', i, i + 2, `${isBe(x, old)} at home`, '「喺邊度」前面都要有 am／is／are。');
      else if (ING.has(a)) add('miss-be', 'be', i, i + 1, `${isBe(x, old)} ${a}`, '「做緊」係 be ＋ -ing，淨係得 -ing 唔夠。');
      else if ((a === 'a' || a === 'an') && b && !voice) add('miss-be', 'be', i, i + 1, `${isBe(x, old)} ${a}`, '講「我係…」要有 be 動詞：I\'m a …');
    }
    if (/^(the|my|your|our|his|her|this)$/.test(x) && (edge(i - 1) || /^(but|because)$/.test(prev)) && b === 'very' && ADJ2.has(c) && /^[a-z]{3,}$/.test(a) && !AUX.has(a) && !BASE.has(a) && !pastWord(a) && !/(s|ing)$/.test(a) && !/^(not|one|now)$/.test(a)) add('miss-be', 'be', i, i + 3, `${x} ${a} ${pastTime(i) ? 'was' : 'is'} very ${c}`, '「好食、好貴」呢類形容詞前面要有 is／are。');
    if (x === 'it' && start(i) && a === 'very' && ADJ2.has(b)) add('miss-be', 'be', i, i + 2, `${isBe('it', pastTime(i))} very ${b}`, '形容詞前面一定要有 is／was。');
    if (/^(the|my|our|your|his|her)$/.test(x) && edge(i - 1) && a && !AUX.has(a) && b === 'is' && ADJ2.has(w(i + (/^(very|so|too|not)$/.test(c) ? 4 : 3))) && pastTime(i, true) && alone(i, [i + 2])) add('past-be', 'tense', i + 2, i + 2, 'was', '講過去嘅狀態，is 要變 was。');
    if (x === 'my' && a === 'name' && b && b === String(name).toLowerCase()) add('miss-be', 'be', i, i + 2, `my name is ${cap(b)}`, '「我個名叫…」要有 is：My name is …');
    if (x === 'here' && edge(i - 1) && a === 'have' && b === 'many') add('there-have', 'be', i, i + 1, 'there are', '「有」一樣嘢喺度，英文係 there is／there are，唔用 have。');
    if (x === 'there' && /^(have|has)$/.test(a) && !T[i].short && (edge(i - 1) || OPEN.has(prev)) && /^(a|an|many|some|no|two|three|four|five|lots|several|any)$/.test(b)) { const one = /^(a|an)$/.test(b), old = pastTime(i); add('there-have', 'be', i, i + 1, old ? `there ${one ? 'was' : 'were'}` : `there ${one ? 'is' : 'are'}`, '「有」一樣嘢喺度，英文係 there is／there are，唔用 have。'); }
    if (PRON.has(x) && !/^(and|or|nor)$/.test(prev)) {
      const bad = { i: /^(is|are)$/, he: /^(am|are)$/, she: /^(am|are)$/, we: /^(is|am|was)$/, they: /^(is|am|was)$/ }[x] || (x === 'you' && edge(i - 1) ? /^(is|am|was)$/ : x === 'it' && edge(i - 1) ? /^(am|are)$/ : null);
      if (bad?.test(a)) add('be-agree', 'be', i, i + 1, `${I(x)} ${be(x, a === 'was')}`, 'I 配 am，he／she／it 配 is，we／you／they 配 are。');
    }

    // ===== 主語同動詞 =====
    if (x === 'he' || x === 'she' || (x === 'it' && (edge(i - 1) || /^(but|because|if)$/.test(prev)))) {
      const adv = /^(always|usually|often|also|never|really)$/.test(a), v = adv ? b : a, [s0] = sentence(i);
      const near = [1, 2, 3].some(k => AUX.has(w(i - k))), wish = words(s0, i).some(q => /^(suggest|recommend|insist|request|demand|prefer|important|essential|necessary|better|rather|should|asked?|did|do|does)/.test(q));
      const ok = x === 'it' ? /^(need|work|look|take|sound|have|go|make|seem)$/.test(v) : BASE.has(v);
      if (ok && !near && !wish && !/^(and|or|nor|than)$/.test(prev) && !(voice && !/^(have|do|go)$/.test(v)) && !pastTime(i) && !WH.has(w(s0))) add('third-s', 'agree', i, i + (adv ? 2 : 1), `${x}${adv ? ' ' + a : ''} ${third(v)}`, `主語係 he／she／it，現在式動詞要加 s：${v} → ${third(v)}。`);
    }
    if (/^(i|we|they)$/.test(x) && S3.has(a) && !(voice && !/^(has|does|goes)$/.test(a))) add('extra-s', 'agree', i, i + 1, `${I(x)} ${S3.get(a)}`, '主語係 I／we／they，動詞唔使加 s。');

    // ===== 語序 =====
    if (PRON.has(x) && start(i)) {
      const k = markLen(i + 1) || (/^(today|tomorrow)$/.test(a) ? 1 : a === 'every' && /^(day|week|month|year|night|morning)$/.test(b) ? 2 : a === 'next' && /^(week|month|year)$/.test(b) ? 2 : 0);
      const v = w(i + 1 + k), old = markLen(i + 1) > 0, no = /^(no|not)$/.test(v), v2 = no ? w(i + 2 + k) : v;
      if (k && (no ? BASE.has(v2) : BASE.has(v) || PAST.has(v) || S3.has(v) || AUX.has(v))) { const time = words(i + 1, i + k).join(' '); add('time-order', 'order', i, i + 1 + k + (no ? 1 : 0), `${time} ${I(x)} ${no ? (old ? "didn't " : third1(x) ? "doesn't " : "don't ") + v2 : old && BASE.has(v) ? past(v) : v}`, `廣東話講「我${a === 'yesterday' ? '尋日' : '聽日／每日'}去」，英文時間要擺句頭或者句尾，唔好夾喺主語同動詞中間。`); }
      const q = a === 'also' ? i + 2 : i + 1, vv = w(q + 1);
      if (w(q) === 'very' && /^(like|want|enjoy|love|need|hope|agree|miss|appreciate|understand|hate)$/.test(vv)) add('very-verb', 'order', q, q + 1, `really ${vv}`, `very 唔可以直接擺喺動詞前面。「好鍾意」講 really like，或者 like it very much。`);
    }
    if (WH.has(x) && edge(i - 1)) { // Where you go? / Why you late?
      const [, e, end] = sentence(i), lead = x === 'how' && /^(much|long|often)$/.test(a) || x === 'what' && a === 'time' ? 2 : 1, p = w(i + lead), v = w(i + lead + 1), all = words(i, e);
      const asked = end === '?' || ((x === 'why' || lead === 2) && all.length <= 6 && e === n - 1 && !end);
      const rest = T.slice(i + lead + 2, e + 1);
      if (/^(what|where|when|why|how)$/.test(x) && PRON.has(p) && asked && !rest.some(t => t.p || AUX.has(t.w)) && !T[i + lead].short) {
        const base = BASE.has(v) ? v : third1(p) ? S3.get(v) : null, head = words(i, i + lead - 1).join(' ');
        if (base) add('question', 'order', i, i + lead + 1, `${head} ${pastTime(i) ? 'did' : third1(p) ? 'does' : 'do'} ${I(p)} ${base}`, '問問題要將 do／does／did 擺喺主語前面。');
        else if (MODAL.has(v) || BE.has(v)) add('question', 'order', i, i + lead + 1, `${head} ${v} ${I(p)}`, `問問題要將 ${v} 調去主語前面。`);
        else if (NEEDBE.has(v)) add('question', 'be', i, i + lead + 1, `${head} ${be(p)} ${I(p)} ${v}`, '形容詞要有 be 動詞；問問題就將 be 擺喺主語前面。');
      }
    }
    // Can you tell me where is the toilet
    if (/^(know|wonder|remember)$/.test(x) || (x === 'me' && /^(tell|show)$/.test(prev))) {
      const lead = /^(where|when|why)$/.test(a) ? 1 : (a === 'how' && b === 'much') || (a === 'what' && b === 'time') ? 2 : 0, v = w(i + lead + 1), s = w(i + lead + 2), nn = w(i + lead + 3), e = sentence(i)[1], q = words(i + 1, i + lead).join(' ');
      if (lead && PRON.has(s) && /^(is|are|was|were|can|will|should)$/.test(v)) add('embedded', 'order', i + 1, i + lead + 2, `${q} ${I(s)} ${v}`, '問題夾喺句子入面（I don\'t know…、Can you tell me…），次序用返普通句：主語先，動詞後。');
      else if (lead && /^(is|are)$/.test(v) && /^(the|my|your|our|his|her)$/.test(s) && nn && i + lead + 3 === e && !/(est|best|problem|right)$/.test(nn)) add('embedded', 'order', i + 1, e, `${q} ${s} ${nn} ${v}`, '問題夾喺句子入面（I don\'t know…、Can you tell me…），次序用返普通句：主語先，is／are 擺最後。');
    }
    // 句尾得返「designer is」
    if ((JOBS.has(x) || x === String(job).toLowerCase().split(' ').pop()) && /^(is|am|are)$/.test(a) && edge(i + 2)) { const [s0] = sentence(i); if (!words(s0, i).some(q => WH.has(q) || /^(the|as|than|if|whether|a|an|my|our|your|this|that|think|yes)$/.test(q))) add('be-last', 'order', i, i + 1, `I'm ${/^[aeiou]/.test(x) ? 'an' : 'a'} ${x}`, 'be 動詞要擺喺中間：主語 ＋ am／is ＋ 職業。'); }
    if (/^(although|though)$/.test(x) && edge(i - 1)) { const [, e] = sentence(i); for (let j = i + 2; j < e; j++) if (w(j) === 'but' && !/^(nothing|anything|all|everyone|no|none|anyone)$/.test(w(j - 1)) && PRON.has(w(j + 1))) { add('although-but', 'order', j, j, '（刪走 but）', '廣東話「雖然…但係」係一對，英文用咗 although 就唔使再用 but。'); break; } }
  }
  // 同一個位只留最重要嗰條
  const kept = [];
  for (const e of out.sort((p, q) => KINDS[p.kind].rank - KINDS[q.kind].rank || p.from - q.from)) if (!kept.some(k => e.from < k.to && k.from < e.to)) kept.push(e);
  return kept;
}

// 收音有幾個估法：個個估法都有同一個錯，先當真係講錯
export function checkAnswer({ text = '', alts = [], mode = 'type' }, opts = {}) {
  const voice = mode === 'voice', errs = findErrors(text, { ...opts, voice });
  if (!voice) return errs;
  const others = alts.filter(t => t && t !== text).map(t => new Set(findErrors(t, { ...opts, voice }).map(e => e.rule)));
  return errs.filter(e => others.every(s => s.has(e.rule)));
}

// 成段對話揀最重要嘅一至兩個（唔同規則），再按句子歸組。list：[{ text, errs, … }]
export function pickTop(list, max = 2) {
  const all = list.flatMap((x, i) => x.errs.map(e => ({ e, i }))).sort((a, b) => KINDS[a.e.kind].rank - KINDS[b.e.kind].rank || a.i - b.i), top = [];
  for (const x of all) if (top.length < max && !top.some(t => t.e.rule === x.e.rule)) top.push(x);
  return [...new Set(top.map(x => x.i))].sort((a, b) => a - b).map(i => ({ ...list[i], errs: top.filter(x => x.i === i).map(x => x.e).sort((a, b) => a.from - b.from) }));
}
// 改完再答：講返嗰啲錯仲喺唔喺度
export const stillWrong = (old, now) => old.filter(o => now.some(e => e.rule === o.rule));
