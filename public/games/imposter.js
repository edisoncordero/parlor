import { css } from './common.js';
import { esc, avatar } from '/js/ui.js';
import { CATEGORIES, CATEGORY_NAMES } from '/shared/words.js';
import { TIMER_OPTIONS } from '/shared/games/imposter.js';

css('imp', `
.imp { height:100%; overflow:auto; padding:68px 16px 40px; display:flex; flex-direction:column; align-items:center; gap:16px;
  background:radial-gradient(900px 600px at 50% -10%, rgba(224,50,75,.35), transparent 60%), #0b0710; }
.imp-top { display:flex; align-items:center; gap:10px; flex-wrap:wrap; justify-content:center; }
.imp-pill { font-size:12px; font-weight:800; letter-spacing:1.4px; text-transform:uppercase; padding:6px 12px; border-radius:99px; background:rgba(255,255,255,.07); color:#f6c1ca; }
.flip { width:min(340px, 86vw); aspect-ratio:3/4; perspective:1200px; cursor:pointer; }
.flip-in { position:relative; width:100%; height:100%; transition:transform .7s cubic-bezier(.3,1.3,.5,1); transform-style:preserve-3d; }
.flip.open .flip-in { transform:rotateY(180deg); }
.face { position:absolute; inset:0; border-radius:28px; backface-visibility:hidden; -webkit-backface-visibility:hidden; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:26px; box-shadow:0 30px 80px rgba(0,0,0,.6); }
.face.front { background:linear-gradient(160deg,#ff3b5c,#8f0f33); border:1px solid rgba(255,255,255,.2); }
.face.front .q { font:900 120px Inter; color:rgba(255,255,255,.95); line-height:1; text-shadow:0 10px 30px rgba(0,0,0,.35); }
.face.front .t { font-weight:800; font-size:18px; margin-top:14px; }
.face.front .s { color:rgba(255,255,255,.75); font-size:13px; margin-top:6px; }
.face.front::after { content:''; position:absolute; inset:14px; border-radius:20px; border:2px dashed rgba(255,255,255,.25); pointer-events:none; }
.face.back { transform:rotateY(180deg); background:linear-gradient(170deg,#fbf7f2,#ece3d6); color:#1d1020; }
.face.back.bad { background:radial-gradient(circle at 50% 30%, #3b0a14, #0d0306); color:#fff; border:2px solid #ff3b5c; }
.face .lbl { font-size:12px; font-weight:800; letter-spacing:2px; text-transform:uppercase; opacity:.6; }
.face .word { font:900 clamp(34px,10vw,52px) Inter; letter-spacing:-1.5px; line-height:1.05; margin:12px 0; word-break:break-word; }
.face.bad .word { color:#ff3b5c; text-shadow:0 0 30px rgba(255,59,92,.6); font-size:clamp(30px,9vw,44px); }
.face .emoji { font-size:54px; }
.face .hint { margin-top:10px; font-weight:700; background:rgba(255,255,255,.1); padding:8px 14px; border-radius:12px; }
.face .tap { position:absolute; bottom:18px; font-size:12px; font-weight:700; opacity:.55; }
.imp-timer { font:900 44px Inter; letter-spacing:-1px; font-variant-numeric:tabular-nums; }
.imp-timer.low { color:#ff3b5c; animation:pulse 1s infinite; }
@keyframes pulse { 50% { opacity:.5 } }
.imp-starter { font-weight:700; color:#ffd1d9; }
.imp-panel { width:min(520px,100%); background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.08); border-radius:22px; padding:16px; }
.imp-panel h3 { margin:0 0 10px; font-size:14px; text-transform:uppercase; letter-spacing:1.4px; color:var(--muted); }
.imp-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(140px,1fr)); gap:8px; }
.imp-p { display:flex; align-items:center; gap:9px; padding:10px; border-radius:14px; background:rgba(255,255,255,.06); font-weight:700; border:2px solid transparent; text-align:left; }
.imp-p.vote:hover { background:rgba(255,255,255,.1); }
.imp-p.sel { border-color:#ff3b5c; background:rgba(255,59,92,.15); }
.imp-p.imp-reveal { border-color:#ff3b5c; background:rgba(255,59,92,.22); animation:shake .5s; }
.imp-p .v { margin-left:auto; font-size:12px; color:var(--muted); }
.imp-p .ok { margin-left:auto; color:#2bd576; font-size:12px; }
@keyframes shake { 20%,60% { transform:translateX(-5px) } 40%,80% { transform:translateX(5px) } }
.imp-host { display:flex; gap:10px; flex-wrap:wrap; justify-content:center; width:min(520px,100%); }
.imp-host .btn { flex:1; min-width:140px; }
.imp-result { text-align:center; }
.imp-result .big { font:900 clamp(30px,8vw,46px) Inter; letter-spacing:-1px; margin:6px 0; }
.imp-result .big.red { color:#ff3b5c; }
.imp-result .big.green { color:#2bd576; }
.cat-chip { display:inline-flex; gap:6px; align-items:center; }
.imp-lb { display:grid; gap:6px; }
.imp-lb div { display:flex; align-items:center; gap:10px; padding:8px 10px; border-radius:12px; background:rgba(255,255,255,.05); font-weight:700; }
.imp-lb b { margin-left:auto; }
`);

let root, ctx, flipOpen = false, lastRound = -1, timerInt = null, lastPhase = null;

function fmt(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

export default {
  startLabel: 'Deal the cards',
  mount(stage, c) {
    ctx = c;
    root = document.createElement('div'); root.className = 'imp'; stage.append(root);
  },
  lobby(el, s, c) {
    const host = c.isHost(), st = s.settings;
    const seg = (key, opts) => `<div class="seg" data-key="${key}">${opts.map(([v, l]) => `<button data-v='${JSON.stringify(v)}' class="${st[key] === v ? 'on' : ''}" ${host ? '' : 'disabled'}>${l}</button>`).join('')}</div>`;
    el.innerHTML = `
      <div class="field"><label>Categories ${host ? '' : '(host picks)'}</label><div class="chips">${CATEGORY_NAMES.map((n) => `<button class="chip ${st.categories.includes(n) ? 'on' : ''}" data-cat="${esc(n)}" ${host ? '' : 'disabled'}><span class="cat-chip">${CATEGORIES[n].emoji} ${esc(n)}</span></button>`).join('')}</div></div>
      <div class="field"><label>Imposters</label>${seg('imposters', [[1, '1'], [2, '2'], [3, '3']])}</div>
      <div class="field"><label>Imposter gets</label>${seg('hint', [['none', 'Nothing'], ['category', 'The category'], ['word', 'Category + hint']])}</div>
      <div class="field"><label>Discussion timer</label>${seg('timer', TIMER_OPTIONS.map((t) => [t, t ? `${t / 60}m` : 'Off']))}</div>
      <div class="field"><label>Voting</label>${seg('voting', [[true, 'Vote in the app'], [false, 'Vote out loud']])}</div>
      <div class="sub" style="margin:0 0 8px">Everyone opens the link on their own phone. Each person secretly sees the word — or finds out they're the imposter. Only the host can end the game.</div>`;
    if (!host) return;
    el.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => {
      const set = new Set(s.settings.categories);
      set.has(b.dataset.cat) ? set.delete(b.dataset.cat) : set.add(b.dataset.cat);
      if (!set.size) return c.toast('Pick at least one category');
      c.send({ type: 'settings', settings: { categories: [...set] } });
    });
    el.querySelectorAll('.seg[data-key] button').forEach((b) => b.onclick = () => {
      const key = b.parentElement.dataset.key;
      c.send({ type: 'settings', settings: { [key]: JSON.parse(b.dataset.v) } });
    });
  },
  update({ s }) {
    clearInterval(timerInt);
    if (s.phase === 'lobby') { root.innerHTML = ''; lastPhase = s.phase; return; }
    if (s.round !== lastRound) { flipOpen = false; lastRound = s.round; }
    const host = ctx.isHost();
    const me = s.me;
    const players = s.inRound.map((id) => ({ id, name: ctx.name(id) }));
    let html = '';
    const top = `<div class="imp-top"><span class="imp-pill">Round ${s.round}</span>${s.phase !== 'ended' ? `<span class="imp-pill">${s.inRound.length} players · ${s.settings.imposters > 1 ? s.settings.imposters + ' imposters' : '1 imposter'}</span>` : ''}</div>`;

    if (s.phase === 'reveal' || s.phase === 'voting') {
      if (!me.playing) {
        html += `${top}<div class="imp-panel" style="text-align:center"><h2 style="margin:4px 0">Round in progress</h2><p style="color:var(--muted);margin:0">You'll be dealt in next round.</p></div>`;
      } else {
        const card = me.card;
        const back = card.imposter
          ? `<div class="face back bad"><div class="lbl">Your role</div><div class="emoji">🤫</div><div class="word">YOU ARE THE IMPOSTER</div>
              ${card.category ? `<div class="hint">Category: ${esc(card.category)}${card.hint ? `<br>Hint: <b>${esc(card.hint)}</b>` : ''}</div>` : '<div class="hint">No hints. Blend in.</div>'}
              ${card.others.length ? `<div class="hint" style="margin-top:8px">Fellow imposter${card.others.length > 1 ? 's' : ''}: ${card.others.map((id) => esc(ctx.name(id))).join(', ')}</div>` : ''}
              <div class="tap">Tap to hide</div></div>`
          : `<div class="face back"><div class="lbl">${CATEGORIES[card.category]?.emoji || ''} ${esc(card.category)}</div><div class="word">${esc(card.word)}</div><div style="font-weight:600;opacity:.6">Don't say it out loud. Find who doesn't know it.</div><div class="tap">Tap to hide</div></div>`;
        html += `${top}
          <div class="flip ${flipOpen ? 'open' : ''}" data-flip><div class="flip-in">
            <div class="face front"><div class="q">?</div><div class="t">Tap to reveal your card</div><div class="s">Make sure no one is looking</div></div>
            ${back}
          </div></div>
          <div class="imp-starter">🎤 ${esc(ctx.name(s.starter))} ${s.starter === ctx.me ? '(you) go' : 'goes'} first — everyone says one word about it.</div>`;
      }
      if (s.phase === 'reveal' && s.endsAt) html += `<div class="imp-timer" data-timer>${fmt(s.endsAt - ctx.now())}</div>`;
      if (s.phase === 'voting') {
        html += `<div class="imp-panel"><h3>Vote: who's the imposter? (${Object.keys(s.votes).length}/${s.inRound.length} voted)</h3><div class="imp-grid">${players.map((p) => `<button class="imp-p ${me.playing && p.id !== ctx.me ? 'vote' : ''} ${me.myVote === p.id ? 'sel' : ''}" data-vote="${p.id}" ${!me.playing || p.id === ctx.me ? 'disabled' : ''}>${avatar(p, 30)}<span>${esc(p.name)}</span>${s.votes[p.id] ? '<span class="ok">✓ voted</span>' : ''}</button>`).join('')}</div></div>`;
      } else {
        html += `<div class="imp-panel"><h3>Players</h3><div class="imp-grid">${players.map((p) => `<div class="imp-p">${avatar(p, 30)}<span>${esc(p.name)}${p.id === ctx.me ? ' (you)' : ''}</span></div>`).join('')}</div></div>`;
      }
      if (host) {
        html += `<div class="imp-host">
          ${s.phase === 'reveal' ? `<button class="btn" data-act="vote-open">${s.settings.voting ? 'Start voting' : 'Reveal imposter'}</button>` : '<button class="btn" data-act="reveal">Reveal now</button>'}
          <button class="btn red" data-act="end">End game</button></div>`;
      }
    }

    if (s.phase === 'results') {
      const imps = s.imposters.map((id) => ({ id, name: ctx.name(id) }));
      const verdict = s.caught === null ? '' : s.caught ? '<div class="big green">Imposter caught! 🎉</div>' : '<div class="big red">The imposter got away 😈</div>';
      if (lastPhase !== 'results') ctx.sfx.reveal();
      html += `${top}<div class="imp-panel imp-result">
          <div class="lbl" style="color:var(--muted);font-weight:800;letter-spacing:2px;font-size:12px">THE WORD WAS</div>
          <div class="big">${esc(s.word)}</div><div style="color:var(--muted)">${CATEGORIES[s.category]?.emoji || ''} ${esc(s.category)}</div>
          <div style="margin-top:16px;font-weight:800">The imposter${imps.length > 1 ? 's were' : ' was'}</div>
          <div class="imp-grid" style="margin:10px 0">${imps.map((p) => `<div class="imp-p imp-reveal">${avatar(p, 32)}<span>${esc(p.name)}</span></div>`).join('')}</div>
          ${verdict}</div>
        ${s.settings.voting ? `<div class="imp-panel"><h3>Votes</h3><div class="imp-grid">${players.map((p) => `<div class="imp-p ${s.imposters.includes(p.id) ? 'sel' : ''}">${avatar(p, 28)}<span>${esc(p.name)}</span><span class="v">${s.tally[p.id] || 0} vote${s.tally[p.id] === 1 ? '' : 's'}</span></div>`).join('')}</div></div>` : ''}
        ${leaderboard(s)}
        ${host ? '<div class="imp-host"><button class="btn green" data-act="next">Next round</button><button class="btn red" data-act="end">End game</button></div>' : `<div style="color:var(--muted);font-weight:600">Waiting for ${esc(ctx.name(ctx.room.hostId))} to start the next round…</div>`}`;
    }

    if (s.phase === 'ended') {
      html += `<div class="imp-panel imp-result"><div class="big">Game over</div><div style="color:var(--muted)">${esc(ctx.name(ctx.room.hostId))} ended the game after ${s.round} round${s.round === 1 ? '' : 's'}.</div></div>
        ${leaderboard(s)}
        <div class="imp-panel"><h3>Rounds</h3><div class="imp-lb">${s.history.map((h) => `<div>#${h.round} · ${esc(h.word)}<span style="color:var(--muted);font-weight:600">· ${h.imposters.map((id) => esc(ctx.name(id))).join(', ')}</span><b>${h.caught === null ? '' : h.caught ? '✅ caught' : '😈 escaped'}</b></div>`).join('')}</div></div>
        ${host ? '<div class="imp-host"><button class="btn green" data-act="lobby">New game</button></div>' : ''}`;
    }
    root.innerHTML = html;
    lastPhase = s.phase;

    const flip = root.querySelector('[data-flip]');
    if (flip) flip.onclick = () => { flipOpen = !flipOpen; flip.classList.toggle('open', flipOpen); ctx.sfx.click(); if (flipOpen && navigator.vibrate) navigator.vibrate(30); };
    root.querySelectorAll('[data-vote]').forEach((b) => b.onclick = () => { ctx.sfx.click(); ctx.send({ type: 'vote', target: b.dataset.vote }); });
    root.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'end' && !confirm('End the game for everyone?')) return;
      ctx.send({ type: a });
    });
    const tEl = root.querySelector('[data-timer]');
    if (tEl) timerInt = setInterval(() => {
      const left = s.endsAt - ctx.now();
      tEl.textContent = fmt(left);
      tEl.classList.toggle('low', left < 15000);
      if (left < 10500 && left > 0 && Math.floor(left / 1000) !== Math.floor((left + 250) / 1000)) ctx.sfx.tick();
    }, 250);
  },
};

function leaderboard(s) {
  const ids = Object.keys(s.scores);
  if (!s.settings.voting || !ids.length) return '';
  const rows = [...new Set([...s.inRound, ...ids])].map((id) => [id, s.scores[id] || 0]).sort((a, b) => b[1] - a[1]);
  return `<div class="imp-panel"><h3>Scoreboard</h3><div class="imp-lb">${rows.map(([id, v]) => `<div>${avatar({ id, name: ctx.name(id) }, 26)}${esc(ctx.name(id))}<b>${v}</b></div>`).join('')}</div>
    <div style="color:var(--muted);font-size:12px;margin-top:8px">+1 for voting for an imposter · +2 for an imposter who escapes</div></div>`;
}
