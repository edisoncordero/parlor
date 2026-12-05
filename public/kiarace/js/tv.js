// Kia Quiz Race — TV: QR lobby, live neon race map with emoji racers, results and coaching report.
import { ROSTER, hex, fmtT, ordinal, esc } from './common.js';
import { Music } from './music.js';

const $ = (s) => document.querySelector(s);
const code = (new URLSearchParams(location.search).get('c') || '').toUpperCase();
const token = localStorage.getItem('kiaAdminToken') || '';
const carName = (id) => (ROSTER.find(c => c.id === id) || {}).short || id;
const S = { race: null, players: new Map(), snaps: [], offset: 0, admin: false, events: [] };
const socket = io('/kiarace', { transports: ['websocket', 'polling'] });
// music: lobby songs on the waiting screen and results, race songs from the countdown on
const music = new Music({ volume: 0.9 });
const mUI = () => {
  const b = $('#tvMusic'), any = music.tracks.length; b.hidden = !any; if (!any) return;
  b.classList.toggle('off', !music.on);
  b.textContent = !music.on ? '♪ Music off' : music.blocked ? '♪ Click to start the music' : music.playing && music.title ? '♪ ' + music.title : '♪ Music on';
  b.classList.toggle('ask', music.on && music.blocked);
};
music.onChange(mUI); music.el.addEventListener('playing', mUI); music.el.addEventListener('pause', mUI);
$('#tvMusic').onclick = () => { if (music.blocked) music.play(); else music.toggle(); };
socket.on('music', (t) => music.setTracks(t));

const joinUrl = `${location.origin}/kiarace/?c=${code}`;
$('#qr').src = '/api/qr?text=' + encodeURIComponent(joinUrl);
$('#code').textContent = code; $('#url').textContent = joinUrl.replace(/^https?:\/\//, '');

socket.on('connect', () => socket.emit('tv:watch', { code, token }, (a) => {
  if (!a || a.error) { document.body.innerHTML = `<div style="display:grid;place-items:center;height:100vh;font-size:2vw" class="disp">${esc(a ? a.error : 'Server unreachable')}</div>`; return; }
  S.offset = a.now - Date.now(); S.admin = a.admin; S.events = a.events || [];
  $('#admin').hidden = !S.admin; onLobby(a); S.events.forEach(addEvent);
}));
socket.on('lobby', onLobby);
socket.on('snap', (m) => { S.snaps.push(m); if (S.snaps.length > 30) S.snaps.shift(); });
socket.on('event', addEvent);
socket.on('start', (m) => { S.offset = m.now - Date.now(); S.race.startAt = m.startAt; });
socket.on('results', (m) => { if (m.results) showResults(m.results); });
socket.on('rematch', (m) => { S.race = m.race; S.snaps = []; $('#ticker').innerHTML = ''; show('lobby'); });

function show(s) { music.setMode(s === 'race' ? 'race' : 'lobby'); for (const id of ['lobby', 'race', 'results']) $('#' + id).hidden = id !== s; $('#aStart').hidden = s !== 'lobby'; $('#aEnd').hidden = s !== 'race'; $('#aRe').hidden = s !== 'results'; }
function onLobby({ race, players }) {
  if (!race.route && S.race) race.route = S.race.route;
  S.race = race; S.players = new Map(players.map(p => [p.id, p]));
  $('#title').firstChild.textContent = race.title || 'Kia Quiz Race'; $('#raceTitle').textContent = `${race.title} · ${race.cpCount} checkpoints`;
  if (race.state === 'lobby') {
    show('lobby'); $('#count').textContent = players.length;
    $('#grid').classList.toggle('many', players.length > 15); // 30 drivers: five narrower columns so all fit
    const seen = S.seenIds || (S.seenIds = new Set());
    $('#grid').innerHTML = players.map(p => `<div class="pl ${p.connected ? '' : 'off'} ${seen.has(p.id) ? '' : 'new'}" style="--c:${hex(p.color)}"><div class="e">${esc(p.emoji)}</div><div><b>${esc(p.name)}</b><span>${esc(carName(p.car))}</span></div>${S.admin ? `<button class="x" data-k="${esc(p.id)}" title="Remove">✕</button>` : ''}</div>`).join('') || '<div style="color:var(--dim);font-size:1.6vw">Scan the QR code with your phone camera to join.</div>';
    for (const p of players) seen.add(p.id);
  } else if (race.state === 'countdown' || race.state === 'racing') { if ($('#race').hidden) { show('race'); fitMap(); } }
  else if (race.state === 'done' && $('#results').hidden && S.last) showResults(S.last);
}
$('#grid').onclick = (e) => { const b = e.target.closest('.x'); if (b) socket.emit('tv:kick', { id: b.dataset.k }); };
function addEvent(e) { const d = document.createElement('div'); d.className = e.kind; d.textContent = e.text; $('#ticker').prepend(d); while ($('#ticker').children.length > 12) $('#ticker').lastChild.remove(); }

// admin controls
const say = (t) => { $('#msg').textContent = t || ''; if (t) setTimeout(() => $('#msg').textContent = '', 4000); };
$('#aStart').onclick = () => socket.emit('tv:start', {}, (a) => say(a && a.error));
$('#aEnd').onclick = () => { if (confirm('End the race now? Unfinished drivers are ranked by progress.')) socket.emit('tv:end', {}, (a) => say(a && a.error)); };
$('#aRe').onclick = () => socket.emit('tv:rematch', {}, (a) => say(a && a.error));
$('#aFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { });

// ---------- map ----------
const cv = $('#map'), x = cv.getContext('2d'); let view = { s: 1, ox: 0, oz: 0 };
const B = 150, N = 12, L = (i) => (i - N / 2) * B, roadW = (i) => (i === 0 || i === N) ? 30 : (i % 4 === 0 ? 22 : 15);
function fitMap() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
  const pts = S.race.route.pts; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [px, pz] of pts) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
  const pad = 140; x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
  const s = Math.min(cv.width / (x1 - x0), cv.height / (z1 - z0)); view = { s, ox: cv.width / 2 - (x0 + x1) / 2 * s, oz: cv.height / 2 - (z0 + z1) / 2 * s };
}
addEventListener('resize', () => { if (S.race && !$('#race').hidden) fitMap(); });
// map uses the same handedness as the 3D city seen from above with north up: screen x = -world x
const X = (wx) => cv.width - (wx * view.s + view.ox), Z = (wz) => cv.height - (wz * view.s + view.oz);
const interp = new Map();

function draw(now) {
  requestAnimationFrame(draw);
  const r = S.race; if (!r || $('#race').hidden) return;
  const sNow = Date.now() + S.offset; const W = cv.width, H = cv.height, s = view.s;
  x.fillStyle = '#05060a'; x.fillRect(0, 0, W, H);
  // blocks and streets
  x.fillStyle = '#0d1020'; x.fillRect(Math.min(X(L(0) - 15), X(L(N) + 15)), Math.min(Z(L(0) - 15), Z(L(N) + 15)), (L(N) - L(0) + 30) * s, (L(N) - L(0) + 30) * s);
  x.fillStyle = '#1a1f36';
  for (let i = 0; i <= N; i++) { const w = roadW(i) * s; x.fillRect(X(L(i)) - w / 2, Math.min(Z(L(0) - 15), Z(L(N) + 15)), w, (L(N) - L(0) + 30) * s); x.fillRect(Math.min(X(L(0) - 15), X(L(N) + 15)), Z(L(i)) - w / 2, (L(N) - L(0) + 30) * s, w); }
  // route
  const P = r.route.pts; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const [lw, col, blur] of [[16, 'rgba(255,43,214,.25)', 30], [6, '#ff2bd6', 18], [2, '#ffd6f6', 0]]) { x.strokeStyle = col; x.lineWidth = lw * Math.max(1, s * 2); x.shadowColor = '#ff2bd6'; x.shadowBlur = blur; x.beginPath(); P.forEach(([px, pz], i) => i ? x.lineTo(X(px), Z(pz)) : x.moveTo(X(px), Z(pz))); x.stroke(); }
  x.shadowBlur = 0;
  // moving dashes for a sense of direction
  x.setLineDash([10, 22]); x.lineDashOffset = -now / 40; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.beginPath(); P.forEach(([px, pz], i) => i ? x.lineTo(X(px), Z(pz)) : x.moveTo(X(px), Z(pz))); x.stroke(); x.setLineDash([]);
  // start + gates
  const fs = Math.max(14, 30 * s * 2);
  const [sx0, sz0] = P[0]; x.fillStyle = '#19e6ff'; x.font = `800 ${fs * 0.6}px Orbitron, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('START', X(sx0), Z(sz0) - fs * 1.1);
  r.route.cps.forEach((ni, i) => {
    const [gx, gz] = P[ni]; const fin = i === r.route.cps.length - 1; const R = fs * 0.75;
    x.fillStyle = fin ? '#ffc23a' : '#12001a'; x.strokeStyle = fin ? '#ffc23a' : '#ff2bd6'; x.lineWidth = 3; x.shadowColor = x.strokeStyle; x.shadowBlur = 16;
    x.beginPath(); x.arc(X(gx), Z(gz), R, 0, Math.PI * 2); x.fill(); x.stroke(); x.shadowBlur = 0;
    x.fillStyle = fin ? '#140c00' : '#fff'; x.font = `900 ${R * 0.95}px Orbitron, sans-serif`; x.fillText(fin ? '🏁' : String(i + 1), X(gx), Z(gz) + 1);
  });
  // racers
  const sn = S.snaps; let rows = [];
  if (sn.length) {
    const rt = sNow - 200; let a = sn[0], b = sn[sn.length - 1]; for (let i = sn.length - 1; i > 0; i--) if (sn[i - 1].t <= rt) { a = sn[i - 1]; b = sn[i]; break; }
    const f = b.t > a.t ? Math.max(0, Math.min(1.2, (rt - a.t) / (b.t - a.t))) : 1; const A = new Map(a.s.map(q => [q[0], q])); rows = b.s;
    // place everyone, then group drivers that sit on top of each other (a whole field parked at one gate)
    const R = Math.max(15, fs * 0.72); const groups = [];
    for (let k = 0; k < b.s.length; k++) { // in race order, so each group's first member is its best placed
      const q = b.s[k], qa = A.get(q[0]) || q, p = S.players.get(q[0]); if (!p) continue;
      const wx = qa[1] + (q[1] - qa[1]) * f, wz = qa[2] + (q[2] - qa[2]) * f; const px = X(wx), pz = Z(wz);
      let it = interp.get(q[0]); if (!it) interp.set(q[0], it = { x: px, z: pz }); it.x += (px - it.x) * 0.35; it.z += (pz - it.z) * 0.35;
      const m = { q, p, k, x: it.x, z: it.z };
      const g = groups.find(g => Math.hypot(g.x - m.x, g.z - m.z) < R * 2.1);
      if (g) g.list.push(m); else groups.push({ x: m.x, z: m.z, list: [m] });
    }
    const disc = (m, cx, cz, rr) => {
      x.fillStyle = hex(m.p.color); x.shadowColor = hex(m.p.color); x.shadowBlur = 18; x.beginPath(); x.arc(cx, cz, rr, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
      x.fillStyle = '#05060a'; x.beginPath(); x.arc(cx, cz, rr - 3, 0, Math.PI * 2); x.fill();
      x.font = `${rr * 1.25}px system-ui, "Apple Color Emoji", "Segoe UI Emoji"`; x.fillText(m.p.emoji, cx, cz + 2);
    };
    const pill = (t, cx, cz, h, bg, fg) => {
      x.font = `700 ${h * 0.68}px Rajdhani, sans-serif`; const w = x.measureText(t).width + 18;
      x.fillStyle = bg; x.beginPath(); if (x.roundRect) x.roundRect(cx - w / 2, cz - h, w, h, h / 2); else x.rect(cx - w / 2, cz - h, w, h); x.fill();
      x.fillStyle = fg; x.fillText(t, cx, cz - h / 2 + 1);
    };
    for (let gi = groups.length - 1; gi >= 0; gi--) { // leaders drawn last, on top
      const g = groups[gi], lead = g.list[0], n = g.list.length;
      // up to three more discs fanned out behind the leader
      for (let j = Math.min(n - 1, 3); j >= 1; j--) disc(g.list[j], lead.x + j * R * 0.55, lead.z - j * R * 0.18, R * 0.82);
      disc(lead, lead.x, lead.z, R);
      x.font = `700 ${R * 0.75}px Rajdhani, sans-serif`; x.fillStyle = '#fff'; x.fillText(n > 1 ? `${lead.p.name} +${n - 1}` : lead.p.name, lead.x, lead.z + R * 1.65);
      if (lead.k === 0 && !lead.q[8]) { x.strokeStyle = '#ffc23a'; x.lineWidth = 3; x.beginPath(); x.arc(lead.x, lead.z, R + 5 + Math.sin(now / 200) * 2, 0, Math.PI * 2); x.stroke(); }
      // "answering" bubble over drivers parked at a gate
      const atGate = g.list.filter(m => m.q[8] === 2); if (!atGate.length) continue;
      const tries = atGate.map(m => (S.players.get(m.p.id) || m.p).attempts || 0); const nStuck = tries.filter(t => t >= 2).length;
      let t;
      if (atGate.length === 1) t = tries[0] >= 2 ? `stuck · ${tries[0]} tries` : tries[0] === 1 ? 'retrying…' : 'answering…';
      else t = nStuck ? `${atGate.length} answering · ${nStuck} stuck` : `${atGate.length} answering…`;
      pill(t, lead.x, lead.z - R * 1.8, R * 1.05, nStuck ? '#ff3b4e' : '#19e6ff', '#05060a');
    }
  }
  // countdown
  const left = (r.startAt - sNow) / 1000; $('#bigc').textContent = left > 0 && left < 6 ? Math.ceil(left) : left > -1 && left <= 0 ? 'GO!' : ''; $('#bigc').className = left > 0 ? 'neon' : 'neon-c';
  $('#clock').textContent = fmtT(Math.max(0, sNow - r.startAt));
  // leaderboard (only when it changes)
  const key = rows.map(q => q[0] + q[5] + q[8]).join('|') + [...S.players.values()].map(p => p.attempts).join();
  if (key !== S.boardKey) {
    S.boardKey = key;
    $('#board').innerHTML = rows.slice(0, 16).map(q => { const p = S.players.get(q[0]); if (!p) return ''; const fin = q[8] === 1, at = q[8] === 2; const status = fin ? `🏁 ${fmtT(p.finishedAt - r.startAt)}` : at ? `at CP ${q[5] + 1}${p.attempts ? ` · ${p.attempts} miss${p.attempts > 1 ? 'es' : ''}` : ''}` : q[5] >= r.cpCount ? 'final sprint' : `CP ${q[5]}/${r.cpCount}`; return `<div class="row ${fin ? 'fin' : at && p.attempts >= 2 ? 'stuck' : ''}" style="--c:${hex(p.color)}"><span class="p">${q[7]}</span><span class="e">${esc(p.emoji)}</span><span class="n">${esc(p.name)}</span><span class="s">${status}</span></div>`; }).join('') + (rows.length > 16 ? `<div style="color:var(--dim);text-align:center">+ ${rows.length - 16} more</div>` : '');
  }
}
requestAnimationFrame(draw);

function showResults(res) {
  S.last = res; show('results'); $('#bigc').textContent = '';
  const top = res.players.slice(0, 3); const order = [top[1], top[0], top[2]]; const hgt = [7, 10, 5];
  $('#podium').innerHTML = order.map((p, i) => p ? `<div class="pod" style="--c:${hex((S.players.get(p.id) || {}).color ?? 0xff2bd6)}"><div class="e">${esc(p.emoji)}</div><div style="font-weight:700;font-size:1.5vw">${esc(p.name)}</div><div style="color:var(--dim)">${p.finished ? fmtT(p.timeMs) : p.cleared + ' CP'}</div><div class="blk" style="height:${hgt[i]}vw">${p.place}</div></div>` : '<div class="pod"></div>').join('');
  $('#rTable').innerHTML = res.players.slice(3, 14).map(p => `<tr><td>${ordinal(p.place)}</td><td>${esc(p.emoji)} ${esc(p.name)}</td><td style="text-align:right">${p.finished ? fmtT(p.timeMs) : `${p.cleared}/${res.cpCount} CP`}</td><td style="text-align:right;color:var(--dim)">${p.results.filter(r => r.attempts === 1).length}/${p.results.length} first try</td></tr>`).join('');
  $('#qTable').innerHTML = res.questions.slice(0, 8).map(q => { const pct = q.asked ? Math.round(q.firstTry / q.asked * 100) : 0; const wrong = Object.entries(q.wrong).sort((a, b) => b[1] - a[1])[0]; return `<tr><td style="width:55%">${esc(q.q)}<div style="color:var(--lime);font-size:.9em">✓ ${esc(q.answer)}</div>${wrong ? `<div style="color:var(--red);font-size:.9em">Most picked wrong: ${esc(wrong[0])} (${wrong[1]})</div>` : ''}</td><td><div class="bar"><i style="width:${pct}%"></i></div></td><td style="text-align:right;white-space:nowrap">${pct}% first try<br><span style="color:var(--dim)">${q.asked} asked</span></td></tr>`; }).join('') || '<tr><td style="color:var(--dim)">No questions were answered.</td></tr>';
}
