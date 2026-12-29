// 自動同步：幾時同步、密碼配對、狀態顯示
import { makeNet, syncWith, SyncError, keyFrom, weakPass } from './cloud.js';
import { shared, mergeIn, onSave, DEVICE } from './store.js';

const KEY = 'english-daily.sync';
let cfg = (() => { try { const c = JSON.parse(localStorage.getItem(KEY)); if (c?.key) return c; localStorage.removeItem(KEY); } catch { /* 冇得讀 */ } return null; })(); // 舊版 GitHub 鎖匙會清走
let timer = null, due = Infinity, running = null, again = false, fails = 0, onPulled = null;
export const status = { state: cfg ? 'wait' : 'off', at: cfg?.at || 0, others: cfg?.others || 0, msg: '' };
const watchers = new Set();
export const watch = f => { watchers.add(f); return () => watchers.delete(f); };
const set = (state, msg = '') => { Object.assign(status, { state, msg }); for (const f of watchers) f(); };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* 冇得存 */ } };
const net = key => makeNet({ key, device: DEVICE });

export const paired = () => !!cfg;
export const whenPulled = f => { onPulled = f; };

export function requestSync(ms = 15000) {
  if (!cfg) return;
  const at = Date.now() + ms; if (at >= due) return;
  clearTimeout(timer); due = at; timer = setTimeout(syncNow, ms);
}
export function syncNow() {
  clearTimeout(timer); due = Infinity;
  if (!cfg) return Promise.resolve(false);
  if (running) { again = true; return running; }
  running = (async () => {
    set('busy');
    const using = cfg;
    try {
      const r = await syncWith(net(using.key), { get: shared, merge: x => { if (cfg === using) mergeIn(x); } }, DEVICE);
      if (cfg !== using) return false;
      fails = 0; cfg.at = status.at = Date.now(); cfg.others = status.others = r.others; keep(); set('ok');
      if (r.pulled) onPulled?.();
      return true;
    } catch (e) {
      if (cfg !== using) return false;
      const known = e instanceof SyncError; set(known && e.kind === 'offline' ? 'offline' : 'error', known ? e.message : '同步出錯：' + e.message);
      requestSync(Math.min(600000, 30000 * 2 ** fails++));
      return false;
    } finally { running = null; if (again) { again = false; requestSync(1000); } }
  })();
  return running;
}
// join：講明另一部機用緊，搵唔到紀錄就當打錯密碼
export async function pair(pass, join = false) {
  const bad = weakPass(pass); if (bad) throw new Error(bad);
  if (!globalThis.crypto?.subtle || !globalThis.CompressionStream) throw new Error('呢個瀏覽器太舊，更新咗先用到同步');
  const key = await keyFrom(pass), rs = await net(key).read(), found = rs.some(r => r.got.length);
  for (const r of rs) r.close();
  if (join && !found) throw new Error('呢個密碼搵唔到紀錄。睇下有冇打錯，同埋另一部機係咪已經喺「設定」開咗同步。');
  if (running) await running;
  cfg = { key, at: 0, others: 0 }; status.others = 0; keep(); fails = 0; set('wait');
  await syncNow();
  return found;
}
export function unpair() { cfg = null; clearTimeout(timer); due = Infinity; try { localStorage.removeItem(KEY); } catch { /* 冇得刪 */ } status.at = status.others = 0; set('off'); }

export function startSync() {
  onSave(() => requestSync());
  addEventListener('online', () => requestSync(0));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (due < Infinity) syncNow(); } else if (Date.now() - status.at > 30000) requestSync(0);
  });
  requestSync(0);
}
