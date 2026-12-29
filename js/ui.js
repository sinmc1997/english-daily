// 畫面小工具
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v; // 只用喺自己寫死嘅 SVG
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'checked' || k === 'selected' || k === 'disabled') el[k] = !!v;
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
export const root = () => document.getElementById('app');
export function mount(el) { root().replaceChildren(el); }

const P = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  chart: '<path d="M4 19h16M6 15l4-5 3 3 5-7"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18V6L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18V6L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  keys: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
};
export const icon = n => h('span', { class: 'icon', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>` });

let tt;
export function toast(msg) {
  let t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600);
}

export function chips(items, value, onchange, multi = false) {
  let cur = multi ? [...value] : value;
  const box = h('div', { class: 'chips' });
  const btns = items.map(([v, name]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(multi ? cur.includes(v) : cur === v), onclick: () => {
    if (multi) cur = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]; else cur = v;
    btns.forEach((b, i) => b.setAttribute('aria-pressed', String(multi ? cur.includes(items[i][0]) : cur === items[i][0])));
    onchange(cur);
  } }, name));
  box.append(...btns); return box;
}
