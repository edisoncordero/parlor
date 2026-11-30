import { META, GAMES } from '/shared/registry.js';
import { connectRemote, connectLocal } from './net.js';
import { $, h, esc, myId, myName, askName, toast, avatar, modal, ICONS } from './ui.js';
import { sfx, isMuted, setMuted } from './sfx.js';

const stage = $('#stage');
const path = location.pathname.split('/').filter(Boolean);
const solo = path[0] === 'solo';
const me = myId();

$('#home').innerHTML = ICONS.back;
$('#share').innerHTML = ICONS.share;
$('#people').innerHTML = ICONS.users;
const muteBtn = $('#mute');
const paintMute = () => { muteBtn.innerHTML = isMuted() ? ICONS.mute : ICONS.sound; };
paintMute();
muteBtn.addEventListener('click', () => { setMuted(!isMuted()); paintMute(); });

let conn, mod, game, latest, lobbyEl, mounted = false;
const relayHandlers = [];

const ctx = {
  me, solo,
  get room() { return latest?.room; },
  get s() { return latest?.s; },
  isHost: () => latest?.room.hostId === me,
  name: (pid) => latest?.room.players.find((p) => p.id === pid)?.name || (pid === 'cpu' ? 'Computer' : 'Player'),
  player: (pid) => latest?.room.players.find((p) => p.id === pid),
  now: () => conn.now(),
  async send(action) {
    const r = await conn.send(action);
    if (r?.error) toast(r.error);
    return r;
  },
  sendAs: (pid, action) => conn.sendAs?.(pid, action),
  relay: (ev, data) => conn.relay(ev, data),
  onRelay: (fn) => relayHandlers.push(fn),
  toast, sfx,
  share: () => openShare(),
};

async function boot() {
  let code = null;
  if (solo) {
    game = path[1];
  } else {
    code = (path[1] || '').toUpperCase();
    const r = await fetch(`/api/rooms/${code}`);
    if (!r.ok) return fatal('This game link has expired or does not exist.');
    game = (await r.json()).game;
  }
  if (!GAMES[game]) return fatal('Unknown game.');
  document.title = `${META[game].name} · Parlor`;
  $('#title').textContent = META[game].name;
  let name = myName();
  if (!name) name = await askName(solo ? 'What should we call you?' : `You're invited to play ${META[game].name}!`);

  mod = (await import(`/games/${game}.js`)).default;
  if (solo) {
    const params = Object.fromEntries(new URLSearchParams(location.search));
    conn = connectLocal(game, me, name, { bots: mod.bots || [], settings: params });
  } else {
    $('#code').textContent = code; $('#code').classList.remove('hidden');
    $('#share').classList.remove('hidden');
    $('#people').classList.remove('hidden');
    conn = connectRemote(code, me, name);
    conn.on('fatal', fatal);
    let wasOnline = true;
    conn.on('online', (on) => { if (!on && wasOnline) toast('Reconnecting…'); wasOnline = on; });
  }
  conn.on('state', onState);
  conn.on('relay', (msg) => relayHandlers.forEach((f) => f(msg)));
  $('#share').addEventListener('click', openShare);
  $('#people').addEventListener('click', openPeople);
}

function onState(msg) {
  const prev = latest;
  latest = msg;
  if (!mounted) { mod.mount(stage, ctx); mounted = true; }
  const lobby = msg.s.phase === 'lobby';
  if (lobby) renderLobby(); else if (lobbyEl) { lobbyEl.remove(); lobbyEl = null; }
  try { mod.update(msg, prev); } catch (e) { console.error(e); }
  if (prev && !solo) {
    const before = new Set(prev.room.players.map((p) => p.id));
    for (const p of msg.room.players) if (!before.has(p.id)) { toast(`${p.name} joined`); sfx.pop(); }
  }
}

function inviteUrl() { return `${location.origin}/r/${latest.room.code}`; }

function renderLobby() {
  const { room, s } = latest;
  const m = META[game];
  const host = room.hostId === me;
  const minP = GAMES[game].minPlayers || 1;
  const enough = solo || room.players.filter((p) => p.connected).length >= minP;
  if (!lobbyEl) {
    lobbyEl = h(`<div class="lobby-wrap"><div class="lobby">
      <h2>${esc(m.name)}</h2>
      <div class="sub">${solo ? 'Single player' : 'Send this link to your friends — they join instantly.'}</div>
      ${solo ? '' : `<div class="invite">
        <div><div class="link" data-link></div>
          <div class="btns"><button class="btn small" data-copy>Copy link</button>${navigator.share ? '<button class="btn small ghost" data-native>Share…</button>' : ''}</div></div>
        <img alt="QR code to join" data-qr>
      </div>`}
      <div class="settings" data-settings></div>
      ${solo ? '' : '<div class="sub" style="margin:0">Players</div><div class="players" data-players></div>'}
      <div data-start></div>
    </div></div>`);
    stage.append(lobbyEl);
    if (!solo) {
      lobbyEl.querySelector('[data-link]').textContent = inviteUrl();
      lobbyEl.querySelector('[data-qr]').src = `/api/qr?text=${encodeURIComponent(inviteUrl())}`;
      lobbyEl.querySelector('[data-copy]').addEventListener('click', copyLink);
      lobbyEl.querySelector('[data-native]')?.addEventListener('click', nativeShare);
    }
  }
  if (!solo) {
    lobbyEl.querySelector('[data-players]').innerHTML = room.players.map((p) => `<div class="player ${p.connected ? '' : 'off'}">${avatar(p)}${esc(p.name)}${p.id === me ? ' <span style="color:var(--muted);font-weight:500">(you)</span>' : ''}${p.id === room.hostId ? '<span class="tag">Host</span>' : ''}</div>`).join('');
  }
  const set = lobbyEl.querySelector('[data-settings]');
  if (mod.lobby) mod.lobby(set, s, ctx); else set.innerHTML = '';
  const st = lobbyEl.querySelector('[data-start]');
  if (host) {
    const need = minP - room.players.filter((p) => p.connected).length;
    const label = enough ? (mod.startLabel || 'Start game') : `Waiting for ${need} more player${need === 1 ? '' : 's'}…`;
    st.innerHTML = `<button class="btn green block" ${enough ? '' : 'disabled'}>${esc(label)}</button>`;
    st.firstChild.onclick = () => { sfx.click(); ctx.send({ type: 'start' }); };
  } else {
    st.innerHTML = `<div class="btn ghost block" style="pointer-events:none">Waiting for ${esc(ctx.name(room.hostId))} to start…</div>`;
  }
}

async function copyLink() {
  try { await navigator.clipboard.writeText(inviteUrl()); toast('Link copied — send it to your friends!'); }
  catch { prompt('Copy this link:', inviteUrl()); }
}
async function nativeShare() {
  try { await navigator.share({ title: `Play ${META[game].name} with me`, text: `Join my ${META[game].name} game on Parlor`, url: inviteUrl() }); } catch { /* cancelled */ }
}
function openShare() {
  if (solo || !latest) return;
  const dlg = modal(`<h2>Invite players</h2><p>Anyone with this link can join this game.</p>
    <div style="display:grid;place-items:center;margin-bottom:16px"><img src="/api/qr?text=${encodeURIComponent(inviteUrl())}" style="width:200px;height:200px;background:#fff;border-radius:16px;padding:8px" alt="QR code"></div>
    <div class="input" style="font-size:13px;word-break:break-all;margin-bottom:14px">${esc(inviteUrl())}</div>
    <div class="actions"><button class="btn" data-copy>Copy link</button>${navigator.share ? '<button class="btn ghost" data-native>Share…</button>' : ''}</div>`);
  dlg.querySelector('[data-copy]').onclick = copyLink;
  dlg.querySelector('[data-native]')?.addEventListener('click', nativeShare);
}
function openPeople() {
  if (!latest) return;
  const { room } = latest;
  modal(`<h2>Players</h2><div class="players">${room.players.map((p) => `<div class="player ${p.connected ? '' : 'off'}">${avatar(p)}${esc(p.name)}${p.id === room.hostId ? '<span class="tag">Host</span>' : ''}</div>`).join('')}</div>
    <p style="margin:0">Room code <b style="color:#fff;letter-spacing:2px">${esc(room.code)}</b></p>`);
}
function fatal(msg) {
  stage.innerHTML = '';
  stage.append(h(`<div class="lobby-wrap"><div class="lobby" style="text-align:center"><h2>Hmm.</h2><div class="sub">${esc(msg)}</div><a class="btn" href="/">Back to games</a></div></div>`));
}

boot().catch((e) => { console.error(e); fatal('Something went wrong loading this game.'); });
