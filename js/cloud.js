// 同步核心：將紀錄讀寫去 GitHub 私人資料庫。冇畫面，方便測試。
import { canon } from './engine.js';

export class SyncError extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }
const enc = s => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 32768) o += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(o); };
const dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

export function makeApi({ fetch, token, repo, path = 'records.json', device = '' }) {
  const base = `https://api.github.com/repos/${repo}`;
  const call = async (url, o = {}) => {
    let r;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      r = await fetch(base + url, { ...o, cache: 'no-store', signal: stop.signal, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(o.body ? { 'Content-Type': 'application/json' } : {}) } });
    } catch { throw new SyncError('offline', '而家連唔到網，有網會自動再試'); } finally { clearTimeout(timer); }
    if (r.status === 401) throw new SyncError('key', '鎖匙失效或者過咗期，要重新配對');
    if (r.status === 429 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0')) throw new SyncError('busy', 'GitHub 暫時限咗次數，遲啲會自動再試');
    if (r.status === 403) throw new SyncError('key', '條鎖匙冇寫入權，Contents 要揀 Read and write');
    if (r.status >= 500) throw new SyncError('busy', 'GitHub 暫時有問題，遲啲會自動再試');
    return r;
  };
  const check = async () => {
    const r = await call('');
    if (!r.ok) throw new SyncError('key', '條鎖匙開唔到 english-daily-data，整鎖匙嗰陣要揀返呢個資料庫');
    if ((await r.json()).private !== true) throw new SyncError('key', '個資料庫唔係私人，為咗保障紀錄唔會同步');
  };
  return {
    check,
    async read() {
      const r = await call(`/contents/${path}?ref=main`);
      if (r.status === 404) { await check(); return null; }
      if (!r.ok) throw new SyncError('busy', `讀唔到紀錄（${r.status}）`);
      let j = await r.json(); const sha = j.sha;
      if (j.encoding !== 'base64') j = await (await call(`/git/blobs/${sha}`)).json(); // 大過 1 MB
      try { return { sha, data: JSON.parse(dec(j.content)) }; } catch { throw new SyncError('data', '雲端紀錄讀唔明，未有改動佢'); }
    },
    // 俾人搶先寫咗就返回 false，等上面重新讀過再合併
    async write(data, sha) {
      const r = await call(`/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message: `sync ${device}`.trim(), branch: 'main', content: enc(JSON.stringify(data)), ...(sha ? { sha } : {}) }) });
      if (r.ok) return true;
      if (r.status === 409 || r.status === 422) return false;
      throw new SyncError(r.status === 404 ? 'key' : 'busy', r.status === 404 ? '條鎖匙冇寫入權，Contents 要揀 Read and write' : `寫唔到紀錄（${r.status}）`);
    },
  };
}

// 讀 → 合併 → 有分別先寫。local.get() 交紀錄，local.merge(x) 合併入嚟。
export async function syncWith(api, local, pause = ms => new Promise(r => setTimeout(r, ms))) {
  for (let i = 0; i < 6; i++) {
    const r = await api.read(), before = canon(local.get());
    if (r) local.merge(r.data);
    const mine = local.get(), text = canon(mine), pulled = text !== before;
    if (r && canon(r.data) === text) return { pushed: false, pulled };
    if (await api.write(mine, r?.sha)) return { pushed: true, pulled };
    await pause(250 * 2 ** i * (0.5 + Math.random()));
  }
  throw new SyncError('busy', '另一部機啱啱都寫緊，遲啲會自動再試');
}
