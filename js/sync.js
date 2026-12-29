// 自動同步：幾時同步、配對、狀態顯示
import { makeApi, syncWith, SyncError } from './cloud.js';
import { shared, mergeIn, onSave, DEVICE } from './store.js';

export const REPO = 'sinmc1997/english-daily-data', SITE = 'https://sinmc1997.github.io/english-daily/';
export const KEY_PAGE = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ target_name: REPO.split('/')[0], name: 'english-daily sync', description: 'english-daily records only', expires_in: 'none', contents: 'write' });
export const KEY_LIST = 'https://github.com/settings/personal-access-tokens';
const KEY = 'english-daily.sync';
let cfg = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } })();
let timer = null, due = Infinity, running = null, again = false, fails = 0, onPulled = null;
export const status = { state: cfg ? 'wait' : 'off', at: cfg?.at || 0, msg: '' };
const watchers = new Set();
export const watch = f => { watchers.add(f); return () => watchers.delete(f); };
const set = (state, msg = '') => { Object.assign(status, { state, msg }); for (const f of watchers) f(); };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* 冇得存 */ } };
const api = token => makeApi({ fetch: (...a) => fetch(...a), token, repo: REPO, device: DEVICE });

export const paired = () => !!cfg;
export const whenPulled = f => { onPulled = f; };
export const pairLink = () => `${SITE}#pair=${cfg.token}`;
export const cleanKey = text => /github_pat_[A-Za-z0-9_]{20,}/.exec(text || '')?.[0] || null;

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
    try {
      const using = cfg, r = await syncWith(api(using.token), { get: shared, merge: x => { if (cfg === using) mergeIn(x); } });
      if (cfg !== using) return false;
      fails = 0; cfg.at = status.at = Date.now(); keep(); set('ok');
      if (r.pulled) onPulled?.();
      return true;
    } catch (e) {
      const known = e instanceof SyncError; set(known && e.kind === 'offline' ? 'offline' : 'error', known ? e.message : '同步出錯：' + e.message);
      if (!known || e.kind === 'busy' || e.kind === 'offline') requestSync(Math.min(600000, 30000 * 2 ** fails++));
      return false;
    } finally { running = null; if (again) { again = false; requestSync(1000); } }
  })();
  return running;
}
// 驗到條鎖匙開到先存低
export async function pair(text) {
  const token = cleanKey(text), raw = (text || '').trim();
  if (!token) throw new Error(!raw ? '未貼鎖匙' : raw.startsWith('github_pat_') ? '條鎖匙唔完整：github_pat_ 後面仲有一長串字，要撳 GitHub 嗰個複製掣，成串貼入嚟' : /^gh[a-z]_/.test(raw) ? '呢條係舊款鎖匙（classic），要用上面條連結整嗰款' : '唔係啱嘅鎖匙，應該係 github_pat_ 開頭嘅一長串字');
  await api(token).check();
  const old = cfg, using = cfg = { token, at: 0 }; keep(); fails = 0; set('wait');
  if (running) await running;
  if (!await syncNow() && cfg === using) {
    const msg = status.msg || '同步未成功';
    if (!using.at && status.state === 'error' && fails === 0) { if (old) { cfg = old; keep(); set('wait'); requestSync(0); } else unpair(); } // 條鎖匙用唔到就唔好留低
    throw new Error(msg);
  }
}
export function unpair() { cfg = null; clearTimeout(timer); due = Infinity; try { localStorage.removeItem(KEY); } catch { /* 冇得刪 */ } status.at = 0; set('off'); }

export function startSync() {
  onSave(() => requestSync());
  addEventListener('online', () => requestSync(0));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (due < Infinity) syncNow(); } else if (Date.now() - status.at > 30000) requestSync(0);
  });
  requestSync(0);
}
