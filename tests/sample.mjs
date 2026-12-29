// 虛構示例紀錄；特登放咗唔應該出現喺摘要嘅私人資料
import { newCard } from '../js/engine.js';
export const T = Date.UTC(2026, 11, 29) / 86400000;
export function sample() {
  const days = {};
  for (let i = 0; i < 35; i++) {
    if (i % 7 === 3) continue; // 每個禮拜唞一日
    const late = i < 14;
    days[T - i] = { min: 20, by: { '電腦-k9x2': 20 }, done: true, rated: true, ab: i >= 28 ? 2.1 : late ? 2.6 : 2.4, listen: late ? 80 : 70, dict: late ? 66 : 60, talk: late ? 78 : 72, lat: late ? 3000 : 4000, sc: ['l1-first-day'] };
  }
  return {
    v: 1, ability: 2.6, topLevel: 2, perf: [0.7, 0.8], days, session: null,
    profile: { name: 'Zebedee', job: 'falconer', themes: ['work'], pains: ['listen'], goal: 0, mode: 'type' },
    prefs: {}, sync: { key: 'hunter2-key' },
    scenes: { 'l1-first-day': { round: 2, last: T - 1, score: 0.55 } },
    weak: {
      's:ending:needs': { kind: 'ending', w: 'needs', heard: 'need', n: 3, ex: "Hi, I'm Zebedee." },
      's:ending:zebedees': { kind: 'ending', w: 'zebedees', heard: 'zebedee', n: 2, ex: 'secret' },
      's:word:friday': { kind: 'word', w: 'friday', heard: 'hunter', n: 2, ex: 'secret' },
      's:small:the': { kind: 'small', w: 'the', heard: null, n: 0 },
      'p:l1-first-day:1': { kind: 'point', w: 'secret', ex: "I'm a falconer.", n: 1 },
    },
    cards: {
      'l1-first-day:0': { ...newCard('l1-first-day:0', { en: "It's my first day." }, T), lapses: 3, s: 1 },
      'l1-first-day:1': { ...newCard('l1-first-day:1', { en: 'I work with ...' }, T + 9), s: 30 },
      'm:l1-first-day:1': { ...newCard('m:l1-first-day:1', { en: "I'm a {job}." }, T + 1) },
      'u:my secret': { ...newCard('u:my secret', { en: 'my secret', zh: 'secret' }, T), mine: true, lapses: 8 },
      'u:gone': { id: 'u:gone', del: true, due: 1e9, s: 0 },
    },
  };
}
