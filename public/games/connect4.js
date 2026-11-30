import { versus, resultCard, css, aiLevel, difficultyLobby, difficultyButtons } from './common.js';
import { ROWS, COLS, c4Drop, c4Winner } from '/shared/games/connect4.js';

css('c4', `
.c4 { display:flex; flex-direction:column; align-items:center; height:100%; }
.c4-area { margin:auto; position:relative; --cw:min(11.2vw, 8.6vh, 76px); }
.c4-preview { height:calc(var(--cw) * 1.05); display:grid; grid-template-columns:repeat(7, var(--cw)); gap:calc(var(--cw) * .12); padding:0 calc(var(--cw) * .2); }
.c4-preview div { display:grid; place-items:end center; }
.c4-board { position:relative; padding:calc(var(--cw) * .2); border-radius:calc(var(--cw) * .35); display:grid; grid-template-columns:repeat(7, var(--cw)); grid-auto-rows:var(--cw); gap:calc(var(--cw) * .12);
  background:linear-gradient(180deg,#2f63ff,#1d44d8); box-shadow:0 30px 70px rgba(0,0,0,.55), inset 0 3px 0 rgba(255,255,255,.25), inset 0 -8px 0 rgba(0,0,0,.25); }
.c4-hole { border-radius:50%; background:#0b1238; box-shadow:inset 0 6px 10px rgba(0,0,0,.65), 0 1px 0 rgba(255,255,255,.18); position:relative; overflow:visible; }
.c4-col { position:absolute; top:0; bottom:0; cursor:pointer; z-index:3; }
.disc { width:100%; height:100%; border-radius:50%; position:absolute; inset:0; }
.disc.r { background:radial-gradient(circle at 35% 30%, #ff8a95, #f0233c 55%, #b5122a); box-shadow:inset 0 -4px 0 rgba(0,0,0,.25), inset 0 0 0 calc(var(--cw) * .09) rgba(0,0,0,.08); }
.disc.y { background:radial-gradient(circle at 35% 30%, #fff0a6, #ffcb2e 55%, #d99a00); box-shadow:inset 0 -4px 0 rgba(0,0,0,.2), inset 0 0 0 calc(var(--cw) * .09) rgba(0,0,0,.06); }
.disc.drop { animation:c4drop var(--dur) cubic-bezier(.55,0,1,.45) both; }
.disc.win { animation:c4pulse .8s ease-in-out infinite alternate; }
.c4-preview .disc { position:relative; width:var(--cw); height:var(--cw); opacity:.9; transition:opacity .2s; }
@keyframes c4drop { 0% { transform:translateY(var(--from)) } 75% { transform:translateY(0) } 87% { transform:translateY(calc(var(--cw) * -.18)) } 100% { transform:translateY(0) } }
@keyframes c4pulse { to { filter:brightness(1.35); transform:scale(.9) } }
.c4-status { font-weight:800; font-size:18px; margin:14px 0 24px; min-height:26px; }
`);
const COLORS = ['#f0233c', '#ffcb2e'];

function evalWindow(w, me) {
  const mine = w.filter((x) => x === me).length, theirs = w.filter((x) => x === 1 - me).length, empty = w.filter((x) => x === null).length;
  if (mine === 4) return 1000; if (mine === 3 && empty === 1) return 6; if (mine === 2 && empty === 2) return 2;
  if (theirs === 3 && empty === 1) return -8; return 0;
}
function heuristic(b, me) {
  let sc = 0;
  for (let r = 0; r < ROWS; r++) if (b[r * COLS + 3] === me) sc += 3;
  const get = (r, c) => b[r * COLS + c];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (c + 3 < COLS) sc += evalWindow([0, 1, 2, 3].map((k) => get(r, c + k)), me);
    if (r + 3 < ROWS) sc += evalWindow([0, 1, 2, 3].map((k) => get(r + k, c)), me);
    if (r + 3 < ROWS && c + 3 < COLS) sc += evalWindow([0, 1, 2, 3].map((k) => get(r + k, c + k)), me);
    if (r + 3 < ROWS && c - 3 >= 0) sc += evalWindow([0, 1, 2, 3].map((k) => get(r + k, c - k)), me);
  }
  return sc;
}
function aiMove(board, me) {
  const lvl = aiLevel('connect4');
  const depth = { easy: 1, medium: 3, hard: 6 }[lvl] ?? 3;
  const noise = { easy: 60, medium: 4, hard: 0.5 }[lvl] ?? 4;
  if (lvl === 'easy' && Math.random() < 0.35) { const ok = [0, 1, 2, 3, 4, 5, 6].filter((c) => c4Drop(board, c) >= 0); return ok[Math.floor(Math.random() * ok.length)]; }
  const order = [3, 2, 4, 1, 5, 0, 6];
  const search = (b, depth, alpha, beta, turn) => {
    const w = c4Winner(b);
    if (w) return w.seat === me ? 100000 + depth : w.seat === -1 ? 0 : -100000 - depth;
    if (depth === 0) return heuristic(b, me);
    let best = turn === me ? -Infinity : Infinity;
    for (const c of order) {
      const r = c4Drop(b, c); if (r < 0) continue;
      b[r * COLS + c] = turn;
      const v = search(b, depth - 1, alpha, beta, 1 - turn);
      b[r * COLS + c] = null;
      if (turn === me) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (beta <= alpha) break;
    }
    return best;
  };
  let bestC = 3, bestV = -Infinity;
  for (const c of order) {
    const r = c4Drop(board, c); if (r < 0) continue;
    const b = board.slice(); b[r * COLS + c] = me;
    const v = search(b, depth, -Infinity, Infinity, 1 - me) + Math.random() * noise;
    if (v > bestV) { bestV = v; bestC = c; }
  }
  return bestC;
}

let root, ctx, prevBoard = null, hoverCol = 3;
export default {
  bots: [{ id: 'cpu', name: 'Computer' }],
  lobby(el, s, c) { if (c.solo) difficultyLobby(el, 'connect4'); else el.innerHTML = ''; },
  mount(stage, c) { ctx = c; root = document.createElement('div'); root.className = 'c4'; stage.append(root); },
  update({ s }) {
    if (s.phase === 'lobby') { root.innerHTML = ''; prevBoard = null; return; }
    const mySeat = s.seats.indexOf(ctx.me);
    const myTurn = s.phase === 'play' && s.turn === mySeat;
    const fresh = prevBoard === null || s.board.filter((x) => x !== null).length < prevBoard.filter((x) => x !== null).length;
    const cells = [];
    for (let i = 0; i < ROWS * COLS; i++) {
      const v = s.board[i], r = Math.floor(i / COLS);
      const isNew = v !== null && (fresh ? false : prevBoard[i] === null);
      const dur = 0.28 + r * 0.07;
      cells.push(`<div class="c4-hole">${v === null ? '' : `<div class="disc ${v ? 'y' : 'r'} ${isNew ? 'drop' : ''} ${s.line.includes(i) ? 'win' : ''}" style="--from:calc((var(--cw) * 1.12) * ${-(r + 1.3)});--dur:${dur}s"></div>`}</div>`);
    }
    if (prevBoard && !fresh && s.last >= 0 && prevBoard[s.last] === null) setTimeout(() => ctx.sfx.drop(), 200 + Math.floor(s.last / COLS) * 70);
    prevBoard = s.board.slice();
    root.innerHTML = `${versus(ctx, s.seats, s.turn, s.scores, COLORS, s.phase === 'play')}
      <div class="c4-area">
        <div class="c4-preview">${Array.from({ length: COLS }, (_, c) => `<div>${myTurn && c === hoverCol ? `<div class="disc ${mySeat ? 'y' : 'r'}"></div>` : ''}</div>`).join('')}</div>
        <div class="c4-board">${cells.join('')}</div>
      </div>
      <div class="c4-status">${s.phase === 'play' ? (myTurn ? 'Your turn — tap a column' : `${mySeat < 0 ? '' : 'Waiting for '}${ctx.name(s.seats[s.turn])}${mySeat < 0 ? "'s turn" : '…'}`) : ''}</div>`;
    const board = root.querySelector('.c4-board');
    const colAt = (e) => {
      const rect = board.getBoundingClientRect();
      return Math.max(0, Math.min(COLS - 1, Math.floor(((e.clientX - rect.left) / rect.width) * COLS)));
    };
    const area = root.querySelector('.c4-area');
    area.onpointermove = (e) => {
      if (!myTurn) return;
      const c = colAt(e);
      if (c !== hoverCol) {
        hoverCol = c;
        root.querySelectorAll('.c4-preview > div').forEach((d, i) => { d.innerHTML = i === c ? `<div class="disc ${mySeat ? 'y' : 'r'}"></div>` : ''; });
      }
    };
    area.onclick = (e) => {
      if (!myTurn) return;
      const c = colAt(e);
      if (c4Drop(s.board, c) < 0) return ctx.toast('That column is full');
      ctx.send({ type: 'move', col: c });
    };
    if (s.phase === 'over') {
      const won = s.winner === mySeat, draw = s.winner === -1;
      setTimeout(() => {
        won ? ctx.sfx.win() : ctx.sfx.lose();
        resultCard(root, {
          title: draw ? "It's a draw" : won ? 'Four in a row! 🎉' : mySeat < 0 ? `${ctx.name(s.seats[s.winner])} wins` : 'You lose',
          sub: `${ctx.name(s.seats[0])} ${s.scores[0]} — ${s.scores[1]} ${ctx.name(s.seats[1])}`,
          buttons: mySeat >= 0 ? [{ label: ctx.solo ? `Rematch (${{ easy: 'Easy', medium: 'Medium', hard: 'Hard' }[aiLevel('connect4')]})` : 'Rematch', cls: 'green', onClick: () => ctx.send({ type: 'rematch' }) }, ...(ctx.solo ? difficultyButtons('connect4', () => ctx.send({ type: 'rematch' })) : [])] : [],
        });
      }, 900);
    }
    if (ctx.solo && s.phase === 'play' && s.seats[s.turn] === 'cpu') {
      setTimeout(() => ctx.sendAs('cpu', { type: 'move', col: aiMove(s.board.slice(), s.turn) }), 650);
    }
  },
};
