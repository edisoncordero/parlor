import { seatsOf } from '../util.js';

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export function ttWinner(b) {
  for (const l of LINES) if (b[l[0]] !== null && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { seat: b[l[0]], line: l };
  if (b.every((c) => c !== null)) return { seat: -1, line: [] };
  return null;
}

export default {
  id: 'tictactoe', minPlayers: 2, maxPlayers: 12, allowSpectators: true,
  create: () => ({ phase: 'lobby', board: Array(9).fill(null), turn: 0, starter: 0, seats: [], winner: null, line: [], scores: [0, 0, 0], round: 0 }),
  action(room, pid, a) {
    const s = room.s;
    if (a.type === 'start' || a.type === 'rematch') {
      if (room.players.length < 2) return 'Waiting for an opponent';
      if (a.type === 'start' && pid !== room.hostId) return 'Only the host can start';
      s.seats = seatsOf(room, 2);
      s.board = Array(9).fill(null);
      if (a.type === 'rematch') s.starter = 1 - s.starter;
      s.turn = s.starter; s.winner = null; s.line = []; s.phase = 'play'; s.round++;
      return;
    }
    if (a.type === 'move') {
      if (s.phase !== 'play') return 'Game not running';
      if (s.seats[s.turn] !== pid) return 'Not your turn';
      const i = a.i | 0;
      if (i < 0 || i > 8 || s.board[i] !== null) return 'Taken';
      s.board[i] = s.turn;
      const w = ttWinner(s.board);
      if (w) {
        s.phase = 'over'; s.winner = w.seat; s.line = w.line;
        if (w.seat === -1) s.scores[2]++; else s.scores[w.seat]++;
      } else s.turn = 1 - s.turn;
    }
  },
};
