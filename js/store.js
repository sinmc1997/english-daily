// 學習紀錄：存喺呢部機嘅瀏覽器；同步或者匯入嗰陣同另一部機合併。
import { mergeState, canon } from './engine.js';
const KEY = 'english-daily.v1', DEV = 'english-daily.device';
const blank = () => ({ v: 1, abAt: 0, sesAt: 0, ability: 0, topLevel: 1, perf: [], lastWasNew: false, profile: null, cards: {}, scenes: {}, stories: {}, days: {}, weak: {}, session: null, prefs: { autoPlay: false, autoMic: true, input: 'voice', voice: '', speed: 0 } });

// 每部機一個代號，用嚟分開計分鐘
export const DEVICE = (() => {
  let d = null; try { d = localStorage.getItem(DEV); } catch { /* 私密模式 */ }
  if (!d) { d = (/android|iphone|ipad|ipod/i.test(navigator.userAgent) ? '手機' : '電腦') + '-' + Math.random().toString(36).slice(2, 6); try { localStorage.setItem(DEV, d); } catch { /* 冇得存 */ } }
  return d;
})();

export let st = load();
function load() {
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x?.v === 1) {
      if (x.abAt == null) { x.abAt = x.at || 1; x.sesAt = x.at || 0; } // 舊版紀錄
      delete x.at; return { ...blank(), ...x, prefs: { ...blank().prefs, ...x.prefs } };
    }
  } catch { /* 壞咗就由頭嚟 */ }
  return blank();
}
let hook = null;
export const onSave = f => { hook = f; };
export function save(notify = true) {
  let ok = true; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { ok = false; }
  if (notify) hook?.();
  return ok;
}
export const putCard = c => { st.cards[c.id] = { ...c, t: Date.now() }; };
export const dropCard = id => { st.cards[id] = { id, del: true, due: 1e9, s: 0, t: Date.now() }; };
export const putWeak = (k, w) => { st.weak[k] = { ...w, t: Date.now() }; };
export const dropWeak = k => { if (st.weak[k]?.n > 0) st.weak[k] = { kind: st.weak[k].kind, n: 0, last: st.weak[k].last, t: Date.now() }; };
export const setAbility = (a, more = {}) => { Object.assign(st, more, { ability: a, abAt: Date.now() }); };
export const setSession = s => { if (s || st.session) { st.session = s; st.sesAt = Date.now(); } };
export function reset() { st = blank(); save(false); }

export const shared = () => { const { prefs, ...rest } = st; return { app: 'english-daily', ...rest }; };
export const exportText = () => JSON.stringify(shared());
export function mergeIn(x) {
  const obj = o => o && typeof o === 'object' && !Array.isArray(o);
  if (!obj(x) || x.app !== 'english-daily' || x.v !== 1 || !['cards', 'days', 'scenes', 'weak'].every(k => obj(x[k]))) throw new Error('唔係呢個網站嘅紀錄檔');
  if (x.abAt == null) { x = { ...x, abAt: x.at || 1 }; }
  const next = mergeState(st, x), { prefs, ...now } = st;
  if (canon(next) === canon(now)) return false;
  st = { ...next, prefs }; save(false); return true;
}
export const importText = text => mergeIn(JSON.parse(text));

// 同一部機開咗兩個分頁：另一個分頁一存就合併，唔會互相冚咗
export function watchTabs(changed) {
  addEventListener('storage', e => {
    if (e.key !== KEY) return;
    let x = null; try { x = JSON.parse(e.newValue); } catch { /* 讀唔明就當冇 */ }
    if (!x || (!x.profile && !x.abAt)) return location.reload(); // 另一個分頁刪晒紀錄
    try { if (mergeIn({ app: 'english-daily', ...x })) changed(); } catch { /* 舊格式，唔理 */ }
  });
}
