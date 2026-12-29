// 學習紀錄：存喺呢部機嘅瀏覽器，用檔案搬去第二部機。
import { mergeState } from './engine.js';
const KEY = 'english-daily.v1';
const blank = () => ({ v: 1, at: 0, ability: 0, topLevel: 1, perf: [], lastWasNew: false, profile: null, cards: {}, scenes: {}, days: {}, weak: {}, session: null, prefs: { autoMic: true, input: 'voice', voice: '', speed: 0 } });

export let st = load();
function load() {
  try { const x = JSON.parse(localStorage.getItem(KEY)); if (x?.v === 1) return { ...blank(), ...x, prefs: { ...blank().prefs, ...x.prefs } }; } catch { /* 壞咗就由頭嚟 */ }
  return blank();
}
export function save(touch = true) {
  if (touch) st.at = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch { return false; }
}
export function reset() { st = blank(); save(false); }
export function exportText() { const { session, prefs, ...rest } = st; return JSON.stringify({ app: 'english-daily', ...rest }); }
export function importText(text) {
  const x = JSON.parse(text);
  if (x.app !== 'english-daily' || x.v !== 1 || typeof x.cards !== 'object' || typeof x.days !== 'object') throw new Error('唔係呢個網站嘅紀錄檔');
  st = { ...blank(), ...mergeState(st, x), session: st.session, prefs: st.prefs, v: 1 };
  delete st.app; save(false);
}
