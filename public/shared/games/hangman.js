import { CATEGORIES, CATEGORY_NAMES } from '../words.js';
import { pick } from '../util.js';

export const MAX_WRONG = 6;
const norm = (ch) => ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
export const isLetter = (ch) => /^[A-Z]$/.test(norm(ch));

function newRound(s, room, word, category, setterId) {
  s.word = word.toUpperCase();
  s.category = category;
  s.setter = setterId || null;
  s.guessed = [];
  s.wrong = 0;
  s.phase = 'play';
  s.result = null;
  s.round++;
}
function solved(s) {
  return [...s.word].every((ch) => !isLetter(ch) || s.guessed.includes(norm(ch)));
}

export default {
  id: 'hangman', minPlayers: 1, maxPlayers: 12, allowSpectators: true,
  create: () => ({ phase: 'lobby', mode: 'coop', word: '', category: '', setter: null, guessed: [], wrong: 0, round: 0, result: null, setterIdx: 0, scores: {}, lastBy: null }),
  view(room, pid) {
    const s = room.s;
    // Guessers never receive unrevealed letters; the word is only exposed to the setter or after the round.
    if (s.phase === 'play' && s.setter !== pid) {
      return { ...s, word: [...s.word].map((ch) => (!isLetter(ch) || s.guessed.includes(norm(ch)) ? ch : '_')).join('') };
    }
    return s;
  },
  action(room, pid, a) {
    const s = room.s;
    if (a.type === 'mode') {
      if (pid !== room.hostId) return 'Only the host can change the mode';
      s.mode = a.mode === 'duel' ? 'duel' : 'coop';
      return;
    }
    if (a.type === 'start' || a.type === 'next') {
      if (a.type === 'start' && pid !== room.hostId) return 'Only the host can start';
      if (s.mode === 'duel') {
        if (room.players.length < 2) return 'Word-duel needs at least 2 players';
        if (a.type === 'next') s.setterIdx = (s.setterIdx + 1) % room.players.length;
        s.phase = 'setting';
        s.setter = room.players[s.setterIdx % room.players.length].id;
        s.word = ''; s.guessed = []; s.wrong = 0; s.result = null;
        return;
      }
      const cat = pick(CATEGORY_NAMES);
      newRound(s, room, pick(CATEGORIES[cat].words).word, cat, null);
      return;
    }
    if (a.type === 'setword') {
      if (s.phase !== 'setting' || s.setter !== pid) return 'Not your turn to pick';
      const w = String(a.word || '').replace(/[^\p{L}\s'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 28);
      if ([...w].filter(isLetter).length < 3) return 'Pick a word with at least 3 letters';
      newRound(s, room, w, String(a.category || 'Custom').slice(0, 24), pid);
      return;
    }
    if (a.type === 'guess') {
      if (s.phase !== 'play') return 'Round over';
      if (s.setter === pid) return 'You picked the word!';
      const L = norm(String(a.letter || '')).slice(0, 1);
      if (!/^[A-Z]$/.test(L) || s.guessed.includes(L)) return 'Already guessed';
      s.guessed.push(L);
      s.lastBy = pid;
      const hit = [...s.word].some((ch) => norm(ch) === L);
      if (!hit) s.wrong++;
      if (solved(s)) {
        s.phase = 'over'; s.result = 'win';
        s.scores[pid] = (s.scores[pid] || 0) + 1;
      } else if (s.wrong >= MAX_WRONG) {
        s.phase = 'over'; s.result = 'lose';
        if (s.setter) s.scores[s.setter] = (s.scores[s.setter] || 0) + 1;
      }
    }
  },
};
