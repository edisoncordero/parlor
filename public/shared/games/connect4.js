import { seatsOf } from '../util.js';

export const ROWS = 6, COLS = 7;
export function c4Drop(board, col) {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r * COLS + col] === null) return r;
  return -1;
}
export function c4Winner(b) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = b[r * COLS + c];
    if (v === null) continue;
    for (const [dr, dc] of dirs) {
      const cells = [];
      for (let k = 0; k < 4; k++) {
        const rr = r + dr * k, cc = c + dc * k;
        if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || b[rr * COLS + cc] !== v) break;
        cells.push(rr * COLS + cc);
      }
      if (cells.length === 4) return { seat: v, line: cells };
    }
  }
  if (b.every((x) => x !== null)) return { seat: -1, line: [] };
  return null;
}

export default {
  id: 'connect4', minPlayers: 2, maxPlayers: 12, allowSpectators: true,
  create: () => ({ phase: 'lobby', board: Array(ROWS * COLS).fill(null), turn: 0, starter: 0, seats: [], winner: null, line: [], scores: [0, 0, 0], last: -1 }),
  action(room, pid, a) {
    const s = room.s;
    if (a.type === 'start' || a.type === 'rematch') {
      if (room.players.length < 2) return 'Waiting for an opponent';
      if (a.type === 'start' && pid !== room.hostId) return 'Only the host can start';
      s.seats = seatsOf(room, 2);
      s.board = Array(ROWS * COLS).fill(null);
      if (a.type === 'rematch') s.starter = 1 - s.starter;
      s.turn = s.starter; s.winner = null; s.line = []; s.last = -1; s.phase = 'play';
      return;
    }
    if (a.type === 'move') {
      if (s.phase !== 'play') return 'Game not running';
      if (s.seats[s.turn] !== pid) return 'Not your turn';
      const col = a.col | 0;
      if (col < 0 || col >= COLS) return 'Bad column';
      const r = c4Drop(s.board, col);
      if (r < 0) return 'Column full';
      s.board[r * COLS + col] = s.turn;
      s.last = r * COLS + col;
      const w = c4Winner(s.board);
      if (w) {
        s.phase = 'over'; s.winner = w.seat; s.line = w.line;
        if (w.seat === -1) s.scores[2]++; else s.scores[w.seat]++;
      } else s.turn = 1 - s.turn;
    }
  },
};
