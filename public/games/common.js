import { h, esc, avatar } from '/js/ui.js';

/** Two-player scoreboard strip used by board games. */
export function versus(ctx, seats, turn, scores, colors, active = true) {
  const p = (i) => ({ id: seats[i], name: ctx.name(seats[i]) });
  const side = (i) => `<div class="vs-side ${active && turn === i ? 'on' : ''}" style="--c:${colors[i]}">
      ${avatar(p(i), 38)}<div><div class="vs-name">${esc(p(i).name)}${seats[i] === ctx.me ? ' (you)' : ''}</div><div class="vs-score">${scores[i] ?? 0}</div></div></div>`;
  return `<div class="vs">${side(0)}<div class="vs-mid">VS</div>${side(1).replace('class="vs-side', 'class="vs-side right')}</div>`;
}

export function resultCard(root, { title, sub, buttons }) {
  root.querySelector('.result-card')?.remove();
  const el = h(`<div class="result-card"><div class="box"><h2>${esc(title)}</h2><p>${esc(sub || '')}</p><div style="display:grid;gap:10px"></div></div></div>`);
  const wrap = el.querySelector('.box > div');
  for (const b of buttons || []) {
    const btn = h(`<button class="btn ${b.cls || ''}">${esc(b.label)}</button>`);
    btn.onclick = b.onClick;
    wrap.append(btn);
  }
  root.append(el);
  return el;
}

export const css = (id, text) => {
  if (document.getElementById(id)) return;
  const s = document.createElement('style'); s.id = id; s.textContent = text; document.head.append(s);
};

css('common-vs', `
.vs { display:flex; align-items:center; justify-content:center; gap:14px; padding:64px 14px 8px; }
.vs-side { display:flex; align-items:center; gap:10px; padding:8px 14px 8px 8px; border-radius:18px; background:rgba(255,255,255,.05); border:2px solid transparent; transition:.25s; min-width:0; }
.vs-side.right { flex-direction:row-reverse; padding:8px 8px 8px 14px; text-align:right; }
.vs-side.on { border-color:var(--c); box-shadow:0 0 0 4px color-mix(in srgb, var(--c) 25%, transparent), 0 10px 30px color-mix(in srgb, var(--c) 30%, transparent); background:rgba(255,255,255,.09); }
.vs-name { font-weight:700; font-size:14px; max-width:120px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.vs-score { font-weight:900; font-size:22px; line-height:1; color:var(--c); }
.vs-mid { font-weight:900; color:var(--muted); font-size:13px; }
@media (max-width:480px){ .vs-name{max-width:80px} .vs{gap:8px} }
`);

// ---------- computer opponent difficulty (solo games) ----------
export const LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
export function aiLevel(game) {
  try { return localStorage.getItem('parlor.ai.' + game) || 'medium'; } catch { return 'medium'; }
}
export function setAiLevel(game, lvl) { try { localStorage.setItem('parlor.ai.' + game, lvl); } catch { /* ignore */ } }
/** Difficulty picker for the solo lobby. */
export function difficultyLobby(el, game) {
  const paint = () => {
    const cur = aiLevel(game);
    el.innerHTML = `<div class="field"><label>Computer difficulty</label><div class="seg">${LEVELS.map(([k, l]) => `<button data-lvl="${k}" class="${cur === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
    el.querySelectorAll('[data-lvl]').forEach((b) => { b.onclick = () => { setAiLevel(game, b.dataset.lvl); paint(); }; });
  };
  paint();
}
/** Extra result-card buttons: rematch at a different difficulty. */
export function difficultyButtons(game, rematch) {
  const cur = aiLevel(game);
  return LEVELS.filter(([k]) => k !== cur).map(([k, l]) => ({ label: `Rematch on ${l}`, cls: 'ghost', onClick: () => { setAiLevel(game, k); rematch(); } }));
}
