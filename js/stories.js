// 短文同長聽力：內容解析、揀下一篇。冇畫面，可以離線測試。格式睇 content/README.md。
import { levelOf, tokens } from './engine.js';
import s1 from '../content/s1.js';
import s2 from '../content/s2.js';
import s3 from '../content/s3.js';

export function parseStories(src) {
  const out = [];
  let s = null;
  const cut = x => x.split('|').map(y => y.trim());
  src.split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) return;
    const bad = m => { throw new Error(`短文第 ${idx + 1} 行：${m}：${line.slice(0, 60)}`); };
    if (line.startsWith('# ')) {
      const [id, lv, kind, theme, title, about] = cut(line.slice(2));
      if (!about) bad('標題要有 6 格');
      if (kind !== 'read' && kind !== 'listen') bad('種類要係 read 或者 listen');
      s = { id, lv: +lv, kind, theme, title, about, who: {}, words: [], parts: [], chunks: [] };
      out.push(s); return;
    }
    if (!s) bad('未有標題');
    const k = line[0], body = line.slice(2), part = s.parts.at(-1);
    const find = t => s.parts.flatMap(p => p.lines).find(l => l.en.includes(t)) || bad('原文搵唔到呢個片段');
    if (k === 'P') s.parts.push({ lines: [], qs: [] });
    else if (k === 'V') { const [by, name, role, sex] = cut(body); if (!sex) bad('人物要四格'); s.who[by] = { name, role, woman: sex === 'f' }; }
    else if (k === 'W') { const [en, zh] = cut(body); if (!zh) bad('生字要兩格'); s.words.push({ en, zh }); }
    else if (k === 'S') {
      if (!part) bad('句子之前要有 P');
      const m = s.kind === 'listen' ? body.match(/^([AB]): (.+)$/) : [null, null, body];
      if (!m || (m[1] && !s.who[m[1]])) bad('唔知邊個講');
      const [en, zh] = cut(m[2]); if (!zh) bad('句子冇中文');
      part.lines.push({ by: m[1], en, zh });
    } else if (k === 'Q') {
      const [ask, proof] = body.split('=>').map(x => x.trim()), [q, ...o] = cut(ask);
      if (o.length !== 3 || !proof) bad('問題要三個選項同原文片段');
      part.qs.push({ q, o, proof: find(proof) });
    } else if (k === 'K') { const [id, t] = cut(body); if (!t) bad('語塊要兩格'); s.chunks.push({ id, line: find(t) }); }
    else bad('唔識呢種行');
  });
  return out;
}

export const STORIES = [s1, s2, s3].flatMap(parseStories);
export const linesOf = s => s.parts.flatMap(p => p.lines);
export const wordCount = s => linesOf(s).reduce((n, l) => n + tokens(l.en).length, 0);
export const minutesOf = s => Math.max(3, Math.round(wordCount(s) / 60) + 1);

// 下一篇：未做過、最貼近而家程度嘅行先（唔會跳級）；全部做晒就揀最耐冇做嗰篇
export function pickStory(list, done = {}, ability = 1) {
  const lv = levelOf(ability), fresh = list.filter(s => !done[s.id]);
  const rank = s => (s.lv > lv ? 10 : 0) + Math.abs(s.lv - lv);
  if (fresh.length) return fresh.slice().sort((a, b) => rank(a) - rank(b))[0];
  return list.slice().sort((a, b) => done[a.id].last - done[b.id].last || rank(a) - rank(b))[0] || null;
}
