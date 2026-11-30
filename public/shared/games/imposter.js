import { CATEGORIES, CATEGORY_NAMES } from '../words.js';
import { pick, shuffle } from '../util.js';

export const TIMER_OPTIONS = [0, 60, 120, 180, 300, 600];

export default {
  id: 'imposter', minPlayers: 3, maxPlayers: 20, allowSpectators: true,
  create: () => ({
    phase: 'lobby',
    settings: { categories: ['Animals', 'Food', 'Places', 'Objects'], imposters: 1, hint: 'category', timer: 180, voting: true },
    round: 0, word: '', category: '', hint: '', inRound: [], imposters: [], starter: null,
    startedAt: 0, endsAt: 0, votes: {}, tally: {}, history: [], scores: {}, used: [],
  }),
  view(room, pid) {
    const s = room.s;
    const reveal = s.phase === 'results' || s.phase === 'ended';
    const playing = s.inRound.includes(pid);
    const amImposter = s.imposters.includes(pid);
    const out = {
      ...s,
      word: reveal ? s.word : undefined,
      hint: undefined,
      imposters: reveal ? s.imposters : [],
      votes: reveal ? s.votes : Object.fromEntries(Object.keys(s.votes).map((k) => [k, true])),
      used: undefined,
      me: { playing, imposter: playing && amImposter, myVote: s.votes[pid] || null },
    };
    if (playing && s.phase !== 'lobby') {
      if (amImposter) {
        out.me.card = {
          imposter: true,
          category: s.settings.hint !== 'none' ? s.category : null,
          hint: s.settings.hint === 'word' ? s.hint : null,
          others: s.imposters.length > 1 ? s.imposters.filter((x) => x !== pid) : [],
        };
      } else {
        out.me.card = { imposter: false, word: s.word, category: s.category };
      }
    }
    return out;
  },
  action(room, pid, a, now = Date.now()) {
    const s = room.s;
    const host = pid === room.hostId;
    switch (a.type) {
      case 'settings': {
        if (!host) return 'Only the host can change settings';
        const st = s.settings, n = a.settings || {};
        if (Array.isArray(n.categories)) {
          const cats = n.categories.filter((c) => CATEGORY_NAMES.includes(c));
          if (cats.length) st.categories = cats;
        }
        if (n.imposters) st.imposters = Math.max(1, Math.min(3, n.imposters | 0));
        if (['none', 'category', 'word'].includes(n.hint)) st.hint = n.hint;
        if (TIMER_OPTIONS.includes(n.timer)) st.timer = n.timer;
        if (typeof n.voting === 'boolean') st.voting = n.voting;
        return;
      }
      case 'start':
      case 'next': {
        if (!host) return 'Only the host can start a round';
        const ids = room.players.filter((p) => p.connected).map((p) => p.id);
        if (ids.length < 3) return 'You need at least 3 players';
        const cat = pick(s.settings.categories);
        let pool = CATEGORIES[cat].words.filter((w) => !s.used.includes(w.word));
        if (!pool.length) pool = CATEGORIES[cat].words;
        const w = pick(pool);
        s.used.push(w.word);
        const n = Math.min(s.settings.imposters, Math.max(1, Math.floor((ids.length - 1) / 2)));
        s.round++;
        s.word = w.word; s.hint = w.hint; s.category = cat;
        s.inRound = ids;
        s.imposters = shuffle(ids).slice(0, n);
        s.starter = pick(ids);
        s.votes = {}; s.tally = {};
        s.startedAt = now;
        s.endsAt = s.settings.timer ? now + s.settings.timer * 1000 : 0;
        s.phase = 'reveal';
        return;
      }
      case 'vote-open': {
        if (!host) return 'Only the host can open voting';
        if (s.phase !== 'reveal') return;
        s.phase = s.settings.voting ? 'voting' : 'results';
        if (s.phase === 'results') finish(s);
        return;
      }
      case 'vote': {
        if (s.phase !== 'voting') return 'Voting is closed';
        if (!s.inRound.includes(pid)) return 'You are not in this round';
        if (!s.inRound.includes(a.target) || a.target === pid) return 'Pick another player';
        s.votes[pid] = a.target;
        if (s.inRound.every((id) => s.votes[id] || !room.players.find((p) => p.id === id)?.connected)) {
          s.phase = 'results'; finish(s);
        }
        return;
      }
      case 'reveal': {
        if (!host) return 'Only the host can reveal';
        if (s.phase !== 'reveal' && s.phase !== 'voting') return;
        s.phase = 'results'; finish(s);
        return;
      }
      case 'end': {
        if (!host) return 'Only the person who started the game can end it';
        if (s.phase === 'reveal' || s.phase === 'voting') finish(s);
        s.phase = 'ended';
        return;
      }
      case 'lobby': {
        if (!host) return 'Only the host can do that';
        s.phase = 'lobby';
        return;
      }
      default: return 'Unknown action';
    }
  },
  tick(room, now) {
    const s = room.s;
    if (s.phase === 'reveal' && s.endsAt && now >= s.endsAt) {
      s.phase = s.settings.voting ? 'voting' : 'results';
      if (s.phase === 'results') finish(s);
      return true;
    }
    return false;
  },
};

function finish(s) {
  const tally = {};
  for (const t of Object.values(s.votes)) tally[t] = (tally[t] || 0) + 1;
  s.tally = tally;
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter((k) => tally[k] === max);
  const caught = max > 0 && top.length === 1 && s.imposters.includes(top[0]);
  s.caught = s.settings.voting ? caught : null;
  for (const id of s.inRound) {
    const imp = s.imposters.includes(id);
    if (s.settings.voting) {
      if (imp && !caught) s.scores[id] = (s.scores[id] || 0) + 2;
      if (!imp && s.imposters.includes(s.votes[id])) s.scores[id] = (s.scores[id] || 0) + 1;
    }
  }
  s.history.push({ round: s.round, word: s.word, category: s.category, imposters: s.imposters.slice(), caught: s.caught });
}
