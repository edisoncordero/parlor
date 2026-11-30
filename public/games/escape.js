import { css } from './common.js';
import { esc, h } from '/js/ui.js';
import { SCENARIOS, BY_THEME, CHARACTERS, txt } from '/shared/escape-scenarios.js';
import { startAmbience, stopAmbience, setIntensity } from '/js/sfx.js';
import { createEscape3D } from './escape3d.js';

const IMG = (name) => `/assets/horror/${name}.webp`;
const coverOf = (sc) => sc.coverUrl || IMG(sc.cover);

css('esc', `
.esc { position:absolute; inset:0; background:#000; overflow:hidden; user-select:none; -webkit-user-select:none; touch-action:none; }
.esc-ov.dim { background:rgba(0,0,0,.78); backdrop-filter:blur(3px); }
.esc-hud { position:absolute; top:56px; left:0; right:0; z-index:6; display:flex; justify-content:center; gap:10px; pointer-events:none; padding:0 10px; }
.esc-box { background:rgba(0,0,0,.6); border:1px solid rgba(255,255,255,.12); border-radius:14px; padding:6px 14px; backdrop-filter:blur(6px); display:flex; align-items:center; gap:10px; }
.esc-timer { font:400 30px 'Special Elite', monospace; color:#e8e2d0; min-width:96px; text-align:center; }
.esc-timer.low { color:#ff2a2a; text-shadow:0 0 14px rgba(255,0,0,.8); animation:pulse 1s infinite; }
.esc-title { font:400 15px 'Special Elite', monospace; color:#cfc6b0; }
.esc-lives { display:flex; gap:4px; font-size:18px; }
.esc-lives .dead { filter:grayscale(1); opacity:.3; }
.esc-code { font:400 18px 'Special Elite', monospace; color:#ff4a4a; letter-spacing:4px; }
.esc-log { position:absolute; left:12px; bottom:16px; z-index:6; display:grid; gap:4px; max-width:min(300px, 40vw); pointer-events:none; }
.esc-log div { font:400 12px 'Special Elite', monospace; color:#d8cfbd; background:rgba(0,0,0,.55); padding:5px 9px; border-radius:8px; animation:pop .3s; }
.esc-ov { position:absolute; inset:0; z-index:20; display:grid; place-items:center; padding:16px; cursor:default; }
.esc-ov { overflow:auto; }
@media (max-height:520px) { .intro h1 { font-size:32px !important; margin-bottom:6px; } .intro p { font-size:13px !important; margin-bottom:12px; } }
.esc-ov.dim { background:rgba(0,0,0,.78); backdrop-filter:blur(3px); }
.paper { width:min(440px, 100%); max-height:80vh; overflow:auto; padding:26px 26px 22px; color:#222; font:400 17px/1.5 'Special Elite', monospace; white-space:pre-wrap; position:relative; box-shadow:0 30px 60px rgba(0,0,0,.7); transform:rotate(-1.2deg); }
.paper.note { background:repeating-linear-gradient(180deg, #f8f4e6 0 27px, #c9d6e8 27px 28px); border-left:3px solid #e8a0a0; }
.paper.receipt { background:#f4f2ec; font-family:'Courier New', monospace; font-size:14px; width:min(330px,100%); transform:rotate(1deg); clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),95% 100%,90% calc(100% - 10px),85% 100%,80% calc(100% - 10px),75% 100%,70% calc(100% - 10px),65% 100%,60% calc(100% - 10px),55% 100%,50% calc(100% - 10px),45% 100%,40% calc(100% - 10px),35% 100%,30% calc(100% - 10px),25% 100%,20% calc(100% - 10px),15% 100%,10% calc(100% - 10px),5% 100%,0 calc(100% - 10px)); }
.paper.tag { background:#d9b77a; border-radius:6px 30px 30px 6px; }
.paper.tag::before { content:''; position:absolute; right:22px; top:50%; width:16px; height:16px; border-radius:50%; background:#111; transform:translateY(-50%); box-shadow:0 0 0 4px #c9a25e; }
.paper.photo { background:#fbfbf8; padding:18px 18px 26px; }
.paper h3 { margin:0 0 10px; font:400 20px 'Special Elite', monospace; color:#7a1010; text-transform:uppercase; }
.paper .by { font-size:12px; color:#666; margin-top:12px; }
.paper .close { position:absolute; right:10px; top:8px; font:700 22px Inter; color:#555; cursor:pointer; }
.lock { width:min(420px,100%); background:linear-gradient(180deg,#2a2a2e,#121214); border:2px solid #4a4a52; border-radius:22px; padding:22px; text-align:center; box-shadow:0 30px 80px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.1); }
.lock h3 { margin:0 0 4px; font:400 22px 'Special Elite', monospace; color:#e6dcc4; }
.lock p { margin:0 0 16px; color:#a39a86; font:400 14px 'Special Elite', monospace; }
.wheels { display:flex; gap:8px; justify-content:center; margin:6px 0 18px; }
.wheel { display:flex; flex-direction:column; align-items:center; gap:4px; }
.wheel button { width:46px; height:30px; border-radius:8px; background:#3a3a40; color:#ddd; font-weight:900; }
.wheel .val { width:52px; height:66px; border-radius:10px; display:grid; place-items:center; font:900 34px 'Courier New', monospace; color:#1a1208; background:linear-gradient(180deg,#8a6a2a,#e8c873 30%,#f8e3a0 50%,#e8c873 70%,#8a6a2a); box-shadow:inset 0 3px 6px rgba(0,0,0,.5); }
.keypad { display:grid; grid-template-columns:repeat(3,64px); gap:10px; justify-content:center; margin:10px 0 16px; }
.keypad button { height:56px; border-radius:12px; font:900 22px Inter; color:#eee; background:linear-gradient(180deg,#4a4a52,#2a2a30); box-shadow:inset 0 -3px 0 rgba(0,0,0,.4), 0 4px 10px rgba(0,0,0,.4); }
.keypad button:active { transform:translateY(2px); }
.kp-screen { font:900 34px 'Courier New', monospace; letter-spacing:10px; background:#0a1a0a; color:#43ff6a; text-shadow:0 0 10px #2bff55; border-radius:10px; padding:8px; margin-bottom:6px; min-height:56px; }
.suspects { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:12px 0; }
.suspect { background:#e9e4d6; color:#222; border-radius:8px; padding:10px 8px; cursor:pointer; font:400 13px 'Special Elite', monospace; transition:transform .15s; }
.suspect:hover { transform:translateY(-4px) rotate(-1deg); }
.suspect .sil { height:90px; border-radius:6px; margin-bottom:8px; background:linear-gradient(180deg,#9aa3ad 0 20%, #c5ccd3 20% 40%, #9aa3ad 40% 60%, #c5ccd3 60% 80%, #9aa3ad 80%); position:relative; overflow:hidden; }
.suspect .sil::after { content:''; position:absolute; left:50%; bottom:-14px; width:70%; height:110%; transform:translateX(-50%); background:radial-gradient(circle at 50% 28%, #1b1b1b 22%, transparent 23%), radial-gradient(ellipse at 50% 100%, #1b1b1b 48%, transparent 49%); }
.suspect b { display:block; font-size:14px; margin-bottom:4px; }
.case-file { width:min(520px,100%); max-height:80vh; overflow:auto; background:#c9a86a; border-radius:8px 8px 14px 14px; padding:20px; color:#2a1d0b; font:400 15px 'Special Elite', monospace; box-shadow:0 30px 80px rgba(0,0,0,.8); }
.case-file h2 { margin:0 0 12px; font:400 24px 'Special Elite', monospace; }
.case-file .item { background:#f4eedf; padding:10px 12px; border-radius:6px; margin-bottom:8px; white-space:pre-wrap; font-size:13px; }
.case-file .item b { color:#7a1010; }
.intro { text-align:center; max-width:640px; }
.intro h1 { margin:0 0 14px; font:400 clamp(34px,8vw,64px) Creepster, serif; color:#b30000; text-shadow:0 0 24px rgba(160,0,0,.6); letter-spacing:2px; }
.esc.crime .intro h1 { font-family:'Special Elite', monospace; color:#f2e2b8; text-shadow:none; letter-spacing:0; }
.intro p { font:400 17px/1.6 'Special Elite', monospace; color:#ddd; margin:0 0 24px; }
.ending { position:absolute; inset:0; z-index:30; display:grid; place-items:center; text-align:center; padding:20px; background-size:cover; background-position:center; cursor:default; }
.ending::before { content:''; position:absolute; inset:0; background:radial-gradient(circle, rgba(0,0,0,.35), rgba(0,0,0,.9)); }
.ending > div { position:relative; }
.ending h1 { font:400 clamp(40px,10vw,90px) Creepster, serif; margin:0; color:#f4e6c0; text-shadow:0 0 30px rgba(0,0,0,.9); }
.ending.dead h1 { font-family:Nosifer, Creepster, serif; color:#b30000; }
.ending p { font:400 18px 'Special Elite', monospace; color:#e7dcc6; }
.theme-cards { display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; }
.theme-card { position:relative; height:150px; border-radius:16px; overflow:hidden; border:2px solid transparent; cursor:pointer; text-align:left; }
.theme-card.on { border-color:#ff3b3b; box-shadow:0 0 0 4px rgba(255,59,59,.2); }
.theme-card .ph { position:absolute; inset:0; background-size:cover; background-position:center 35%; }
.theme-card .ph::after { content:''; position:absolute; inset:0; background:linear-gradient(180deg, transparent 30%, rgba(0,0,0,.85)); }
.theme-card .tx { position:absolute; left:12px; bottom:10px; right:10px; }
.theme-card .tx b { display:block; font:400 22px Creepster, serif; color:#e01818; letter-spacing:1px; }
.theme-card.crime .tx b { font-family:'Special Elite', monospace; color:#f2d95c; font-size:19px; }
.theme-card .tx span { font-size:12px; color:#ccc; }
.warn { font-size:12px; color:#ffb4b4; background:rgba(255,0,0,.08); border:1px solid rgba(255,60,60,.25); border-radius:12px; padding:8px 12px; margin-bottom:12px; }
.switches { display:flex; gap:12px; justify-content:center; margin:10px 0 18px; }
.switches button { width:56px; height:96px; border-radius:10px; background:linear-gradient(180deg,#3a3a40,#1a1a1e); position:relative; box-shadow:inset 0 0 0 2px #555; }
.switches button i { position:absolute; left:14px; right:14px; height:40px; border-radius:6px; background:linear-gradient(180deg,#d8d8d8,#8a8a8a); transition:top .15s; top:10px; }
.switches button.down i { top:46px; }
.switches button span { position:absolute; bottom:-20px; left:0; right:0; font:700 11px Inter; color:#aaa; }
.tl { display:grid; gap:8px; margin:12px 0 16px; text-align:left; }
.tl button { padding:10px 12px; border-radius:10px; background:#e9e4d6; color:#222; font:400 14px 'Special Elite', monospace; text-align:left; }
.tl button.picked { background:#8fd19e; }
.tl button b { display:inline-block; width:22px; }
.case-pick { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:8px; margin-bottom:12px; }
.case-pick button { position:relative; height:110px; border-radius:14px; overflow:hidden; text-align:left; border:2px solid transparent; background:#111; }
.case-pick button.on { border-color:#ff3b3b; box-shadow:0 0 0 3px rgba(255,59,59,.2); }
.case-pick .ph { position:absolute; inset:0; background-size:cover; background-position:center 35%; }
.case-pick .ph::after { content:''; position:absolute; inset:0; background:linear-gradient(180deg,transparent 25%,rgba(0,0,0,.9)); }
.case-pick .tx { position:absolute; left:9px; right:8px; bottom:7px; font:700 12.5px Inter; color:#fff; line-height:1.2; }
.case-pick .rand .ph { background:radial-gradient(circle at 50% 40%, #3a0d0d, #0a0303); display:grid; place-items:center; font-size:40px; }
.case-blurb { font-size:13px; color:#bbb; margin:-4px 0 12px; min-height:18px; }
.reward-note { position:absolute; left:50%; top:62px; transform:translateX(-50%); z-index:9; }
`);

let root, ctx, S = null, SC = null, e3 = null, els = {}, lastScareN = 0, introShown = -1, alarmSeen = 0, ambKind = null, endShown = null, rewardsSeen = 0, frameT = 0;

function overlay(html) {
  closeOverlay(false);
  const o = h(`<div class="esc-ov dim">${html}</div>`);
  o.addEventListener('pointerdown', (e) => e.stopPropagation());
  o.addEventListener('click', (e) => { if (e.target === o) closeOverlay(); });
  ['keydown', 'keyup'].forEach((t) => o.addEventListener(t, (e) => e.stopPropagation()));
  root.append(o); els.ov = o; return o;
}
function closeOverlay(resume = true) {
  const had = !!els.ov; els.ov?.remove(); els.ov = null;
  if (had && resume && e3 && S?.phase === 'play') e3.resumeLock();
}
function showCard(card) {
  const c = { ...card, title: txt(card.title, S.v), body: txt(card.body, S.v) };
  const o = overlay(`<div class="paper ${c.kind || 'note'}"><span class="close">×</span><h3>${esc(c.title)}</h3>${c.img ? `<img src="${IMG(c.img)}" style="width:100%;border-radius:4px;margin-bottom:10px">` : ''}${esc(c.body)}</div>`);
  o.querySelector('.close').onclick = () => closeOverlay();
}
function openPuzzle(p) {
  if (!p) return;
  const R = SC.rooms[S.room];
  if (S.flags[p.sets]) { ctx.toast('Already solved.'); closeOverlay(); return; }
  const send = (answer) => { ctx.send({ type: 'answer', room: R.id, puzzle: p.id, answer }); closeOverlay(); };
  ctx.sfx.click();
  if (p.kind === 'accuse') {
    const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>A wrong accusation costs you time.</p>
      <div class="suspects">${p.options.map((x) => `<div class="suspect" data-s="${x.id}"><div class="sil"></div><b>${esc(x.name)}</b>${esc(x.desc)}</div>`).join('')}</div>
      <button class="btn small ghost" data-x>Not yet</button></div>`);
    o.querySelectorAll('[data-s]').forEach((d) => d.onclick = () => send(d.dataset.s));
    o.querySelector('[data-x]').onclick = () => closeOverlay();
    return;
  }
  if (p.kind === 'switches') {
    const st = Array(p.len).fill(0);
    const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>Flip them, then pull the main lever.</p><div class="switches">${st.map((_, i) => `<button data-i="${i}" class="down"><i></i><span>${i + 1}</span></button>`).join('')}</div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:28px"><button class="btn small ghost" data-x>Back</button><button class="btn small red" data-go>Pull the main lever</button></div></div>`);
    o.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => { const i = +b.dataset.i; st[i] ^= 1; b.classList.toggle('down', !st[i]); ctx.sfx.tick(); });
    o.querySelector('[data-go]').onclick = () => send(st.join(''));
    o.querySelector('[data-x]').onclick = () => closeOverlay();
    return;
  }
  if (p.kind === 'timeline') {
    const items = p.items(S.v).map((x) => ({ ...x, text: txt(x.text, S.v) }));
    const shuffled = items.slice().sort(() => Math.random() - 0.5);
    const order = [];
    const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>Tap the events in order. Watch the times — they're written differently.</p><div class="tl">${shuffled.map((x) => `<button data-id="${x.id}"><b></b>${esc(x.text)}</button>`).join('')}</div>
      <div style="display:flex;gap:10px;justify-content:center"><button class="btn small ghost" data-reset>Reset</button><button class="btn small ghost" data-x>Back</button></div></div>`);
    o.querySelectorAll('[data-id]').forEach((b) => b.onclick = () => {
      if (order.includes(b.dataset.id)) return;
      order.push(b.dataset.id); b.classList.add('picked'); b.querySelector('b').textContent = order.length + '.'; ctx.sfx.tick();
      if (order.length === items.length) setTimeout(() => send(order.join('')), 300);
    });
    o.querySelector('[data-reset]').onclick = () => { order.length = 0; o.querySelectorAll('[data-id]').forEach((b) => { b.classList.remove('picked'); b.querySelector('b').textContent = ''; }); };
    o.querySelector('[data-x]').onclick = () => closeOverlay();
    return;
  }
  if (p.kind === 'digits' && p.style === 'keypad') {
    let code = '';
    const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>Enter the ${p.len}-digit code.</p><div class="kp-screen" data-scr>${'•'.repeat(p.len)}</div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⏎'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div><button class="btn small ghost" data-x>Back away</button></div>`);
    const scr = o.querySelector('[data-scr]');
    o.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => {
      const k = b.dataset.k; ctx.sfx.tick();
      if (k === 'C') code = ''; else if (k === '⏎') { if (code.length === p.len) send(code); return; } else if (code.length < p.len) code += k;
      scr.textContent = code.padEnd(p.len, '•');
    });
    o.querySelector('[data-x]').onclick = () => closeOverlay();
    return;
  }
  const alpha = p.kind === 'word' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('') : '0123456789'.split('');
  const ans = Array(p.len).fill(0);
  const o = overlay(`<div class="lock"><h3>${esc(p.prompt)}</h3><p>${p.kind === 'word' ? 'Spin the letters.' : 'Spin the dials.'}</p>
    <div class="wheels">${ans.map((_, i) => `<div class="wheel"><button data-up="${i}">▲</button><div class="val" data-v="${i}">${alpha[0]}</div><button data-dn="${i}">▼</button></div>`).join('')}</div>
    <div style="display:flex;gap:10px;justify-content:center"><button class="btn small ghost" data-x>Back</button><button class="btn small red" data-try>Try it</button></div></div>`);
  const paint = () => ans.forEach((x, i) => { o.querySelector(`[data-v="${i}"]`).textContent = alpha[x]; });
  o.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; ans[i] = (ans[i] + 1) % alpha.length; ctx.sfx.tick(); paint(); });
  o.querySelectorAll('[data-dn]').forEach((b) => b.onclick = () => { const i = +b.dataset.dn; ans[i] = (ans[i] - 1 + alpha.length) % alpha.length; ctx.sfx.tick(); paint(); });
  o.querySelector('[data-try]').onclick = () => send(ans.map((x) => alpha[x]).join(''));
  o.querySelector('[data-x]').onclick = () => closeOverlay();
}
function openCaseFile() {
  const items = [];
  SC.rooms.slice(0, S.room + 1).forEach((r) => {
    for (const o of r.objects || []) if (o.card && S.found[o.id]) items.push({ title: txt(o.card.title, S.v), body: txt(o.card.body, S.v) });
    for (const p of r.puzzles || []) if (p.reward && S.flags[p.sets]) items.push({ title: txt(p.reward.title, S.v), body: txt(p.reward.body, S.v) });
  });
  const o = overlay(`<div class="case-file"><h2>📁 ${esc(SC.title)}</h2>${items.length ? items.map((e) => `<div class="item"><b>${esc(e.title)}</b>\n${esc(e.body)}</div>`).join('') : '<div class="item">Nothing logged yet. Look for yellow evidence markers and press E.</div>'}<button class="btn small" data-x style="margin-top:6px">Close</button></div>`);
  o.querySelector('[data-x]').onclick = () => closeOverlay();
}
function renderHud() {
  if (!S || S.phase === 'lobby') { els.hud.innerHTML = ''; els.tool.innerHTML = ''; els.log.innerHTML = ''; return; }
  const R = SC.rooms[Math.min(S.room, SC.rooms.length - 1)];
  const horror = SC.theme === 'horror';
  const lives = horror ? `<div class="esc-lives">${Array.from({ length: SC.lives[S.diff] }, (_, i) => `<span class="${i < S.lives ? '' : 'dead'}">🕯️</span>`).join('')}</div>` : '';
  const code = horror && S.v.code ? `<div class="esc-code">${S.v.code.map((d, i) => (i <= S.room && SC.rooms.slice(0, S.room + 1).some((r) => r.digit?.i === i) ? d : '_')).join(' ')}</div>` : '';
  els.hud.innerHTML = `<div class="esc-box"><div class="esc-timer" data-t>--:--</div></div><div class="esc-box"><div class="esc-title">${esc(R.title)} · ${Math.min(S.room + 1, SC.rooms.length)}/${SC.rooms.length}</div>${lives}${code}</div>`;
  els.tool.innerHTML = horror ? '' : `<button class="btn small ghost" data-case>📁 Case file</button>`;
  els.tool.querySelector('[data-case]')?.addEventListener('click', (e) => { e.stopPropagation(); openCaseFile(); });
  els.log.innerHTML = (S.log || []).slice(-4).map((l) => `<div>${esc(l.t)}</div>`).join('');
}
function showIntro() {
  const horror = SC.theme === 'horror';
  const coarse = matchMedia('(pointer: coarse)').matches;
  const o = overlay(`<div class="intro"><h1>${esc(SC.title)}</h1><p>${esc(SC.intro)}</p><button class="btn ${horror ? 'red' : ''}" data-go>${horror ? "I'm ready" : 'Start the investigation'}</button>
    <p style="font-size:13px;opacity:.7;margin-top:16px">${horror ? '🎧 Headphones on. ' : ''}${coarse ? 'Left thumb: walk · Right thumb: look · USE: interact' : 'WASD: walk · Mouse: look · Shift: run · E or click: interact'}${horror ? '' : ' · F: UV light (once you find one)'}</p></div>`);
  o.classList.add('intro-ov');
  o.querySelector('[data-go]').onclick = () => closeOverlay();
}
function showEnding(kind) {
  root.querySelector('.ending')?.remove();
  const timeStr = S.finishMs ? `${Math.floor(S.finishMs / 60000)}:${String(Math.floor(S.finishMs / 1000) % 60).padStart(2, '0')}` : '';
  const horror = SC.theme === 'horror';
  const bg = kind === 'dead' ? coverOf(SC) : (SC.escapeUrl || IMG(SC.escapeImg));
  const host = ctx.isHost();
  const el = h(`<div class="ending ${kind}" style="background-image:url(${bg})"><div>
    <h1>${kind === 'dead' ? (horror ? 'YOU DIED' : "TIME'S UP") : (horror ? 'YOU ESCAPED' : 'CASE CLOSED')}</h1>
    <p>${kind === 'dead' ? (horror ? (S.deadReason === 'time' ? 'The clock ran out. They were already in the room.' : 'You ran into them one too many times.') : 'The trail went cold. The culprit walks free.') : `${esc(txt(SC.escapeText, S.v))} ${timeStr ? `Time: ${timeStr}.` : ''}`}</p>
    ${host ? '<button class="btn red" data-again>Play another</button>' : '<p style="font-size:14px;opacity:.7">Waiting for the host…</p>'}
  </div></div>`);
  root.append(el);
  el.querySelector('[data-again]')?.addEventListener('click', () => ctx.send({ type: 'lobby' }));
  stopAmbience(); ambKind = null;
  if (kind === 'escaped') { ctx.sfx.win(); if (!horror) ctx.sfx.siren(); }
}
function tick() {
  requestAnimationFrame(tick);
  if (!S || S.phase !== 'play') return;
  const left = S.endsAt - ctx.now();
  const t = els.hud.querySelector('[data-t]');
  if (t) { const s2 = Math.max(0, Math.ceil(left / 1000)); t.textContent = `${String(Math.floor(s2 / 60)).padStart(2, '0')}:${String(s2 % 60).padStart(2, '0')}`; t.classList.toggle('low', left < 60000); }
  const total = SC.minutes[S.diff] * 60000;
  if (++frameT % 15 === 0) setIntensity(1 - Math.max(0, left) / total + (left < 60000 ? 0.25 : 0));
  if (left <= -1500 && frameT % 90 === 0) ctx.send({ type: 'timeout' });
}

export default {
  startLabel: 'Begin',
  mount(stage, c) {
    ctx = c;
    root = document.createElement('div'); root.className = 'esc';
    root.innerHTML = '<div class="esc-hud"></div><div class="esc-tool"></div><div class="esc-log"></div>';
    stage.append(root);
    els = { hud: root.querySelector('.esc-hud'), tool: root.querySelector('.esc-tool'), log: root.querySelector('.esc-log') };
    for (const id of Object.keys(CHARACTERS)) { const a = new Image(); a.src = IMG('facecut_' + id); }
    requestAnimationFrame(tick);
    window.__esc = { send: (a) => ctx.send(a), get s() { return S; } };
  },
  lobby(el, s, c) {
    const host = c.isHost();
    const list = BY_THEME[s.theme];
    const chosen = s.scenario === 'random' ? null : SCENARIOS[s.scenario];
    el.innerHTML = `<div class="theme-cards">
      <button class="theme-card horror ${s.theme === 'horror' ? 'on' : ''}" data-th="horror" ${host ? '' : 'disabled'}><div class="ph" style="background-image:url(${IMG('scene_74')})"></div><div class="tx"><b>Horror</b><span>3 haunted escapes · jump scares</span></div></button>
      <button class="theme-card crime ${s.theme === 'crime' ? 'on' : ''}" data-th="crime" ${host ? '' : 'disabled'}><div class="ph" style="background-image:url(${IMG('scene_70')});filter:grayscale(.6) contrast(1.2)"></div><div class="tx"><b>CRIME SCENE</b><span>3 cases · find the culprit</span></div></button>
    </div>
    <div class="field"><label>${s.theme === 'horror' ? 'House' : 'Case'}</label><div class="case-pick">
      <button class="rand ${s.scenario === 'random' ? 'on' : ''}" data-sc="random" ${host ? '' : 'disabled'}><div class="ph">🎲</div><div class="tx">Surprise me</div></button>
      ${list.map((id) => `<button class="${s.scenario === id ? 'on' : ''}" data-sc="${id}" ${host ? '' : 'disabled'}><div class="ph" style="background-image:url(${coverOf(SCENARIOS[id])})"></div><div class="tx">${esc(SCENARIOS[id].title)}</div></button>`).join('')}
    </div><div class="case-blurb">${chosen ? esc(chosen.blurb) : 'A random ' + (s.theme === 'horror' ? 'house' : 'case') + ' — codes, clues and culprits change every game.'}</div></div>
    <div class="field"><label>Difficulty</label><div class="seg">
      <button data-d="survivor" class="${s.diff === 'survivor' ? 'on' : ''}" ${host ? '' : 'disabled'}>${s.theme === 'horror' ? 'Survivor · 3 lives' : 'Detective'}</button>
      <button data-d="nightmare" class="${s.diff === 'nightmare' ? 'on' : ''}" ${host ? '' : 'disabled'}>${s.theme === 'horror' ? 'Nightmare · 1 life' : 'Hard-boiled · less time'}</button></div></div>
    ${s.theme === 'horror' ? '<div class="warn">⚠️ Jump scares, screaming and flashing images. Headphones recommended.</div>' : ''}`;
    if (!host) return;
    el.querySelectorAll('[data-th]').forEach((b) => b.onclick = () => c.send({ type: 'theme', theme: b.dataset.th }));
    el.querySelectorAll('[data-sc]').forEach((b) => b.onclick = () => c.send({ type: 'theme', scenario: b.dataset.sc }));
    el.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => c.send({ type: 'theme', diff: b.dataset.d }));
  },
  update({ s }) {
    S = s; SC = SCENARIOS[s.sc];
    if (s.phase === 'lobby') {
      root.querySelector('.ending')?.remove(); closeOverlay(false);
      if (e3) { e3.destroy(); e3 = null; }
      stopAmbience(); ambKind = null; endShown = null; lastScareN = s.scare?.n || 0;
      renderHud();
      return;
    }
    if (!e3) {
      e3 = createEscape3D(root, ctx, {
        exit: (id) => ctx.send({ type: 'exit', room: SC.rooms[S.room].id, exit: id }),
        act: (id) => ctx.send({ type: 'act', room: SC.rooms[S.room].id, obj: id }),
        caught: (ch) => ctx.send({ type: 'caught', room: SC.rooms[S.room].id, char: ch }),
        timeout: () => ctx.send({ type: 'timeout' }),
        card: showCard,
        puzzle: openPuzzle,
      });
      root.prepend(e3.root);
    }
    e3.update(s);
    if (s.phase === 'play' && ambKind !== s.theme) { startAmbience(s.theme); ambKind = s.theme; }
    if (s.phase === 'play' && introShown !== s.startedAt) {
      introShown = s.startedAt; endShown = null; root.querySelector('.ending')?.remove();
      lastScareN = s.scare?.n || 0; alarmSeen = s.alarm || 0; rewardsSeen = s.rewards.length;
      showIntro();
    }
    renderHud();
    if (s.scare && s.scare.n !== lastScareN) { lastScareN = s.scare.n; closeOverlay(false); e3.scare(s.scare.char, s.phase === 'dead', s.lives); }
    if ((s.alarm || 0) > alarmSeen) { alarmSeen = s.alarm; ctx.sfx.alarm(); ctx.toast(`Wrong — −${SC.penalty?.[s.diff] || 45} seconds`); }
    if (s.rewards.length > rewardsSeen) {
      const rw = s.rewards[s.rewards.length - 1]; rewardsSeen = s.rewards.length;
      const p = SC.rooms.find((r) => r.id === rw.room)?.puzzles.find((x) => x.id === rw.puzzle);
      if (p?.reward) setTimeout(() => showCard(p.reward), 500);
    }
    if ((s.phase === 'dead' || s.phase === 'escaped') && endShown !== s.phase) {
      endShown = s.phase;
      setTimeout(() => showEnding(s.phase), s.phase === 'dead' && SC.theme === 'horror' ? 4300 : 600);
    }
  },
};
