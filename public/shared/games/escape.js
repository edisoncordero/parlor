import { SCENARIOS, BY_THEME, CHARACTERS, exitIsCorrect, txt } from '../escape-scenarios.js';
import { pick } from '../util.js';

const NON_MILK = Object.keys(CHARACTERS).filter((k) => !['milk', 'santa'].includes(k));

function scare(s, charId, reason, now) {
  s.scare = { n: (s.scare?.n || 0) + 1, char: charId || pick(NON_MILK), reason, at: now };
}
const has = (s, req) => (req.startsWith('item:') ? s.inv.includes(req.slice(5)) : !!s.flags[req]);

export default {
  id: 'escape', minPlayers: 1, maxPlayers: 8, allowSpectators: true,
  create: (settings = {}) => {
    const theme = settings.theme === 'crime' ? 'crime' : 'horror';
    return {
      phase: 'lobby', theme, scenario: 'random', sc: BY_THEME[theme][0], diff: 'survivor',
      room: 0, startedAt: 0, endsAt: 0, lives: 3, v: {}, flags: {}, inv: [], found: {}, searched: {}, seq: {},
      scare: null, log: [], wrong: {}, alarm: 0, finishMs: 0, rewards: [], played: [],
    };
  },
  action(room, pid, a, now = Date.now()) {
    const s = room.s;
    const who = room.players.find((p) => p.id === pid)?.name || 'Someone';
    const SC = SCENARIOS[s.sc];
    const R = SC?.rooms[s.room];
    const log = (t) => { s.log.push({ t, at: now }); if (s.log.length > 30) s.log.shift(); };
    const penalty = (char, text, key) => {
      log(text);
      if (key) s.wrong[key] = true;
      if (s.theme === 'horror') {
        s.lives--;
        scare(s, char, 'wrong', now);
        if (s.lives <= 0) { s.phase = 'dead'; s.deadReason = 'caught'; } else s.endsAt -= 20000;
      } else {
        s.endsAt -= (SC.penalty?.[s.diff] || 45) * 1000;
        s.alarm = (s.alarm || 0) + 1;
        if (now >= s.endsAt) { s.phase = 'dead'; s.deadReason = 'time'; }
      }
    };
    const advance = () => {
      if (s.room >= SC.rooms.length - 1) { s.phase = 'escaped'; s.finishMs = now - s.startedAt; }
      else s.room++;
    };
    const live = () => s.phase === 'play' && R && (a.room === undefined || a.room === R.id);

    switch (a.type) {
      case 'theme': {
        if (pid !== room.hostId) return 'Only the host can pick';
        if (a.theme === 'horror' || a.theme === 'crime') { if (a.theme !== s.theme) s.scenario = 'random'; s.theme = a.theme; }
        if (a.scenario === 'random' || BY_THEME[s.theme].includes(a.scenario)) s.scenario = a.scenario;
        if (a.diff === 'survivor' || a.diff === 'nightmare') s.diff = a.diff;
        return;
      }
      case 'start': {
        if (pid !== room.hostId) return 'Only the host can start';
        let id = s.scenario;
        if (id === 'random' || !BY_THEME[s.theme].includes(id)) {
          const pool = BY_THEME[s.theme].filter((x) => !s.played.slice(-2).includes(x));
          id = pick(pool.length ? pool : BY_THEME[s.theme]);
        }
        const S2 = SCENARIOS[id];
        s.played.push(id);
        Object.assign(s, {
          sc: id, phase: 'play', room: 0, startedAt: now, endsAt: now + S2.minutes[s.diff] * 60000,
          lives: S2.lives?.[s.diff] ?? 99, v: S2.gen(Math.random), flags: {}, inv: [], found: {}, searched: {}, seq: {},
          scare: null, log: [], wrong: {}, alarm: 0, finishMs: 0, rewards: [], deadReason: null,
        });
        log(`${who} ${s.theme === 'horror' ? 'woke up in the dark' : 'stepped into the crime scene'}`);
        return;
      }
      case 'exit': {
        if (!live()) return 'Stale';
        const ex = R.exits.find((e) => e.id === a.exit);
        if (!ex) return 'No such exit';
        if (ex.requires && !ex.requires.every((q) => has(s, q))) return ex.locked || "It won't open.";
        if (exitIsCorrect(R, ex, s.v)) { log(`${who} went through “${ex.label}”`); advance(); return; }
        penalty(ex.scare, `${who} opened “${ex.label}”${s.theme === 'horror' ? ' — something was waiting' : ' — wrong room'}`, `${R.id}:${ex.id}`);
        return;
      }
      case 'act': {
        if (!live()) return 'Stale';
        const o = (R.objects || []).find((x) => x.id === a.obj);
        if (!o) return 'Nothing there';
        const label = txt(o.label, s.v);
        if (o.act === 'examine') {
          if (!s.found[o.id]) { s.found[o.id] = who; log(`${who}: ${label.toLowerCase()}`); }
          if (o.sets) s.flags[o.sets] = true;
          return;
        }
        if (o.act === 'take') {
          if (!s.inv.includes(o.gives)) { s.inv.push(o.gives); log(`${who} picked up the ${o.gives === 'uv' ? 'UV light' : o.gives}`); }
          s.found[o.id] = who;
          return;
        }
        if (o.act === 'search') {
          if (s.searched[o.id]) return s.searched[o.id] === 'found' ? 'Already searched.' : 'Nothing else here.';
          if (o.has?.(s.v)) {
            s.searched[o.id] = 'found';
            if (o.gives && !s.inv.includes(o.gives)) s.inv.push(o.gives);
            if (o.sets) s.flags[o.sets] = true;
            log(`${who} found ${o.gives === 'key' ? 'a key' : `the ${o.gives}`}!`);
            return;
          }
          s.searched[o.id] = 'empty';
          if (o.scare && s.theme === 'horror') { penalty(o.scare, `${who}: ${label.toLowerCase()} — something was inside`, `${R.id}:${o.id}`); return; }
          log(`${who}: ${label.toLowerCase()} — nothing`);
          return 'Nothing here.';
        }
        if (o.act === 'use') {
          if (s.flags[o.sets]) return 'Done.';
          if (o.needs && !s.inv.includes(o.needs)) return o.lacking || `You need the ${o.needs}.`;
          if (o.needs) s.inv = s.inv.filter((x) => x !== o.needs);
          s.flags[o.sets] = true;
          log(`${who}: ${label.toLowerCase()}`);
          return;
        }
        if (o.act === 'press') {
          const sq = R.sequence;
          if (!sq || s.flags[sq.sets]) return;
          const order = sq.order(s.v);
          const prog = s.seq[R.id] || (s.seq[R.id] = []);
          if (order[prog.length] === o.id) {
            prog.push(o.id);
            if (prog.length === order.length) { s.flags[sq.sets] = true; log(`${who} completed the sequence`); }
            return;
          }
          s.seq[R.id] = [];
          penalty(sq.fail, `${who} broke the sequence`, null);
          return;
        }
        return 'Unknown';
      }
      case 'answer': {
        if (!live()) return 'Stale';
        const p = (R.puzzles || []).find((x) => x.id === a.puzzle);
        if (!p) return 'Stale';
        if (s.flags[p.sets]) return;
        const ans = String(a.answer || '').toUpperCase().replace(/\s/g, '');
        if (ans === String(p.answer(s.v)).toUpperCase()) {
          s.flags[p.sets] = true;
          if (p.reward) s.rewards.push({ puzzle: p.id, room: R.id });
          log(`${who} ${p.kind === 'accuse' ? 'named the culprit' : 'cracked it'}`);
          return;
        }
        penalty(null, `${who} tried ${p.kind === 'accuse' ? 'the wrong suspect' : 'the wrong answer'}`, null);
        return;
      }
      case 'caught': {
        if (s.phase !== 'play' || s.theme !== 'horror' || !R || a.room !== R.id || !CHARACTERS[a.char]) return 'Stale';
        if (s.scare && now - s.scare.at < 6000) return;
        log(`${who} was caught by ${CHARACTERS[a.char].name}`);
        s.lives--;
        scare(s, a.char, 'caught', now);
        if (s.lives <= 0) { s.phase = 'dead'; s.deadReason = 'caught'; } else s.endsAt -= 20000;
        return;
      }
      case 'timeout': {
        if (s.phase === 'play' && now >= s.endsAt) die(s, now);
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
    if (s.phase === 'play' && now >= s.endsAt) { die(s, now); return true; }
    return false;
  },
};

function die(s, now) {
  s.phase = 'dead';
  s.deadReason = 'time';
  if (s.theme === 'horror') scare(s, s.sc === 'xmas' ? 'santa' : 'milk', 'time', now);
}
