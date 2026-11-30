import { META } from '/shared/registry.js';
import { ART } from './art.js';
import { $, h, esc, myId, myName, setMyName, modal, toast, askName } from './ui.js';

const ORDER = ['pool', 'basketball', 'bowling', 'imposter', 'escape', 'connect4', 'tictactoe', 'hangman'];
const nameInput = $('#name');
nameInput.value = myName();
nameInput.addEventListener('change', () => setMyName(nameInput.value));

const grid = $('#grid');
for (const id of ORDER) {
  const m = META[id];
  const card = h(`<article class="card" tabindex="0" role="button" aria-label="${esc(m.name)}">
    <div class="art">${ART[id]}</div>
    <div><h3>${esc(m.name)}</h3><p>${esc(m.tag)}</p></div>
    <div class="meta"><span class="pill">${esc(m.players)}</span>${m.solo ? `<span class="pill">${esc(m.solo)}</span>` : ''}</div>
  </article>`);
  card.addEventListener('click', () => open(id));
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(id); });
  grid.append(card);
}

async function createRoom(game, settings) {
  if (!myName()) await askName();
  const r = await fetch('/api/rooms', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ game, pid: myId(), settings }),
  });
  if (!r.ok) throw new Error('Could not create room');
  return r.json();
}

function open(id) {
  const m = META[id];
  const extra = id === 'escape' ? `
    <div class="field"><label>Theme</label><div class="seg" id="theme"><button type="button" class="on" data-v="horror">🩸 Horror</button><button type="button" data-v="crime">🔎 Crime</button></div></div>` : '';
  const dlg = modal(`<div class="art" style="height:150px;border-radius:16px;overflow:hidden;position:relative;margin:-4px -4px 16px">${ART[id]}</div>
    <h2>${esc(m.name)}</h2><p>${esc(m.tag)}</p>${extra}
    <div class="actions">
      <button class="btn green" data-act="link">Play with friends · get a link</button>
      ${m.solo ? `<button class="btn ghost" data-act="solo">${esc(m.solo)}</button>` : ''}
    </div>`);
  let theme = 'horror';
  dlg.querySelectorAll('#theme button').forEach((b) => b.addEventListener('click', () => {
    dlg.querySelectorAll('#theme button').forEach((x) => x.classList.toggle('on', x === b));
    theme = b.dataset.v;
  }));
  dlg.querySelector('[data-act=link]').addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    try {
      const { url } = await createRoom(id, { theme });
      location.href = url;
    } catch (err) { toast(err.message); e.currentTarget.disabled = false; }
  });
  dlg.querySelector('[data-act=solo]')?.addEventListener('click', () => {
    location.href = `/solo/${id}${id === 'escape' ? `?theme=${theme}` : ''}`;
  });
}

$('#join').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = $('#code').value.trim().toUpperCase();
  if (code.length < 4) return;
  const r = await fetch(`/api/rooms/${code}`);
  if (!r.ok) return toast('No game found with that code');
  location.href = `/r/${code}`;
});
