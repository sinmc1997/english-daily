// 進度摘要：由紀錄計出一段短文字，畀用戶自己貼去 Claude。純計算，唔用網絡，唔用 AI。
// 私隱做法係「准先寫」：文字只可以嚟自課程本身，其餘淨係數字。
// 名、職業、自己加嘅句子、部機代號、同步密碼都唔會入去。
import { LEVELS, MISS_KIND, isMastered, levelOf, streak, tokens } from './engine.js';

const WIN = 14; // 近 14 日同之前 14 日比
const SKILLS = [['聽力', 'listen', '%'], ['聽寫', 'dict', '%'], ['對話中重點', 'talk', '%'], ['跟讀', 'shadow', '%'], ['反應', 'lat', ' 秒'], ['一口氣講', 'wpm', ' 字／分']];
const isNum = x => typeof x === 'number' && Number.isFinite(x);
const date = d => new Date(d * 86400000).toISOString().slice(0, 10);
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;

// course：{ scenes, words, themes, pains, goals }，即係 content.js 嗰啲
export function progressSummary(st, today, course) {
  const { scenes, words, themes, pains, goals } = course, p = st.profile || {};
  const days = Object.entries(st.days || {}).map(([d, x]) => [+d, x]).filter(([d]) => d <= today).sort((a, b) => a[0] - b[0]);
  const within = (from, to) => days.filter(([d]) => d > today - from && d <= today - to);
  const mins = ds => Math.round(ds.reduce((n, [, x]) => n + (isNum(x.min) ? x.min : 0), 0));
  const active = ds => ds.filter(([, x]) => x.min > 0 || x.done).length;
  const out = ['看進度', '以下係我「每日英語」網站計出嚟嘅學習摘要。請用廣東話分析我嘅強項、弱項，再畀最多三個下一步。樣本少就講明唔肯定。', ''];
  const add = (name, text) => out.push(`${name}：${text}`);

  add('日期', date(today));
  const lv = levelOf(st.ability || 1), old = within(56, 28).map(x => x[1].ab).filter(isNum).at(-1);
  add('程度', `L${(st.ability || 1).toFixed(1)}（${LEVELS[lv].name}，最高 L6）${old ? `，約四星期前 L${old.toFixed(1)}` : ''}`);
  const names = (keys, map) => (keys || []).filter(k => Object.hasOwn(map, k)).map(k => map[k]).join('、');
  add('練法', p.mode === 'speak' ? '加埋開口講' : '聽＋打字');
  if (goals[p.goal]) add('目標', goals[p.goal]);
  if (names(p.themes, themes)) add('想應付', names(p.themes, themes));
  if (names(p.pains, pains)) add('自覺最煩', names(p.pains, pains));

  const s = streak(st.days || {}, today), wk = within(7, 0), before = within(14, 7);
  add('練習量', `近 7 日 ${active(wk)} 日共 ${mins(wk)} 分鐘；再之前 7 日 ${active(before)} 日共 ${mins(before)} 分鐘；連續 ${s.n} 日，最長 ${s.best} 日；累積 ${mins(days)} 分鐘`);

  out.push('', `能力（近 ${WIN} 日平均，對比之前 ${WIN} 日；括號係有分數嘅日數）`);
  const vals = (ds, k) => ds.map(([, x]) => x[k]).filter(v => isNum(v) && (k !== 'lat' || v > 0));
  const show = (a, k, unit) => (k === 'lat' ? (avg(a) / 1000).toFixed(1) : Math.round(avg(a))) + unit;
  let any = false;
  for (const [name, k, unit] of SKILLS) {
    const a = vals(within(WIN, 0), k), b = vals(within(WIN * 2, WIN), k);
    if (!a.length && !b.length) continue;
    any = true;
    out.push(`- ${name}：${a.length ? `${show(a, k, unit)}（${a.length} 日）` : '近期冇練'}${b.length ? `，之前 ${show(b, k, unit)}（${b.length} 日）` : ''}`);
  }
  if (!any) out.push('- 未有分數');

  // 弱點：課程有嘅字先寫得出，同名、職業一樣嘅字會略過
  const mine = new Set([...tokens(p.name), ...tokens(p.job)]), safe = w => typeof w === 'string' && words.has(w) && !mine.has(w);
  const weak = Object.entries(st.weak || {}).filter(([, w]) => w.n > 0), sum = ws => ws.reduce((n, w) => n + w.n, 0);
  const kinds = Object.keys(MISS_KIND).map(k => [k, weak.map(x => x[1]).filter(w => w.kind === k)]).filter(x => x[1].length).sort((a, b) => sum(b[1]) - sum(a[1]));
  out.push('', '未改好嘅弱點（次數；做啱會自動減）');
  for (const [k, ws] of kinds) {
    const eg = ws.filter(w => safe(w.w)).sort((a, b) => b.n - a.n).slice(0, 5).map(w => w.w + (safe(w.heard) ? `→${w.heard}` : ''));
    out.push(`- ${(p.mode !== 'speak' && MISS_KIND[k].hearName) || MISS_KIND[k].name}：${sum(ws)} 次${eg.length ? `，例如 ${eg.join('、')}` : ''}`);
  }
  const turn = (id, i) => { const x = scenes.find(y => y.id === id); return x && [...x.r, x.t][+i] ? { title: x.title, cue: [...x.r, x.t][+i].cue } : null; };
  const points = weak.filter(([k]) => k.startsWith('p:')).sort((a, b) => b[1].n - a[1].n).map(([k]) => turn(...k.split(':').slice(1))).filter(Boolean);
  if (points.length) out.push(`- 對話漏重點：${points.length} 處，例如 ${points.slice(0, 3).map(x => `「${x.title}」${x.cue}`).join('；')}`);
  if (!kinds.length && !points.length) out.push('- 未有紀錄');

  const cards = Object.values(st.cards || {}).filter(c => !c.del), lines = new Set(scenes.flatMap(x => x.d.map(l => l.en)));
  const phrase = c => { // 由課程搵返原文；搵唔到就唔寫
    const [a, b, i] = String(c.id).split(':');
    if (a === 'm') { const x = turn(b, i); return x && `「${x.title}」${x.cue}`; }
    if (a === 'x') return lines.has(c.en) && !/[{}]/.test(c.en) ? c.en : null;
    return scenes.find(x => x.id === a)?.c[+b]?.en || null;
  };
  const hard = cards.filter(c => c.lapses > 0).sort((a, b) => b.lapses - a.lapses || a.s - b.s).map(c => [phrase(c), c.lapses]).filter(x => x[0]).slice(0, 5);
  const got = cards.filter(isMastered).length;
  out.push('');
  add('語塊', `已掌握 ${got} 句，學緊 ${cards.length - got} 句，今日到期 ${cards.filter(c => c.due <= today).length} 句，自己加 ${cards.filter(c => c.mine).length} 句`);
  if (hard.length) add('成日唔記得', hard.map(([t, n]) => `${t}（${n} 次）`).join('、'));

  const done = scenes.filter(x => st.scenes?.[x.id]);
  add('情境', `做過 ${done.length}／${scenes.length} 個${done.length ? `（${LEVELS.map((_, i) => [i, done.filter(x => x.lv === i).length]).filter(x => x[1]).map(([i, n]) => `L${i} ${n} 個`).join('、')}）` : ''}`);
  const low = done.filter(x => st.scenes[x.id].score < 0.7).sort((a, b) => st.scenes[a.id].score - st.scenes[b.id].score).slice(0, 3);
  if (low.length) add('最弱情境', low.map(x => `${x.title} ${Math.round(st.scenes[x.id].score * 100)}%`).join('、'));
  out.push('', '讀法：難度會跟程度升，對話中重點 70–85% 係啱啱好。跟讀分數靠瀏覽器認字或者自己評，唔等於發音評分。');
  return out.join('\n');
}
