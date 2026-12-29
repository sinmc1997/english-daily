// node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { STORIES, parseStories, pickStory, linesOf, wordCount } from '../js/stories.js';
import { SCENES } from '../js/content.js';
import { mergeState, tokens, canon } from '../js/engine.js';

const LIMIT = { 1: [110, 180, 10], 2: [180, 260, 12], 3: [230, 340, 15] };
const base = { ability: 1, cards: {}, scenes: {}, days: {}, weak: {} };

test('每級都有短文同長聽力，id 冇重複', () => {
  for (const lv of [1, 2, 3]) for (const kind of ['read', 'listen']) assert.ok(STORIES.some(s => s.lv === lv && s.kind === kind), `L${lv} ${kind}`);
  const ids = [...STORIES, ...SCENES].map(s => s.id);
  assert.equal(new Set(ids).size, ids.length);
});
for (const s of STORIES) test(`${s.id}：長度、問題、語塊`, () => {
  const [lo, hi, avg] = LIMIT[s.lv], n = wordCount(s), sentences = linesOf(s).flatMap(l => l.en.split(/(?<=[.?!])["”]?\s+/)).length;
  assert.ok(n >= lo && n <= hi, `${n} 字`);
  assert.ok(n / sentences <= avg, `每句 ${(n / sentences).toFixed(1)} 字`);
  if (s.kind === 'listen') for (const p of s.parts) assert.ok(p.qs.length, '每段要有問題');
  assert.ok(s.parts.flatMap(p => p.qs).length >= 3);
  for (const q of s.parts.flatMap(p => p.qs)) assert.equal(new Set(q.o).size, 3);
  assert.ok(s.chunks.length >= 4);
  for (const c of s.chunks) { const [id, k] = c.id.split(':'), sc = SCENES.find(x => x.id === id); assert.ok(sc?.c[+k], c.id); assert.ok(sc.lv <= s.lv, `${c.id} 高過呢級`); }
  const text = linesOf(s).map(l => l.en.toLowerCase()).join(' ');
  for (const w of s.words) assert.ok(text.includes(w.en.split(' ')[0].toLowerCase()), `生字冇出現：${w.en}`);
});
test('格式錯會講邊行', () => {
  assert.throws(() => parseStories('# a | 1 | read | work | t | x\nP\nS Hi. | 你好\nQ 問 | 1 | 2 | 3 => Bye'), /第 4 行/);
});
test('揀下一篇：唔跳級，做晒就揀最耐冇做', () => {
  assert.equal(pickStory(STORIES, {}, 1.5).lv, 1);
  assert.equal(pickStory(STORIES, {}, 5).lv, 3);
  const l2 = Object.fromEntries(STORIES.filter(s => s.lv === 2).map(s => [s.id, { last: 9 }]));
  assert.equal(pickStory(STORIES, l2, 2.2).lv, 1);
  const all = Object.fromEntries(STORIES.map((s, i) => [s.id, { last: i === 4 ? 1 : 9 }]));
  assert.equal(pickStory(STORIES, all, 1).id, STORIES[4].id);
});
test('合併：舊紀錄冇 stories 都得，次序調轉一樣，最好成績唔會跌', () => {
  const a = { ...base, stories: { x: { n: 2, last: 5, score: 0.5, best: 0.5, t: 2 } } }, b = { ...base, stories: { x: { n: 1, last: 4, score: 1, best: 1, t: 1 } } };
  assert.deepEqual(mergeState(base, a).stories, a.stories);
  assert.equal(canon(mergeState(a, b)), canon(mergeState(b, a)));
  assert.equal(mergeState(a, b).stories.x.best, 1);
  assert.deepEqual(mergeState(base, base).stories, {});
});
