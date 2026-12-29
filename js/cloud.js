// 同步核心：紀錄用密碼加密，放上幾個公開 Nostr 中轉站（免費、唔使開戶）。冇畫面，方便測試。
// 每部機淨係寫自己嗰格，讀就讀晒全部再合併，所以唔會互相冚咗。
import { canon } from './engine.js';
import { schnorr } from './secp256k1.js';

export class SyncError extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }
export const RELAYS = ['wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub', 'wss://relay.snort.social', 'wss://relay.nostr.net'];
const KIND = 30078, PART = 40000, te = new TextEncoder();
const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const unhex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
const b64 = b => { let o = ''; for (let i = 0; i < b.length; i += 32768) o += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(o); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const sha = async s => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s))));
const pipe = async (b, t) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());

// 大細楷、空格、全形半形當一樣，手機自動大楷都唔會打錯
export const cleanPass = s => (s || '').normalize('NFKC').toLowerCase().replace(/\s/g, '');
export function weakPass(s) {
  const p = cleanPass(s);
  if (!p) return '未打密碼';
  if ([...p].length < 8) return '密碼要至少 8 個字';
  if (/^\d+$/.test(p)) return '唔好淨係數字，加幾個英文字母或者中文字';
  if (new Set(p).size < 4) return '密碼太易估，換個冇咁多重複字嘅';
  return '';
}
export async function keyFrom(pass) { // 特登慢，令人好難逐個估
  const m = await crypto.subtle.importKey('raw', te.encode(cleanPass(pass)), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('english-daily sync v1'), iterations: 1000000 }, m, 512)));
}

export function makeNet({ key, device, relays = RELAYS, WS = WebSocket, wait = 7000 }) {
  const sec = unhex(key.slice(0, 64)), pub = hex(schnorr.getPublicKey(sec)), box = crypto.subtle.importKey('raw', unhex(key.slice(64)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const pack = async data => {
    const iv = crypto.getRandomValues(new Uint8Array(12)), z = await pipe(te.encode(JSON.stringify({ device, data })), new CompressionStream('gzip'));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await box, z)), all = new Uint8Array(12 + c.length); all.set(iv); all.set(c, 12);
    const text = b64(all), n = Math.ceil(text.length / PART), id = hex(iv);
    return Array.from({ length: n }, (_, i) => `${id}.${i}.${n}.${text.slice(i * PART, (i + 1) * PART)}`);
  };
  const unpack = async events => { // 砌返齊嘅先要；解唔開嘅唔理
    const sets = {};
    for (const e of events) { const [id, i, n, t] = String(e.content).split('.'); if (t && +n > 0 && +n < 200) ((sets[id] ||= { n: +n, p: [] }).p[+i] = t); }
    const out = [];
    for (const { n, p } of Object.values(sets)) {
      if (p.length !== n || Object.keys(p).length !== n) continue;
      try { const b = unb64(p.join('')), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await box, b.subarray(12)); out.push(JSON.parse(new TextDecoder().decode(await pipe(z, new DecompressionStream('gzip'))))); } catch { /* 唔係我哋嘅 */ }
    }
    return out;
  };
  const sign = async (content, i, at) => {
    const tags = [['d', (await sha(`${key}|${device}|${i}`)).slice(0, 32)]], id = await sha(JSON.stringify([0, pub, at, KIND, tags, content]));
    return { id, pubkey: pub, created_at: at, kind: KIND, tags, content, sig: hex(await schnorr.signAsync(unhex(id), sec)) };
  };
  // 開一個站，讀晒屬於呢個密碼嘅嘢
  const open = url => new Promise((res, rej) => {
    let ws; try { ws = new WS(url); } catch (e) { return rej(e); }
    const events = [], acks = new Map(), t = setTimeout(() => fail(), wait);
    const fail = () => { clearTimeout(t); try { ws.close(); } catch { /* 已經閂咗 */ } rej(new Error('relay')); for (const f of acks.values()) f(false); acks.clear(); };
    ws.onerror = fail; ws.onclose = fail;
    ws.onopen = () => ws.send(JSON.stringify(['REQ', 'r', { kinds: [KIND], authors: [pub] }]));
    ws.onmessage = async m => {
      let x; try { x = JSON.parse(m.data); } catch { return; }
      if (x[0] === 'EVENT' && x[2]?.pubkey === pub) events.push(x[2]);
      else if (x[0] === 'CLOSED') fail();
      else if (x[0] === 'OK') { acks.get(x[1])?.(x[2] === true); acks.delete(x[1]); }
      else if (x[0] === 'EOSE') {
        clearTimeout(t); const got = await unpack(events);
        res({ got, last: Math.max(0, ...events.map(e => e.created_at)), close: () => ws.close(),
          put: evs => Promise.all(evs.map(e => new Promise(r => { const k = setTimeout(() => { acks.delete(e.id); r(false); }, wait); acks.set(e.id, v => { clearTimeout(k); r(v); }); try { ws.send(JSON.stringify(['EVENT', e])); } catch { r(false); } }))).then(a => a.every(Boolean)) });
      }
    };
  });
  return {
    // 三個站答咗之後，最多再等一陣其餘嗰啲
    async read() {
      const ok = []; let closed = false, left = relays.length;
      await new Promise(done => { for (const u of relays) open(u).then(r => { if (closed) return r.close(); ok.push(r); if (ok.length === 3) setTimeout(done, 1200); }, () => {}).finally(() => { if (!--left) done(); }); });
      closed = true;
      if (!ok.length) throw new SyncError('offline', '而家連唔到同步站，有網會自動再試');
      return ok;
    },
    async write(data, to) {
      const at = Math.max(Math.floor(Date.now() / 1000), ...to.map(r => r.last + 1)), evs = await Promise.all((await pack(data)).map((c, i) => sign(c, i, at)));
      return (await Promise.all(to.map(r => r.put(evs)))).filter(Boolean).length;
    },
  };
}

// 讀 → 合併 → 邊個站未有最新嗰份就寫。local.get() 交紀錄，local.merge(x) 合併入嚟。
export async function syncWith(net, local, device) {
  const rs = await net.read();
  try {
    const before = canon(local.get()), others = new Set();
    for (const r of rs) for (const x of r.got) { if (x.device !== device) others.add(x.device); try { local.merge(x.data); } catch { /* 壞嘅一份，唔理 */ } }
    const mine = local.get(), text = canon(mine), need = rs.filter(r => !r.got.some(x => canon(x.data) === text));
    const n = need.length ? await net.write(mine, need) : 0;
    if (n + rs.length - need.length < 1) throw new SyncError('busy', '同步站暫時唔收，遲啲會自動再試');
    return { pushed: n > 0, pulled: text !== before, others: others.size };
  } finally { for (const r of rs) try { r.close(); } catch { /* 已經閂咗 */ } }
}
