# Parlor — games with friends, one link away

A multiplayer party-game website. Pick a game, tap **Play with friends**, and send the link. Everyone joins on their own device. No accounts or downloads are needed.

| Game | Players | How it works |
|---|---|---|
| **8 Ball** | 2 (+ spectators) / vs Computer | Top-down 8-ball. It has rolling 3D-shaded balls, an aim guideline with a ghost ball and deflection lines, a pull-back power bar, a fine-tune wheel, cue-ball spin (follow, draw and english), ball-in-hand and full fouls. Opponents watch your cue move live. |
| **Basketball** | 1–8 | Swipe up to shoot. Everyone plays the same 60-second shoot-out and scores update live. The hoop starts moving at 0:30. Four makes in a row puts you **on fire** (+3 per make). |
| **Bowling** | 1–4 | 3D lane with real physics (three.js + cannon-es). Move or turn to aim, pull the ball back, then flick forward. Flicking sideways curves the ball. Full 10-frame scoring including the 10th frame. |
| **Imposter** | 3–20 | Each player sees the secret word on their own phone, except the imposter(s). It has 15 categories, 1–3 imposters, hints, a discussion timer and in-app voting. **Only the host can end the game.** |
| **Escape Room** | 1–8 | First-person 3D escapes (WASD + mouse, or a joystick on phones), with **6 scenarios**. Codes, correct doors and even the culprit are randomized every game. **Horror:** *The House on Wren Street* (pick the right doors, remember the numbers on the walls; the Widow, the Elf and the Milk Man), *Christmas Eve at the Kringle House* (open the right present, leave Santa his milk, hide when the sleigh bells ring, ring the ornaments in order) and *The Cellar* (fuse-box switches, the right locker, then run from the Big Brother). **Crime:** *The Halloway Case* (keypad, Caesar cipher with a UV clue, a receipt safe, accuse the killer), *Room 6 — The Lakeview Motel* (UV hints, guest ledger, timeline reconstruction) and *The Aurelius Gallery Heist* (spot the forgery, sculpture sequence, camera log, name the thief). |
| **Four in a Row**, **Tic Tac Toe** | 2 / vs Computer | The computer opponent uses minimax search. |
| **Hangman** | 1–12 | Either the team guesses a random word together, or players take turns picking words for each other. |

## Run locally

```bash
npm install
npm start          # http://localhost:3000
```

Requires Node 18+.

## Deploy (so the links work for your friends)

The app is one Node process: Express serves the site and Socket.IO handles realtime play. It needs a host that supports **WebSockets** and a **long-running server**. Serverless or static-only hosts won't work.

- **Render:** push this repo to GitHub, then *New → Blueprint* (it reads `render.yaml`).
- **Railway / Fly.io / any VPS:** use the `Dockerfile`, or run `npm ci && npm start`. Set `PORT` if your host requires it.

Rooms live in server memory. Idle rooms are cleaned up after 8 hours, and a restart clears active games. Run **one instance**. Scaling to several would need the Socket.IO Redis adapter and a shared room store.

## How it's built

```
server/index.js            Express + Socket.IO. Rooms, share links (/r/CODE), QR codes, game ticks
public/shared/games/*.js   The rules for each game. The SAME file runs on the server (multiplayer)
                           and in the browser (solo mode), so the two can't drift apart
public/shared/*            Physics (pool), word bank, escape-room content
public/games/*.js          Rendering and controls for each game
public/js/                 Shell (lobby, invites), networking, synthesized audio
public/assets/horror/      Deadly Whispers stills from Higgsfield (characters + house scenes)
```

- Secret information stays on the server. Imposter roles and words, and the Hangman word, are filtered per player, so another player's card can't be seen with dev tools.
- All sound (pool clacks, rim clangs, pin crashes, heartbeat, horror drone, screams, crime score) is synthesized in the browser with the Web Audio API. There are no audio files.
- 8 Ball physics is deterministic, and the shooter's result is authoritative.

### Editing escape-room content
Every room, clue, exit, puzzle and scripted scare is data in `public/shared/escape-scenarios.js`. Text can be a function of the per-game random variables (`gen`), which is how answers change every playthrough. Positions are percentages of the room photo. To add your own Higgsfield images, drop a `.webp` into `public/assets/horror/` and reference it by name.
