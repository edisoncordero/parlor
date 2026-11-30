import { versus, resultCard, css, aiLevel, difficultyLobby, difficultyButtons } from './common.js';
import { ttWinner } from '/shared/games/tictactoe.js';

css('ttt', `
.ttt { display:flex; flex-direction:column; align-items:center; height:100%; }
.ttt-board { --s:min(86vw, 58vh, 460px); width:var(--s); height:var(--s); margin:auto; display:grid; grid-template:repeat(3,1fr)/repeat(3,1fr); gap:10px; padding:10px; border-radius:28px;
  background:linear-gradient(160deg,#2b1f5c,#17123a); box-shadow:0 30px 80px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.08); position:relative; }
.ttt-cell { border-radius:20px; background:linear-gradient(180deg,#3a2d7a,#2c2264); box-shadow:inset 0 -6px 0 rgba(0,0,0,.25), inset 0 2px 0 rgba(255,255,255,.08); display:grid; place-items:center; transition:transform .1s, background .2s; }
.ttt-cell.can:hover { background:linear-gradient(180deg,#4a3b94,#382c7c); }
.ttt-cell.can:active { transform:scale(.96); }
.ttt-cell svg { width:70%; height:70%; overflow:visible; }
.ttt-cell .mark { stroke-dasharray:200; stroke-dashoffset:200; animation:draw .35s ease forwards; }
.ttt-cell.old .mark { animation:none; stroke-dashoffset:0; }
.ttt-cell.win { background:linear-gradient(180deg,#5b4bc4,#4433a8); }
@keyframes draw { to { stroke-dashoffset:0 } }
.ttt-status { font-weight:800; font-size:18px; margin:6px 0 24px; min-height:26px; }
`);

const X = '<svg viewBox="0 0 100 100"><path class="mark" d="M22 22 L78 78" stroke="#ff6b9a" stroke-width="14" stroke-linecap="round" fill="none" style="filter:drop-shadow(0 4px 10px #ff6b9a88)"/><path class="mark" d="M78 22 L22 78" stroke="#ff6b9a" stroke-width="14" stroke-linecap="round" fill="none" style="animation-delay:.12s;filter:drop-shadow(0 4px 10px #ff6b9a88)"/></svg>';
const O = '<svg viewBox="0 0 100 100"><circle class="mark" cx="50" cy="50" r="30" stroke="#5ee7ff" stroke-width="13" fill="none" style="filter:drop-shadow(0 4px 10px #5ee7ff88)"/></svg>';
const COLORS = ['#ff6b9a', '#5ee7ff'];

function aiPick(board, me) {
  const lvl = aiLevel('tictactoe');
  const free = board.map((x, i) => (x === null ? i : -1)).filter((i) => i >= 0);
  const rand = () => free[Math.floor(Math.random() * free.length)];
  if (lvl === 'easy') return Math.random() < 0.75 ? rand() : bestMove(board, me);
  if (lvl === 'medium') {
    // take a win, block a loss, otherwise usually play well
    for (const who of [me, 1 - me]) for (const i of free) { const b = board.slice(); b[i] = who; if (ttWinner(b)?.seat === who) return i; }
    return Math.random() < 0.45 ? rand() : bestMove(board, me);
  }
  return bestMove(board, me);
}
function bestMove(board, me) {
  // perfect play via minimax, with a little randomness when several moves are equal
  const opp = 1 - me;
  const score = (b, turn, depth) => {
    const w = ttWinner(b);
    if (w) return w.seat === me ? 10 - depth : w.seat === opp ? depth - 10 : 0;
    let best = turn === me ? -99 : 99;
    for (let i = 0; i < 9; i++) if (b[i] === null) {
      b[i] = turn; const v = score(b, 1 - turn, depth + 1); b[i] = null;
      best = turn === me ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  };
  let best = -99, moves = [];
  for (let i = 0; i < 9; i++) if (board[i] === null) {
    const b = board.slice(); b[i] = me;
    const v = score(b, opp, 1);
    if (v > best) { best = v; moves = [i]; } else if (v === best) moves.push(i);
  }
  return moves[Math.floor(Math.random() * moves.length)];
}

let root, ctx, lastBoard = '', prevArr = [];
export default {
  bots: [{ id: 'cpu', name: 'Computer' }],
  lobby(el, s, c) { if (c.solo) difficultyLobby(el, 'tictactoe'); else el.innerHTML = ''; },
  mount(stage, c) {
    ctx = c;
    root = document.createElement('div'); root.className = 'ttt'; stage.append(root);
  },
  update({ s }) {
    if (s.phase === 'lobby') { root.innerHTML = ''; return; }
    const mySeat = s.seats.indexOf(ctx.me);
    const myTurn = s.phase === 'play' && s.turn === mySeat;
    const boardKey = JSON.stringify(s.board);
    if (boardKey !== lastBoard && lastBoard) ctx.sfx.pop();
    lastBoard = boardKey;
    const prev = prevArr; prevArr = s.board.slice();
    root.innerHTML = `${versus(ctx, s.seats, s.turn, s.scores, COLORS, s.phase === 'play')}
      <div class="ttt-board">${s.board.map((v, i) => `<button class="ttt-cell ${v === null && myTurn ? 'can' : ''} ${s.line.includes(i) ? 'win' : ''} ${v !== null && prev[i] === v ? 'old' : ''}" data-i="${i}" aria-label="cell ${i + 1}">${v === 0 ? X : v === 1 ? O : ''}</button>`).join('')}</div>
      <div class="ttt-status">${s.phase === 'play' ? (myTurn ? 'Your move' : mySeat < 0 ? `${ctx.name(s.seats[s.turn])} is thinking…` : `Waiting for ${ctx.name(s.seats[s.turn])}…`) : ''}</div>`;
    // keep previously drawn marks static (only animate the newest)
    root.querySelectorAll('.ttt-cell').forEach((cell) => {
      cell.onclick = () => { if (myTurn && s.board[cell.dataset.i] === null) { ctx.sfx.click(); ctx.send({ type: 'move', i: +cell.dataset.i }); } };
    });
    if (s.phase === 'over') {
      const won = s.winner === mySeat, draw = s.winner === -1;
      setTimeout(() => {
        if (draw) ctx.sfx.lose(); else if (won) ctx.sfx.win(); else ctx.sfx.lose();
        resultCard(root, {
          title: draw ? "It's a draw" : won ? 'You win! 🎉' : mySeat < 0 ? `${ctx.name(s.seats[s.winner])} wins` : 'You lose',
          sub: `${ctx.name(s.seats[0])} ${s.scores[0]} — ${s.scores[1]} ${ctx.name(s.seats[1])}`,
          buttons: mySeat >= 0 ? [{ label: ctx.solo ? `Rematch (${{ easy: 'Easy', medium: 'Medium', hard: 'Hard' }[aiLevel('tictactoe')]})` : 'Rematch', cls: 'green', onClick: () => ctx.send({ type: 'rematch' }) }, ...(ctx.solo ? difficultyButtons('tictactoe', () => ctx.send({ type: 'rematch' })) : [])] : [],
        });
      }, 650);
    }
    if (ctx.solo && s.phase === 'play' && s.seats[s.turn] === 'cpu') {
      setTimeout(() => ctx.sendAs('cpu', { type: 'move', i: aiPick(s.board.slice(), s.turn) }), 550);
    }
  },
};
