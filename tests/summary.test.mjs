// 行法：node --test tests/summary.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { progressSummary } from '../js/summary.js';
import { SCENES, WORDS, THEMES, PAINS, GOALS } from '../js/content.js';
import { newCard } from '../js/engine.js';
import { sample, T } from './sample.mjs';

const course = { scenes: SCENES, words: WORDS, themes: THEMES, pains: PAINS, goals: GOALS };
const make = st => progressSummary(st, T, course);

test('示例資料：數字啱', () => {
  const s = make(sample());
  assert.match(s, /^看進度\n/);
  assert.match(s, /日期：2026-12-29/);
  assert.match(s, /程度：L2\.6（日常應對，最高 L6），約四星期前 L2\.1/);
  assert.match(s, /近 7 日 6 日共 120 分鐘；再之前 7 日 6 日共 120 分鐘/);
  assert.match(s, /聽力：80%（12 日），之前 70%（12 日）/);
  assert.match(s, /反應：3\.0 秒（12 日），之前 4\.0 秒（12 日）/);
  assert.match(s, /字尾聽漏咗（-s、-ed、-t）：5 次，例如 needs→need/);
  assert.match(s, /對話漏重點：1 處，例如 「第一日返工」講你做咩職位/);
  assert.match(s, /已掌握 1 句，學緊 3 句，今日到期 2 句，自己加 1 句/);
  assert.match(s, /成日唔記得：It's my first day\.（3 次）/);
  assert.match(s, /最弱情境：第一日返工 55%/);
  assert.ok(s.length < 1500, `太長：${s.length}`);
});

test('私隱：名、職業、自己加嘅句子、部機代號、密碼、自己打嘅字都唔會出現', () => {
  const s = make(sample()).toLowerCase();
  for (const x of ['zebedee', 'falconer', 'secret', 'k9x2', '電腦-', 'hunter', 'undefined', 'nan', '{name}', '{job}']) assert.ok(!s.includes(x), x);
});

test('個名啱好係課程有嘅字，都會略過', () => {
  const st = sample(); st.profile.name = 'Kit'; st.weak['s:word:kit'] = { kind: 'word', w: 'kit', heard: 'kid', n: 9 };
  assert.doesNotMatch(make(st), /\bkit\b/i);
});

test('未有紀錄、舊紀錄、唔識嘅資料都唔會壞', () => {
  const blank = { ability: 0, profile: null, cards: {}, scenes: {}, days: {}, weak: {} };
  assert.match(make(blank), /未有分數/);
  assert.match(make({ ability: 2 }), /未有紀錄/);
  const odd = { ...blank, days: { [T]: { min: 5 } }, weak: { 'p:gone:9': { kind: 'point', n: 1, w: 'secret' }, 's:new:a': { kind: 'new', w: 'a', n: 2 } }, cards: { 'gone:1': { ...newCard('gone:1', { en: 'secret' }, T), lapses: 4 } } };
  assert.doesNotMatch(make(odd), /secret|undefined|NaN/);
});

test('計摘要唔會改到紀錄', () => {
  const st = sample(), before = JSON.stringify(st); make(st); assert.equal(JSON.stringify(st), before);
});
