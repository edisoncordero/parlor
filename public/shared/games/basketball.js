// Live shoot-out: everyone shoots at the same time for the same 60-second clock; scores update live.
export const ROUND_MS = 60000;
export default {
  id: 'basketball', minPlayers: 1, maxPlayers: 8, allowSpectators: true,
  create: () => ({ phase: 'lobby', startsAt: 0, endsAt: 0, scores: {}, best: {}, round: 0, winners: [] }),
  action(room, pid, a, now = Date.now()) {
    const s = room.s;
    if (a.type === 'start' || a.type === 'rematch') {
      if (a.type === 'start' && pid !== room.hostId) return 'Only the host can start';
      if (s.phase === 'countdown' || s.phase === 'play') return;
      s.round++;
      s.scores = Object.fromEntries(room.players.map((p) => [p.id, { pts: 0, made: 0, shots: 0, streak: 0 }]));
      s.startsAt = now + 3800;
      s.endsAt = s.startsAt + ROUND_MS;
      s.phase = 'countdown';
      s.winners = [];
      return;
    }
    if (a.type === 'score') {
      if (s.phase !== 'play' && !(s.phase === 'over' && now - s.endsAt < 2500)) return;
      const sc = s.scores[pid] || (s.scores[pid] = { pts: 0, made: 0, shots: 0, streak: 0 });
      const pts = Math.max(0, Math.min(400, a.pts | 0));
      if (pts < sc.pts || pts - sc.pts > 6) return 'Rejected';
      Object.assign(sc, { pts, made: a.made | 0, shots: a.shots | 0, streak: a.streak | 0 });
      return;
    }
    return 'Unknown action';
  },
  tick(room, now) {
    const s = room.s;
    if (s.phase === 'countdown' && now >= s.startsAt) { s.phase = 'play'; return true; }
    if (s.phase === 'play' && now >= s.endsAt) {
      s.phase = 'over';
      const max = Math.max(...Object.values(s.scores).map((x) => x.pts), 0);
      s.winners = Object.keys(s.scores).filter((k) => s.scores[k].pts === max);
      for (const [k, v] of Object.entries(s.scores)) s.best[k] = Math.max(s.best[k] || 0, v.pts);
      return true;
    }
    return false;
  },
};
