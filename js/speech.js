// 朗讀同收音：全部用瀏覽器自己嘅功能，唔使 key、唔使錢。
const now = () => performance.now();
const synth = window.speechSynthesis;
const FEMALE = /female|sonia|libby|maisie|jenny|aria|michelle|ana\b|ava|emma|zira|hazel|susan|samantha|karen|moira|tessa|natasha|clara|serena|kate|fiona|victoria|allison/i;
const MALE = /\bmale|ryan|thomas|guy|christopher|eric|roger|steffan|george|david|mark|daniel|andrew|brian|william|liam|james|arthur|oliver|alex\b|fred|aaron|rishi/i;

let voices = [];
function loadVoices() {
  if (!synth) return;
  const score = v => (/natural|online/i.test(v.name) ? 40 : /premium|enhanced|siri/i.test(v.name) ? 30 : /google/i.test(v.name) ? 20 : 0) + (/en[-_]GB/i.test(v.lang) ? 3 : /en[-_]US/i.test(v.lang) ? 2 : 0);
  voices = synth.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a));
}
loadVoices();
synth?.addEventListener?.('voiceschanged', loadVoices);

export const listVoices = () => { loadVoices(); return voices; };
export const goodVoices = () => listVoices().some(v => /natural|online|google|premium|enhanced|siri/i.test(v.name));
export function pickVoice(gender, preferName) {
  listVoices();
  return voices.find(v => v.name === preferName) || voices.find(v => (gender === 'f' ? FEMALE : MALE).test(v.name)) || voices[0] || null;
}
// 兩個人對話一定要分得開：部機得一把聲就調高低音
export function pickPair(womanFirst, preferName) {
  const a = pickVoice(womanFirst ? 'f' : 'm', preferName); let b = pickVoice(womanFirst ? 'm' : 'f');
  if (a === b) b = voices.find(v => v !== a && v.lang === a?.lang) || voices.find(v => v !== a) || { base: a, pitch: womanFirst ? 0.65 : 1.4 };
  return [a, b];
}
// 房號讀 eight oh six，串字逐個字母讀
const spoken = t => t.replace(/\broom (\d)0(\d)\b/gi, (_, a, b) => `room ${NUM[a]} oh ${NUM[b]}`).replace(/\b(?:[A-Z]-){2,}[A-Z]\b/g, x => x.split('-').join(', '));
const NUM = ['oh', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

export function stopSpeaking() { synth?.cancel(); }
// 靜音：上課揀咗唔播聲
let muted = false;
export const setMuted = v => { muted = v; if (v) stopSpeaking(); };
export const isMuted = () => muted;

// 讀完先完成；瀏覽器有時唔會通知讀完，所以加埋時限
export function speak(text, { rate = 1, voice = null, onWord } = {}) {
  return new Promise(res => {
    if (!synth || !text || muted) return res(false);
    synth.cancel();
    const u = new SpeechSynthesisUtterance(onWord ? text : spoken(text)), v = voice && 'base' in voice ? voice.base : voice;
    u.lang = v?.lang?.replace('_', '-') || 'en-GB'; if (v) u.voice = v; u.rate = rate; u.pitch = voice?.pitch || 1;
    let done = false;
    const end = ok => { if (!done) { done = true; clearTimeout(t); res(ok); } };
    const t = setTimeout(() => { synth.cancel(); end(false); }, 2500 + (text.split(/\s+/).length / (1.7 * rate)) * 1000 * 1.6);
    u.onend = () => end(true); u.onerror = () => end(false);
    if (onWord) u.onboundary = e => { if (e.name === 'word' || !e.name) onWord(e.charIndex); };
    setTimeout(() => synth.speak(u), 40);
  });
}

const Rec = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = () => !!Rec();
const mobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);

// 開咪。返回 { promise, stop }；promise -> { alts, text, latency, dur, error }
export function listen({ maxWaitMs = 12000, silenceMs = 1600, maxMs = 30000, onText, onSpeech } = {}) {
  const R = Rec();
  if (!R) return { promise: Promise.resolve({ alts: [], text: '', error: 'unsupported' }), stop() {} };
  const r = new R();
  r.lang = 'en-GB'; r.interimResults = true; r.maxAlternatives = 3; r.continuous = !mobile;
  let base = [], stopped = false, begun = false, seen = '', t0 = now(), first = null, last = null, error = null, final = [], interim = '', ended = false, quiet, wait, cap, hard;
  let finish;
  const promise = new Promise(res => { finish = res; });
  const stop = () => { stopped = true; try { r.stop(); } catch { /* 已經停咗 */ } clearTimeout(hard); hard = setTimeout(end, 1500); };
  const heard = () => { if (first == null) { first = now(); clearTimeout(wait); onSpeech?.(); } last = now(); clearTimeout(quiet); quiet = setTimeout(stop, silenceMs); };
  function end() {
    if (ended) return; ended = true;
    [quiet, wait, cap, hard].forEach(clearTimeout);
    const join = k => [...base.map(x => x[k] || x[0]), ...final.map(x => x[k] || x[0]), interim].join(' ').replace(/\s+/g, ' ').trim();
    const alts = [...new Set([join(0), join(1), join(2)])].filter(Boolean);
    finish({ alts, text: alts[0] || '', latency: first == null ? null : Math.round(first - t0), dur: first == null ? 0 : Math.max(400, last - first), error: alts.length ? null : (error || 'no-speech') });
  }
  r.onstart = () => { if (begun) { quiet = setTimeout(stop, silenceMs); return; } begun = true; t0 = now(); wait = setTimeout(stop, maxWaitMs); cap = setTimeout(stop, maxMs); };
  r.onresult = e => {
    final = []; interim = '';
    for (const x of e.results) { if (x.isFinal) final.push([...x].map(a => a.transcript)); else interim += ' ' + x[0].transcript; }
    // Edge 靜音時會交空白結果，唔可以當有人開口；同一段字重複送嚟亦唔當新聲
    const got = [...final.map(x => x[0]), interim].join(' ').trim();
    if (got && got !== seen) { seen = got; heard(); }
    onText?.([...base.map(x => x[0]), ...final.map(x => x[0]), interim].join(' ').trim());
  };
  r.onerror = e => { error = { 'not-allowed': 'denied', 'service-not-allowed': 'denied', 'audio-capture': 'nomic', network: 'network' }[e.error] || e.error; };
  // 手機一停頓就會自己收線：未夠靜就接住收，唔好食咗第二句
  r.onend = () => {
    if (mobile && !stopped && !ended && seen) {
      if (interim.trim()) final.push([interim.trim()]);
      base.push(...final); final = []; interim = ''; seen = ''; clearTimeout(quiet);
      try { r.start(); return; } catch { /* 接唔到就用已經收到嘅 */ }
    }
    end();
  };
  try { r.start(); } catch { error = 'busy'; end(); }
  return { promise, stop };
}

// 錄低自己把聲（收音認字用唔到嗰陣，自己聽返對比）
export async function record() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mr = new MediaRecorder(stream), chunks = [];
  mr.ondataavailable = e => chunks.push(e.data);
  const done = new Promise(res => { mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }))); }; });
  mr.start();
  return { stop: () => { if (mr.state !== 'inactive') mr.stop(); return done; } };
}
