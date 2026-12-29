// 行法：node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findErrors, checkAnswer, pickTop, stillWrong } from '../js/grammar.js';
import { fill, missingPoints } from '../js/engine.js';
import { SCENES, PLACEMENT } from '../js/content.js';

const rules = (t, o) => findErrors(t, o).map(e => e.rule);
// [錯句, 規則, 改法]
export const WRONG = [
  ['I no work yesterday', 'no-verb', "I didn't work"], ['He no like coffee.', 'no-verb', "He doesn't like"], ['I not know.', 'no-verb', "I don't know"], ['We no need help', 'no-verb', "We don't need"],
  ['No have time.', 'no-verb', "I don't have"], ['I no can come', 'no-can', "I can't"], ["I didn't went there.", 'dont-form', "didn't go"], ["She doesn't works here", 'dont-form', "doesn't work"], ['I dont busy', 'dont-adj', "I'm not busy"],
  ["I didn't late", 'dont-adj', "I wasn't late"], ["I don't can go", 'dont-can', "can't"], ["He don't know", 'dont-agree', "He doesn't"], ['Did you went home?', 'did-form', 'Did you go'], ['Does he works here?', 'did-form', 'Does he work'],
  ['Yesterday I go to the office.', 'past', 'went'], ['Yesterday, I go to the office.', 'past', 'went'], ['I meet the client last week.', 'past', 'met'], ['I buy it two days ago', 'past', 'bought'], ['I have a meeting yesterday.', 'past', 'had'],
  ["I'm late yesterday", 'past-be', 'I was'], ["I haven't finish the drawing", 'perfect', "haven't finished"], ['I have already eat.', 'perfect', 'have already eaten'], ['I have finished it yesterday.', 'perfect-past', 'I finished'],
  ['I will went tomorrow', 'modal-form', 'will go'], ['She can speaks English', 'modal-form', 'can speak'], ['I must to go now', 'modal-to', 'must go'], ['I will late', 'modal-be', 'will be late'], ['I want to bought a phone', 'to-past', 'to buy'],
  ["I'm agree with you", 'be-verb', 'I agree'], ["I'm not agree.", 'be-verb', "I don't agree"], ['I very busy today', 'miss-be', "I'm very busy"], ['Sorry, I late.', 'miss-be', "I'm late"], ['He waiting for you', 'miss-be', "He's waiting"], ['I a designer.', 'miss-be', "I'm a"],
  ['The food very good', 'miss-be', 'The food is very good'], ['I not sure', 'not-be', "I'm not sure"], ['There have many people.', 'there-have', 'There are'], ['They is here', 'be-agree', 'They are'], ['He go to work every day', 'third-s', 'He goes'], ['We needs more time', 'extra-s', 'We need'],
  ['I yesterday went to the site', 'time-order', 'Yesterday I went'], ['I tomorrow will call you', 'time-order', 'Tomorrow I will'], ['I very like it', 'very-verb', 'really like'], ['Where you go?', 'question', 'Where do you go'], ['Why you late', 'question', 'Why are you late'], ['When you can come?', 'question', 'When can you'],
  ['Can you tell me where is the toilet?', 'embedded', 'where the toilet is'], ["I don't know where is it", 'embedded', 'where it is'], ['My phone no work', 'no-verb', "My phone doesn't work"], ['We not finish yet', 'no-verb', "We haven't finished"], ['Last night I eat with my friend', 'past', 'ate'], ['I have finish the report', 'perfect', 'have finished'], ['I already finish the report', 'perfect', "I've already finished"], ['I can fixed it', 'modal-form', 'can fix'],
  ['I want go home', 'want-to', 'want to go'], ['I am come from Hong Kong', 'be-verb', 'I come'], ['She my sister', 'miss-be', "She's my"], ['The train is late yesterday', 'past-be', 'was'], ['It very expensive', 'miss-be', "It's very expensive"], ['Here have many people', 'there-have', 'There are'],
  ['designer is', 'be-last', "I'm a designer"], ['Although it was late, but we finished.', 'although-but', '（刪走 but）'],
];
// 似錯但係啱，一句都唔可以糾正
export const RIGHT = (readFileSync(new URL('./right.txt', import.meta.url), 'utf8') + `I didn't work yesterday. I'm a designer.|I no longer work there.|I not only work here, I live here.|No need, thanks.|Why am I not going?|Can you not do that?|People who use it don't complain.|I think he went home yesterday.|I know you called yesterday.
I need the report from yesterday.|I have the file you sent yesterday.|I like the film we saw last night.|I still remember last year.|Do you remember last night?|I take the bus every day.|I've worked here since last year.|I've finished the report you sent yesterday.|I'm sorry about yesterday.|It's better than last year.
I have work to do.|I've got a meeting tomorrow.|He used to go there.|We're doing all we can to help.|I'm going to bed.|I sure hope so.|He tired quickly.|My wife and I are busy.|My brother and he go there together.|I suggest that he go home.|If I were you, I'd go.|What does he do?|What time does he usually go to work?
When you arrive, call me.|What you need is a break.|When you finish|Where you live is up to you.|Do you know where the station is?|I know what it is.|Yes, it is.|I don't know who the designer is.|He said so.|Although it was late, we finished.|There have been many problems.|There has to be a way.|There are two people here.
This looks very good.|That went very well.|I found the food very good.|I very much like it.|He's very like his dad.|He's worked here for years.|She's finished.|I'd like to order the fish.|I would rather not have it.|Will he go with us?|Did he say she can come?|Make sure it works.|Let me check, it takes two days.
Tomorrow I go to Japan.|Today is my first day.|I was sick, so I stayed home.|Last week was busy.|We met last week.|I had already eaten.|I haven't finished yet.|I haven't been there.|He hasn't got one.|I can't make it on Thursday.|I'll be late.|Should I go now?|You are right.|You and I are friends.|How are you doing?
Is it too late to change?|Don't be late.|I don't feel sure about it.|I don't work here.|Doesn't it work?|The one next to you is mine.|What I want is time.|I'm open to it.|I'm done.|We are set.|It was put there.|He put it there.|It cost two hundred.|She read it yesterday.|I put it there yesterday.|Neither do I.|So am I.`).split(/[|\n]/).filter(Boolean);

test('錯句：搵到，而且改法啱', () => { for (const [t, r, fix] of WRONG) { const e = findErrors(t).find(x => x.rule === r); assert.ok(e, `漏咗 ${r}：${t}（得到 ${rules(t)}）`); assert.equal(e.fix, fix, t); } });
test('啱嘅句子：一句都唔糾正（打字同收音）', () => { for (const t of RIGHT) for (const voice of [false, true]) assert.deepEqual(findErrors(voice ? t.replace(/[.,?]/g, '').toLowerCase() : t, { voice }).map(e => `${e.rule}:${e.wrong}`), [], `${voice ? '收音' : '打字'}：${t}`); });
test('課程全部英文句子都唔會被誤判', () => {
  const p = { name: 'Kit', job: 'engineer' }, all = [...SCENES.flatMap(s => [...s.d.map(x => x.en), ...s.c.map(x => x.ex), ...[...s.r, s.t].flatMap(x => [x.p, x.m, ...x.pts.map(y => y.ask)])]), ...Object.values(PLACEMENT).flatMap(x => [x.en, x.m])].map(t => fill(t, p));
  assert.ok(all.length > 800, String(all.length));
  const bad = all.flatMap(t => [false, true].flatMap(voice => findErrors(voice ? t.replace(/[.,?!]/g, '') : t, { voice, ...p }).map(e => `${voice ? 'V' : 'T'} ${e.rule} [${e.wrong}] ${t}`)));
  assert.deepEqual(bad, []);
});
test('漏咗 be 嘅自我介紹，要知個名先認到', () => {
  assert.equal(findErrors('I Kit, nice to meet you', { name: 'Kit' })[0].fix, "I'm Kit"); assert.equal(findErrors('My name Kit', { name: 'Kit' })[0].fix, 'My name is Kit');
  for (const t of ['I am Kit', 'My name is Kit', "I'm Kit"]) assert.deepEqual(findErrors(t, { name: 'Kit' }), []);
});
test('原本嘅例子：重點全中，但而家捉到兩個錯', () => {
  const t = 'I no work yesterday designer is';
  assert.equal(missingPoints(t, [{ kw: 'work*' }, { kw: '{job}' }], { job: 'designer' }).length, 0);
  assert.deepEqual(rules(t, { job: 'designer' }), ['no-verb', 'be-last']);
});
test('收音：幾個估法唔一致就唔出聲；字尾 s／ed 唔計', () => {
  const v = alts => checkAnswer({ text: alts[0], alts, mode: 'voice' }).map(e => e.rule);
  assert.deepEqual(v(['yesterday I go to the office', 'yesterday I went to the office']), []);
  assert.deepEqual(v(['yesterday I go to the office', 'yesterday I go to office']), ['past']);
  assert.deepEqual(v(['yesterday I work at home']), []); assert.deepEqual(v(['he work here']), []);
});
test('最多揀兩個、先否定後其他、同一條規則唔重複', () => {
  const list = ['He go home every day', 'I no work', 'I no like it', 'Yesterday I go there'].map(text => ({ text, errs: findErrors(text) })), top = pickTop(list);
  assert.deepEqual(top.map(x => x.text), ['I no work', 'Yesterday I go there']); assert.equal(pickTop(list, 1).length, 1); assert.deepEqual(pickTop([{ text: 'ok', errs: [] }]), []);
});
test('改正再答：改啱就過，未改就仲喺度', () => {
  const old = findErrors('I no work yesterday');
  assert.equal(stillWrong(old, findErrors("I didn't work yesterday")).length, 0); assert.equal(stillWrong(old, findErrors('I not work yesterday')).length, 1);
});
