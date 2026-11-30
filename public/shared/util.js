// Helpers shared by server and browser game logic.
export const seatsOf = (room, n) => room.players.slice(0, n).map((p) => p.id);
export const nameOf = (room, pid) => room.players.find((p) => p.id === pid)?.name || 'Player';
export const isHost = (room, pid) => room.hostId === pid;
export const shuffle = (arr, rnd = Math.random) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const pick = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];
export const clone = (o) => JSON.parse(JSON.stringify(o));
