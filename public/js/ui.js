// Small DOM + identity helpers used across pages.
export const $ = (sel, root = document) => root.querySelector(sel);
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function store(k, v) {
  try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private mode */ }
  return v;
}
export function myId() {
  let id = store('parlor.pid') || sessionStorage.getItem?.('parlor.pid');
  if (!id) {
    id = 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    store('parlor.pid', id);
    try { sessionStorage.setItem('parlor.pid', id); } catch { /* ignore */ }
  }
  return id;
}
export const myName = () => store('parlor.name') || '';
export const setMyName = (n) => store('parlor.name', String(n).trim().slice(0, 18));

let toastWrap;
export function toast(msg, ms = 2600) {
  if (!toastWrap) { toastWrap = h('<div class="toast-wrap"></div>'); document.body.append(toastWrap); }
  const t = h(`<div class="toast">${esc(msg)}</div>`);
  toastWrap.append(t);
  setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, ms);
}

const COLORS = ['#5b8cff', '#ff5d7a', '#2bd576', '#ffb02e', '#a96bff', '#1fc7d4', '#ff7a3d', '#e05bd0'];
export function avatarColor(id) {
  let h2 = 0; for (const c of String(id)) h2 = (h2 * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS[h2 % COLORS.length];
}
export const avatar = (p, size = 32) => `<div class="avatar" style="width:${size}px;height:${size}px;background:${avatarColor(p.id)}">${esc((p.name || '?')[0].toUpperCase())}</div>`;

export function modal(html, { dismiss = true } = {}) {
  const back = h(`<div class="modal-back"><div class="modal">${html}</div></div>`);
  if (dismiss) back.addEventListener('click', (e) => { if (e.target === back) back.remove(); });
  document.body.append(back);
  return back;
}

export function askName(title = 'What should we call you?') {
  return new Promise((resolve) => {
    const m = modal(`<h2>${esc(title)}</h2><p>Your friends will see this name.</p>
      <form><div class="field"><input class="input" name="n" maxlength="18" placeholder="Your name" autocomplete="nickname" required value="${esc(myName())}"></div>
      <button class="btn block" type="submit">Let's play</button></form>`, { dismiss: false });
    const input = m.querySelector('input');
    setTimeout(() => input.focus(), 50);
    m.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const n = input.value.trim();
      if (!n) return;
      setMyName(n); m.remove(); resolve(n);
    });
  });
}

export const ICONS = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7M16 6l-4-4-4 4M12 2v13"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
};
