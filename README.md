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

## 🎅 Talk to Santa (`/santa`)

A live "video call" with a realistic Santa in his North Pole workshop, made for one very lucky kid.

1. **A grown-up fills in the card**: the child's name, their age, and *things Santa "just knows"* (pet's name, a recent win, a sibling, what they've been wishing for). This is saved on the device only.
2. **Ring the North Pole.** Sleigh bells play and Santa picks up: *"Ho ho ho! Well, hello there, Lily!"*
3. **The child just talks.** Santa listens, answers in a warm Santa voice, laughs his *ho ho ho*, uses their name and brings up the secret details as if the elves told him.
4. When they say goodbye, Santa signs off and the child gets a printable **Nice List certificate** with their name.

How it works:

| Piece | What it does |
|---|---|
| ElevenLabs Conversational AI agent *Santa's Workshop — Talk to Santa* | Listens (speech-to-text with turn detection), thinks (Claude Haiku with a kid-safe Santa persona plus content guardrails) and speaks with the "Mr. Claus – The Classic Jolly Santa" voice. The child's name, age, Santa's secret notes, today's date and the days until Christmas are passed in as dynamic variables. |
| `public/santa/media/{idle,talk,laugh}.mp4` | Three Higgsfield (Seedance 2.5) clips of the same locked-off shot, all starting and ending on the same frame, so they crossfade seamlessly. |
| `public/santa/santa.js` | Switches Santa's face live: *talk* while his voice is actually sounding (it follows the output volume, so he stops moving his mouth in pauses), *laugh* when his reply contains "ho ho", and *idle* while he listens. It also handles the snow, sleigh bells, an optional selfie picture-in-picture, subtitles and the certificate. |
| `GET /api/santa/session` | Without config, it returns the public agent id. With `ELEVENLABS_API_KEY` set, it returns a short-lived WebRTC token (or signed URL), so you can switch on **authentication** for the agent in ElevenLabs and nobody else can use it. |
| `public/santa/vendor/elevenlabs-client.js` | The `@elevenlabs/client` SDK bundled for the browser with esbuild. |

Environment variables (optional): `ELEVENLABS_API_KEY` and `SANTA_AGENT_ID` (defaults to the agent above).

Tips for the big moment: use Chrome, Edge or Safari on a laptop or tablet hooked up to a TV, turn the volume up, and pick a quiet room. Do a test call yourself first. Santa's behavior is tuned in the ElevenLabs agent (prompt, voice, turn-taking), so you can change it there without redeploying.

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

## Kia Quiz Race

A multiplayer street race for sales training, built on the Redline Heat driving engine. Up to 30 drivers race on their phones. At every checkpoint they stop and answer a quiz question. A wrong answer gives a 3-second lockout and the choices reshuffle. A fast, first-try correct answer fills the nitro tank. The TV shows the QR code, then a live neon map with every driver's emoji, a leaderboard and an event ticker. After the race it shows a podium and the questions people missed most.

- **Admin:** `/kiarace/admin.html`. Sign in with the `KIA_ADMIN_PASSCODE` environment variable. If it is not set, the server prints a one-time passcode in its log when it starts. From there you can:
  - edit question sets (one at a time, or bulk paste from a spreadsheet)
  - create a race and open its TV view
  - read results and export them as CSV
  - download or restore a backup
- **TV:** `/kiarace/tv.html?c=CODE`. It opens from the admin page. The Start, End and Rematch buttons and the remove-player ✕ only show in a browser that is signed in as admin.
- **Phones:** scan the QR code, or open `/kiarace/?c=CODE`. Players pick a name, an emoji, a car and a paint colour. All cars use the same physics, so the quiz decides the race. Reloading the page mid-race rejoins where the player was.
- **Data:** question sets and results are saved in `data/kiarace.json` (`KIA_DATA_DIR` sets the folder). Some hosts, such as Render's free plan, wipe the disk on every restart. There, use Backup → Download and restore after a redeploy, or point `KIA_DATA_DIR` at a persistent disk.
- **Code:**
  - `server/kiarace.js`: the Socket.IO namespace `/kiarace` and the `/api/kiarace/*` routes.
  - `public/kiarace/`: the phone, TV and admin pages.
  - `public/kiarace/js/route.js`: route maths shared by the server and the browser.
  - The engine files (`world`, `cars`, `fx`, `audio`, `assets`) are copied from Redline Heat. Phones download only the city and their own car.

## National Level 2.0 (`/national`)

A standalone rebuild of the National Level sales-training site. It is fully static: vanilla ES modules, no build step, served from `public/national/`. It does not touch the Lovable app.

- **Homepage**: video highlight reels with story bars, a WebGL particle field and light ribbons that follow the mouse, a course matchmaker, and a steerable 3D Drive Wise car with five sensor visualizations (Three.js r160, vendored).
- **Knowledge checks**: lock-in answers. A right answer triggers a shockwave, confetti scaled to the combo, an XP chip that flies to the header, synthesized sound and haptics. A wrong answer triggers shake, glitch, a reveal of the right move, combo shatter and Edison's reaction.
- **Amenities**: Library (3D course orbit, filters, ⌘K search), lessons, AI Coach (demo), Deal Match, Drive Wise certification, Product, pencil scorecards, Lightning Round, Word Tracks, Documents, Calendar, Team pulse, and the "Why us" comparison.
- Progress is stored in `localStorage` (`nl2.state`). The coach is scripted, and lesson streaming, logins and team data need a backend.

**3D walkaround (`#telluride`)**: a 2027 Telluride built from one unit's own photos. The body is carved from the car's front, side and rear silhouettes. The studio photos are projected back onto it, so badges, lights and trim are the real car. The hood and liftgate open (cut out in the shader, with real engine-bay and cargo photos behind them). Six walkaround stops fly the camera around the car, each with talking points and photos of that unit. Rebuild the model from the source photos (JPEG versions of the AVIF/HEIC originals) with:

```bash
python3 scripts/telluride/masks.py <photos> <work>   # silhouettes
python3 scripts/telluride/build.py <photos> public/national/media/telluride <work>   # writes telluride-mesh.json + textures
```

Re-render the highlight reels (needs Playwright and ffmpeg):

```bash
node scripts/national-reels/render.mjs            # all reels
node scripts/national-reels/render.mjs champion   # one reel
```
