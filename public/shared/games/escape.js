import { THEMES, CHARACTERS } from '../escape-content.js';
import { pick } from '../util.js';

const CHAR_IDS = Object.keys(CHARACTERS).filter((k) => k !== 'milk');

function scare(s, charId, reason, now) {
  s.scare = { n: (s.scare?.n || 0) + 1, char: charId || pick(CHAR_IDS), reason, at: now };
}

export default {
  id: 'escape', minPlayers: 1, maxPlayers: 8, allowSpectators: true,
  create: (settings = {}) => ({
    phase: 'lobby', theme: settings.theme === 'crime' ? 'crime' : 'horror', diff: 'survivor',
    room: 0, startedAt: 0, endsAt: 0, lives: 3, code: [], solved: {}, found: {}, scare: null,
    log: [], seed: 1, deaths: 0, wrong: {}, finishMs: 0,
  }),
  view(room) {
    const s = room.s;
    // Puzzle answers live in shared content (needed for solo play); the horror padlock code is generated per game
    // and only the digits for rooms already reached are exposed.
    return { ...s, code: s.code.map((d, i) => (i <= s.room || s.phase !== 'play' ? d : null)) };
  },
  action(room, pid, a, now = Date.now()) {
    const s = room.s;
    const who = room.players.find((p) => p.id === pid)?.name || 'Someone';
    const T = THEMES[s.theme];
    const log = (t) => { s.log.push({ t, at: now }); if (s.log.length > 30) s.log.shift(); };
    switch (a.type) {
      case 'theme': {
        if (pid !== room.hostId) return 'Only the host can pick the theme';
        if (THEMES[a.theme]) s.theme = a.theme;
        if (a.diff === 'survivor' || a.diff === 'nightmare') s.diff = a.diff;
        return;
      }
      case 'start': {
        if (pid !== room.hostId) return 'Only the host can start';
        const TT = THEMES[s.theme];
        Object.assign(s, {
          phase: 'play', room: 0, startedAt: now, endsAt: now + TT.minutes[s.diff] * 60000,
          lives: TT.lives[s.diff], code: Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)),
          solved: {}, found: {}, scare: null, log: [], seed: Math.floor(Math.random() * 1e9), wrong: {}, finishMs: 0,
        });
        log(`${who} ${s.theme === 'horror' ? 'woke up in the house' : 'stepped into the crime scene'}`);
        return;
      }
      case 'inspect': {
        if (s.phase !== 'play') return;
        const r = T.rooms[s.room];
        const ev = r.evidence?.find((e) => e.id === a.id);
        if (!ev || s.found[ev.id]) return;
        s.found[ev.id] = who;
        log(`${who} examined ${ev.title.toLowerCase()}`);
        return;
      }
      case 'exit': {
        if (s.phase !== 'play') return 'Not playing';
        const r = T.rooms[s.room];
        if (a.room !== r.id) return 'Stale';
        const ex = r.exits?.find((e) => e.id === a.exit);
        if (!ex) return 'No such exit';
        if (ex.ok) {
          log(`${who} chose “${ex.label}”`);
          s.room++;
          return;
        }
        return wrong(s, T, ex.scare, `${who} chose “${ex.label}”`, ex.id, now, log);
      }
      case 'answer': {
        if (s.phase !== 'play') return 'Not playing';
        const r = T.rooms[s.room];
        if (a.room !== r.id || !r.puzzle) return 'Stale';
        const ans = String(a.answer || '').toUpperCase().replace(/\s/g, '');
        const expected = r.puzzle.answer ? String(r.puzzle.answer).toUpperCase() : s.code.join('');
        if (ans === expected) {
          log(`${who} ${r.puzzle.kind === 'accuse' ? 'named the killer' : 'opened the lock'}`);
          s.solved[r.id] = true;
          if (s.room >= T.rooms.length - 1) {
            s.phase = 'escaped';
            s.finishMs = now - s.startedAt;
          } else s.room++;
          return;
        }
        return wrong(s, T, null, `${who} tried ${r.puzzle.kind === 'accuse' ? 'the wrong suspect' : '“' + ans + '”'}`, 'lock', now, log);
      }
      case 'caught': {
        // a creature reached a player inside the 3D house (stared at, chased down, crept up on)
        if (s.phase !== 'play' || s.theme !== 'horror') return;
        const r = T.rooms[s.room];
        if (a.room !== r.id || !CHARACTERS[a.char]) return 'Stale';
        if (s.scare && now - s.scare.at < 6000) return;
        log(`${who} was caught by ${CHARACTERS[a.char].name}`);
        s.lives--;
        scare(s, a.char, 'caught', now);
        if (s.lives <= 0) { s.phase = 'dead'; s.deadReason = 'caught'; } else s.endsAt -= 20000;
        return;
      }
      case 'timeout': {
        if (s.phase === 'play' && now >= s.endsAt) die(s, now, 'time');
        return;
      }
      case 'lobby': {
        if (pid !== room.hostId) return 'Only the host can do that';
        s.phase = 'lobby';
        return;
      }
      default: return 'Unknown action';
    }
  },
  tick(room, now) {
    const s = room.s;
    if (s.phase === 'play' && now >= s.endsAt) { die(s, now, 'time'); return true; }
    return false;
  },
};

function wrong(s, T, charId, text, exitId, now, log) {
  log(text + (s.theme === 'horror' ? ' — something was waiting' : ' — wrong'));
  const key = T.rooms[s.room].id + ':' + exitId;
  s.wrong[key] = true;
  if (s.theme === 'horror') {
    s.lives--;
    scare(s, charId, 'wrong', now);
    if (s.lives <= 0) { s.phase = 'dead'; s.deadReason = 'caught'; }
    else s.endsAt -= 20000;
  } else {
    s.endsAt -= (T.penalty?.[s.diff] || 45) * 1000;
    s.alarm = (s.alarm || 0) + 1;
    if (now >= s.endsAt) die(s, now, 'time');
  }
}
function die(s, now, why) {
  s.phase = 'dead';
  s.deadReason = why;
  if (s.theme === 'horror') scare(s, 'milk', 'time', now);
}
