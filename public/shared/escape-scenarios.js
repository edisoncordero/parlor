// All escape-room scenarios. Shared by the server (rules) and the browser (3D world + UI).
// Text fields may be functions of `v` — the per-game random variables from `gen()` — so every
// playthrough has different codes, correct doors and even a different killer.

export const CHARACTERS = {
  13: { name: 'The Man in the Hat', line: 'He was standing at the foot of your bed the whole time.' },
  14: { name: 'The Smiling Widow', line: 'She never stopped smiling. Not even when she found you.' },
  15: { name: 'The Crawler', line: 'It lives under the floorboards. Now so do you.' },
  16: { name: 'The Photographer', line: 'Say cheese. This one is for the album.' },
  17: { name: 'The Undertaker', line: 'He already measured you for the box.' },
  18: { name: 'The Lodger', line: 'He has rented the room you were hiding in for forty years.' },
  19: { name: 'The Hag', line: 'She crawled out faster than you could scream.' },
  20: { name: 'The Patient', line: 'He gave you a thumbs up. Then he got hungry.' },
  21: { name: 'The Porcelain Bride', line: 'She wanted someone to dance with. Forever.' },
  59: { name: 'The Night Watchman', line: 'He keeps watch. He keeps everything.' },
  60: { name: 'The Butcher Brother', line: 'He was waiting for dinner. You are dinner.' },
  61: { name: 'The Big Brother', line: 'He does not like visitors in the basement.' },
  62: { name: 'The Neighbor', line: 'Shhh. He saw you through the blinds.' },
  63: { name: 'The Smiling Son', line: 'He just wanted a hug. A long, long hug.' },
  64: { name: 'The Visitor', line: 'He let himself in. He always does.' },
  97: { name: 'The Elf', line: 'He moved again. This time, onto you.' },
  milk: { name: 'The Milk Man', line: 'The Milk Man is coming. He always delivers.' },
  santa: { name: 'Santa', line: 'He knows when you are awake.' },
};

// ---------- helpers ----------
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shuffle = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const ROMAN = (n) => { const m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, l] of m) while (n >= v) { s += l; n -= v; } return s; };
const caesar = (w, k) => w.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + k) % 26) + 65));
const money = (c) => (c / 100).toFixed(2);
const twelve = (h, m) => `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
const ORD = ['first', 'second', 'third', 'fourth'];

// =====================================================================================
//                                       HORROR
// =====================================================================================
const WREN = {
  id: 'wren', theme: 'horror', title: 'The House on Wren Street', cover: 'scene_74',
  blurb: 'Seven rooms. Bloody clues in your flashlight. Remember the numbers — and the Milk Man is coming.',
  minutes: { survivor: 9, nightmare: 6 }, lives: { survivor: 3, nightmare: 1 }, music: 'milkman',
  intro: 'You wake up at 11:48 PM. The house is silent except for something breathing in the walls. The writing only shows in your light. Choose the right doors. Remember every number painted on the walls.',
  escapeImg: 'scene_92', escapeText: "You made it out of the house. Don't look back.",
  gen: (r) => ({ code: [int(r, 0, 9), int(r, 0, 9), int(r, 0, 9), int(r, 0, 9)], var: { bedroom: int(r, 0, 2), hall: int(r, 0, 1), kitchen: int(r, 0, 1) } }),
  rooms: [
    { id: 'bedroom', title: 'The Bedroom',
      layout: { W: 5, D: 6, H: 2.7, wall: ['#7b7356', '#4e3c2a'], floor: 'carpet', bulbs: [[0, -3, 0.9]], spawn: [0, -1.1, 0],
        props: ['bed:-1.1:-4.9', 'dresser:1.95:-2.2', 'photo:back:0.15:scene_36', 'photo:right:0.08:scene_33'] },
      variants: [
        { ok: 'door', writing: ['HE WATCHES THROUGH THE GLASS', 'SHE WAITS BEHIND THE CLOTHES'] },
        { ok: 'closet', writing: ['HE WATCHES THROUGH THE GLASS', 'THE DOOR IS A MOUTH. CRAWL THROUGH THE CLOTHES'] },
        { ok: 'window', writing: ['SHE WAITS BEHIND THE CLOTHES', 'THE HALL IS HIS. THE GLASS IS OPEN'] },
      ],
      writingSlots: [{ wall: 'back', u: 0.5, v: 0.7 }, { wall: 'right', u: 0.3, v: 0.62 }],
      digit: { i: 0, wall: 'left', u: 0.85, v: 0.45 },
      exits: [
        { id: 'window', label: 'Climb out the window', wall: 'left', u: 0.5, type: 'window', scare: 62 },
        { id: 'closet', label: 'Crawl into the closet', wall: 'right', u: 0.72, type: 'closet', scare: 19 },
        { id: 'door', label: 'The bedroom door', wall: 'front', u: 0.72, type: 'door', scare: 16 },
      ],
      events: [{ type: 'cornerVanish', char: 13, at: [-2, -0.5], delay: 7 }] },
    { id: 'hall', title: 'The Upstairs Hall',
      layout: { W: 2.3, D: 13, H: 2.6, wall: ['#5a6247', '#2f3424'], floor: 'carpet', bulbs: [[0, -2.5, 0.7], [0, -7, 0.5], [0, -11.6, 1.2]], spawn: [0, -0.8, 0],
        props: ['photo:left:0.7:scene_83', 'photo:right:0.3:scene_72', 'photo:left:0.88:scene_25', 'table:0.85:-4.2'] },
      variants: [
        { ok: 'stairs', writing: ['THE LEFT ROOM IS NEVER EMPTY', 'NOTHING THAT BATHES HERE IS ALIVE'] },
        { ok: 'bath', writing: ['THE LEFT ROOM IS NEVER EMPTY', 'THE STAIRS ARE WATCHED. GO THROUGH THE BATH'] },
      ],
      writingSlots: [{ wall: 'left', u: 0.22, v: 0.62 }, { wall: 'right', u: 0.45, v: 0.6 }],
      digit: { i: 1, wall: 'right', u: 0.18, v: 0.5 },
      exits: [
        { id: 'left', label: 'The room on the left', wall: 'left', u: 0.48, type: 'door', scare: 16 },
        { id: 'bath', label: 'The bathroom', wall: 'right', u: 0.72, type: 'door', scare: 21 },
        { id: 'stairs', label: 'The stairs at the end', wall: 'back', u: 0.5, type: 'stairsdown', scare: 15 },
      ],
      events: [{ type: 'flickerApproach', char: 14, at: [0.1, -12.3] }] },
    { id: 'stairs', title: 'The Staircase',
      layout: { W: 3.6, D: 7, H: 3.2, wall: ['#6a6458', '#3a352c'], floor: 'wood', bulbs: [[0, -3.8, 0.6]], spawn: [0, -1, 0], props: ['photo:right:0.15:scene_57', 'photo:left:0.15:scene_44'] },
      writing: [{ text: 'WHAT CLIMBS BACK UP NEVER COMES DOWN', wall: 'right', u: 0.4, v: 0.6 }, { text: 'THE ATTIC BELONGS TO HIM', wall: 'back', u: 0.5, v: 0.8 }],
      digit: { i: 2, wall: 'right', u: 0.78, v: 0.5 },
      exits: [
        { id: 'up', label: 'Run back upstairs', wall: 'left', u: 0.55, type: 'stairsup', scare: 15 },
        { id: 'attic', label: 'Pull down the attic hatch', wall: 'ceiling', u: 0.5, v: 0.6, type: 'hatch', scare: 13 },
        { id: 'down', label: 'Keep going down', wall: 'back', u: 0.5, type: 'stairsdown', ok: true },
      ],
      events: [{ type: 'crawlAcross', char: 19 }] },
    { id: 'front', title: 'The Front Hall',
      layout: { W: 6, D: 7, H: 2.8, wall: ['#6d5a3f', '#3d2b1a'], floor: 'wood', bulbs: [[0, -2.2, 0.8], [-1.4, -6.4, 0.25]], spawn: [0.4, -1, 0], props: ['photo:right:0.85:scene_79', 'coat:2.6:-1.2'] },
      writing: [{ text: "DON'T LOOK AT THEM", wall: 'back', u: 0.75, v: 0.72 }, { text: 'THE FRONT DOOR IS A MOUTH', wall: 'left', u: 0.82, v: 0.6 }, { text: 'FOLLOW THE SMELL OF DINNER', wall: 'right', u: 0.25, v: 0.6 }],
      digit: { i: 3, wall: 'front', u: 0.25, v: 0.55 },
      exits: [
        { id: 'frontdoor', label: 'Open the front door', wall: 'left', u: 0.45, type: 'frontdoor', scare: 63 },
        { id: 'living', label: 'Walk past them into the living room', wall: 'back', u: 0.3, type: 'arch', scare: 60 },
        { id: 'kitchen', label: 'The kitchen', wall: 'right', u: 0.55, type: 'door', ok: true },
      ],
      events: [{ type: 'stare', chars: [62, 63], exit: 'living' }] },
    { id: 'kitchen', title: 'The Kitchen',
      layout: { W: 5, D: 5.5, H: 2.6, wall: ['#a39a72', '#5d6a4a'], floor: 'tiles', bulbs: [[0, -2.8, 0.9]], spawn: [0, -0.9, 0], props: ['counter:-2.15:-2.9', 'table:0.4:-3', 'fridge:1.9:-4.8', 'photo:right:0.2:scene_90'] },
      variants: [
        { ok: 'guest', writing: ['IT IS HUNGRY BELOW', 'THE PANTRY IS FULL OF HIM', 'GRANDMA KEEPS THE KEY'] },
        { ok: 'pantry', writing: ['IT IS HUNGRY BELOW', "GRANDMA ISN'T GRANDMA", 'THE PANTRY HAS A BACK DOOR'] },
      ],
      writingSlots: [{ wall: 'back', u: 0.68, v: 0.72 }, { wall: 'left', u: 0.82, v: 0.6 }, { wall: 'front', u: 0.5, v: 0.7 }],
      exits: [
        { id: 'basement', label: 'The basement stairs', wall: 'left', u: 0.45, type: 'door', scare: 61 },
        { id: 'pantry', label: 'The pantry', wall: 'back', u: 0.25, type: 'door', scare: 60 },
        { id: 'guest', label: "Grandma's room", wall: 'right', u: 0.6, type: 'door', scare: 14 },
      ],
      events: [{ type: 'runPast', char: 20, delay: 9 }] },
    { id: 'guest', title: "Grandma's Room",
      layout: { W: 4.6, D: 5.2, H: 2.6, wall: ['#7a5f5f', '#3e2a2a'], floor: 'carpet', bulbs: [[0, -2.6, 0.5]], spawn: [-0.4, -1.6, 0], props: ['bed:1.2:-3.9', 'dresser:-1.0:-4.85:back', 'photo:left:0.15:scene_104'] },
      writing: [{ text: 'HE MOVES WHEN YOU LOOK AWAY', wall: 'left', u: 0.5, v: 0.62 }, { text: 'NEVER TURN YOUR BACK ON HIM', wall: 'back', u: 0.35, v: 0.75 }, { text: 'THE BACK HALL. WALK BACKWARDS.', wall: 'front', u: 0.72, v: 0.65 }],
      exits: [
        { id: 'bed', label: 'Hide under the bed', wall: 'floor', x: 1.2, z: -3.6, type: 'underbed', scare: 15 },
        { id: 'wardrobe', label: 'Hide in the wardrobe', wall: 'right', u: 0.35, type: 'closet', scare: 19 },
        { id: 'backwards', label: 'The back hall door', wall: 'front', u: 0.3, type: 'door', ok: true },
      ],
      events: [{ type: 'weepingAngel', char: 97, at: [-1.0, -4.75, 0.9] }] },
    { id: 'backdoor', title: 'The Back Door',
      layout: { W: 2.4, D: 12, H: 2.6, wall: 'concrete', floor: 'concrete', bulbs: [[0, -2, 0.9], [0, -6.5, 0.4], [0, -10.8, 1.1]], spawn: [0, -0.8, 0], props: ['photo:left:0.3:scene_95', 'photo:right:0.5:scene_93'] },
      writing: [{ text: 'THE NUMBERS ON THE WALLS', wall: 'left', u: 0.75, v: 0.62 }, { text: 'IN THE ORDER YOU FOUND THEM', wall: 'right', u: 0.75, v: 0.62 }],
      objects: [{ id: 'padlock', prop: 'padlock', exit: 'out', act: 'panel', puzzle: 'pad', label: 'Try the padlock' }],
      puzzles: [{ id: 'pad', kind: 'digits', style: 'dials', len: 4, prompt: 'A rusted padlock. Four dials.', answer: (v) => v.code.join(''), sets: 'unlocked' }],
      exits: [{ id: 'out', label: 'The back door', wall: 'back', u: 0.5, type: 'lockdoor', ok: true, requires: ['unlocked'], locked: 'It is padlocked. Four dials.' }],
      events: [{ type: 'stalker', char: 'milk', from: [0, -0.4], trigger: -5 }] },
  ],
};

const XMAS = {
  id: 'xmas', theme: 'horror', title: 'Christmas Eve at the Kringle House', cover: 'scene_1',
  blurb: "Santa came early. Find the right present, leave him his milk, hide when the bells ring.",
  minutes: { survivor: 10, nightmare: 7 }, lives: { survivor: 3, nightmare: 1 }, music: 'milkman',
  intro: "It's Christmas Eve, 1974. Something came down the chimney and it isn't leaving. Open only the gift that's meant for you, give him what he wants, and when the sleigh bells ring — hide.",
  escapeImg: 'scene_88', escapeText: 'You climbed out into the snow. Behind you, the tree lights went out one by one.',
  gen: (r) => {
    const colors = shuffle(r, ['RED', 'GREEN', 'GOLD']);
    return { nice: colors[0], naughty: colors.slice(1), order: shuffle(r, ['RED', 'GREEN', 'BLUE', 'GOLD']) };
  },
  rooms: [
    { id: 'living', title: 'The Living Room',
      layout: { W: 6, D: 6.5, H: 2.7, wall: ['#6b3a2e', '#2e4a2a'], floor: 'carpet', bulbs: [[0, -3.2, 0.4]], spawn: [0, -1, 0], xmas: true,
        props: ['tree:-1.8:-5', 'fireplace:back:0.7', 'sofa:1.8:-2.2', 'photo:left:0.2:scene_11'] },
      writing: [{ text: 'ONE GIFT IS FOR YOU', wall: 'right', u: 0.6, v: 0.65 }, { text: 'THE OTHERS ARE FOR HIM', wall: 'left', u: 0.6, v: 0.62 }],
      objects: [
        { id: 'list', prop: 'note', x: 0.9, z: -5.85, y: 1.12, act: 'examine', label: 'Read the list on the mantel', card: { kind: 'note', title: "Santa's List", body: (v) => `NAUGHTY:\n  the ${v.naughty[0]} bow\n  the ${v.naughty[1]} bow\n\nNICE:\n  ...you?` } },
        { id: 'gRED', prop: 'gift', color: '#b3121b', x: -1.0, z: -4.4, act: 'search', label: 'Open the gift with the red bow', has: (v) => v.nice === 'RED', gives: 'key', scare: 97 },
        { id: 'gGREEN', prop: 'gift', color: '#1f6b2b', x: -2.4, z: -4.0, act: 'search', label: 'Open the gift with the green bow', has: (v) => v.nice === 'GREEN', gives: 'key', scare: 63 },
        { id: 'gGOLD', prop: 'gift', color: '#c9a227', x: -1.6, z: -3.6, act: 'search', label: 'Open the gift with the gold bow', has: (v) => v.nice === 'GOLD', gives: 'key', scare: 97 },
      ],
      exits: [{ id: 'kitchen', label: 'The kitchen door', wall: 'right', u: 0.75, type: 'door', ok: true, requires: ['item:key'], locked: 'Locked. There must be a key somewhere.' }],
      events: [{ type: 'cornerVanish', char: 'santa', at: [2.4, -5.8], delay: 12 }] },
    { id: 'xkitchen', title: 'The Kitchen',
      layout: { W: 5, D: 5.5, H: 2.6, wall: ['#b5a77d', '#7a2a2a'], floor: 'tiles', bulbs: [[0, -2.8, 0.7]], spawn: [0, -0.9, 0], props: ['counter:-2.15:-2.9', 'photo:back:0.75:scene_12'] },
      writing: [{ text: 'LEAVE HIM WHAT HE WANTS', wall: 'back', u: 0.35, v: 0.72 }, { text: 'OR HE COMES LOOKING', wall: 'left', u: 0.85, v: 0.6 }],
      objects: [
        { id: 'fridge', prop: 'fridge', x: 1.9, z: -4.8, act: 'search', label: 'Open the fridge', has: () => true, gives: 'milk' },
        { id: 'cupboard', prop: 'cabinet', x: 2.1, z: -2.2, act: 'search', label: 'Open the cupboard', has: () => false, scare: 63 },
        { id: 'plate', prop: 'plate', x: 0.3, z: -3, act: 'use', needs: 'milk', sets: 'fed', label: 'Leave the milk by the cookies', lacking: 'An empty glass by a plate of cookies. He wants something to drink.' },
      ],
      exits: [{ id: 'hall', label: 'The stairs to the upstairs hall', wall: 'right', u: 0.7, type: 'door', ok: true, requires: ['fed'], locked: "It won't budge. He's not satisfied yet." }],
      events: [{ type: 'table', at: [0.3, -3] }] },
    { id: 'xhall', title: 'The Upstairs Hall',
      layout: { W: 2.4, D: 15, H: 2.6, wall: ['#5d4436', '#2a3a22'], floor: 'carpet', bulbs: [[0, -3, 0.5], [0, -8, 0.3], [0, -13, 0.6]], spawn: [0, -0.8, 0], props: ['photo:left:0.5:scene_0', 'photo:right:0.66:scene_3'] },
      writing: [{ text: 'WHEN THE BELLS RING — HIDE', wall: 'left', u: 0.15, v: 0.62 }, { text: 'HE SEES YOU WHEN YOU MOVE', wall: 'right', u: 0.32, v: 0.62 }],
      objects: [
        { id: 'hide1', prop: 'hidecloset', wall: 'left', u: 0.42, act: 'hide', label: 'Hide in the linen closet' },
        { id: 'hide2', prop: 'hidecloset', wall: 'right', u: 0.6, act: 'hide', label: 'Hide in the coat closet' },
        { id: 'hide3', prop: 'hidecloset', wall: 'left', u: 0.78, act: 'hide', label: 'Hide in the broom closet' },
      ],
      exits: [{ id: 'nursery', label: 'The nursery', wall: 'back', u: 0.5, type: 'door', ok: true }],
      events: [{ type: 'patrol', char: 'santa' }] },
    { id: 'nursery', title: 'The Nursery',
      layout: { W: 4.6, D: 5, H: 2.6, wall: ['#7d8a9a', '#c9b37a'], floor: 'wood', bulbs: [[0, -2.5, 0.45]], spawn: [0, -0.9, 0], props: ['crib:1.4:-4.3', 'smalltree:-1.3:-4.2', 'photo:right:0.3:scene_105'] },
      writing: [{ text: (v) => `${v.order[0]} THEN ${v.order[1]}`, wall: 'back', u: 0.6, v: 0.72 }, { text: (v) => `THEN ${v.order[2]} THEN ${v.order[3]}`, wall: 'right', u: 0.55, v: 0.62 }, { text: 'RING THEM IN ORDER', wall: 'left', u: 0.5, v: 0.6 }],
      objects: ['RED', 'GREEN', 'BLUE', 'GOLD'].map((c, i) => ({ id: 'o' + c, prop: 'ornament', color: { RED: '#d01818', GREEN: '#1a8a2a', BLUE: '#1a4ad0', GOLD: '#e0b020' }[c], x: -1.3 + [-0.32, 0.3, -0.2, 0.25][i], z: -4.2 + [0.25, 0.2, -0.2, -0.15][i], y: [0.75, 0.95, 1.2, 1.4][i], act: 'press', label: `Ring the ${c.toLowerCase()} ornament` })),
      sequence: { order: (v) => v.order.map((c) => 'o' + c), sets: 'rung', fail: 97 },
      exits: [{ id: 'window', label: 'Climb out the window into the snow', wall: 'left', u: 0.35, type: 'window', ok: true, requires: ['rung'], locked: 'The window is frozen shut.' }],
      events: [{ type: 'weepingAngel', char: 97, at: [1.4, -4.3, 0.7] }] },
  ],
};

const CELLAR = {
  id: 'cellar', theme: 'horror', title: 'The Cellar', cover: 'scene_66',
  blurb: 'Concrete, pipes and bare bulbs. Restore the power, pick the right locker, then RUN.',
  minutes: { survivor: 8, nightmare: 5 }, lives: { survivor: 3, nightmare: 1 }, music: 'milkman',
  intro: "You came down to check the fuse box. The door slammed shut behind you. Something down here has been waiting a long time for company.",
  escapeImg: 'scene_86', escapeText: 'You burst out into the night air. The cellar door slams behind you — from the inside.',
  gen: (r) => ({ sw: shuffle(r, [1, 0, pick(r, [0, 1]), pick(r, [0, 1])]), locker: int(r, 1, 4), var: { corridor: int(r, 0, 2) } }),
  rooms: [
    { id: 'boiler', title: 'The Boiler Room',
      layout: { W: 5, D: 6, H: 2.6, wall: 'concrete', floor: 'concrete', bulbs: [[0, -3, 0.12]], spawn: [0, -1, 0], props: ['boiler:-1.6:-4.6', 'pipes:right', 'crate:1.7:-1.8', 'crate:1.9:-2.6'] },
      writing: [{ text: (v) => v.sw.map((x) => (x ? 'UP' : 'DOWN')).join(' · '), wall: 'back', u: 0.68, v: 0.72 }, { text: 'GIVE IT LIGHT', wall: 'left', u: 0.4, v: 0.62 }],
      objects: [{ id: 'fuse', prop: 'fusebox', wall: 'right', u: 0.75, act: 'panel', puzzle: 'fuses', label: 'Open the fuse box' }],
      puzzles: [{ id: 'fuses', kind: 'switches', len: 4, prompt: 'Four rusted breaker switches.', answer: (v) => v.sw.join(''), sets: 'power' }],
      exits: [{ id: 'door', label: 'The steel door', wall: 'front', u: 0.5, type: 'lockdoor', ok: true, requires: ['power'], locked: "The electric lock is dead. There's no power." }],
      events: [{ type: 'flickerApproach', char: 19, at: [1.8, -5.6] }] },
    { id: 'corridor', title: 'The Long Corridor',
      layout: { W: 2.4, D: 14, H: 2.6, wall: 'concrete', floor: 'concrete', bulbs: [[0, -2, 0.8], [0, -7, 0.4], [0, -12.5, 0.9]], spawn: [0, -0.8, 0], props: ['pipes:left'] },
      variants: [
        { ok: 'end', writing: ['LEFT IS HIS', 'RIGHT IS HERS'] },
        { ok: 'left', writing: ['HE WENT OUT. HIS DOOR IS SAFE', 'THE END NEVER ENDS'] },
        { ok: 'right', writing: ['LEFT IS HIS', 'THE END NEVER ENDS'] },
      ],
      writingSlots: [{ wall: 'left', u: 0.2, v: 0.62 }, { wall: 'right', u: 0.3, v: 0.62 }],
      exits: [
        { id: 'left', label: 'The door on the left', wall: 'left', u: 0.6, type: 'door', scare: 61 },
        { id: 'right', label: 'The door on the right', wall: 'right', u: 0.75, type: 'door', scare: 14 },
        { id: 'end', label: 'The door at the end', wall: 'back', u: 0.5, type: 'door', scare: 15 },
      ],
      events: [{ type: 'flickerApproach', char: 20, at: [0, -13.2] }] },
    { id: 'storage', title: 'Cold Storage',
      layout: { W: 5, D: 6, H: 2.6, wall: 'tile', floor: 'concrete', bulbs: [[0, -3, 0.6]], spawn: [0, -1, 0], props: ['desk:-1.8:-1.8'] },
      writing: [{ text: 'THEY ARE NOT EMPTY', wall: 'left', u: 0.6, v: 0.7 }, { text: 'CHECK HIS PAPERWORK', wall: 'right', u: 0.3, v: 0.65 }],
      objects: [
        { id: 'clip', prop: 'note', x: -1.8, z: -1.8, y: 0.79, act: 'examine', label: 'Read the clipboard', card: { kind: 'note', title: 'Clipboard — Cold Storage', body: (v) => [1, 2, 3, 4].map((n) => `Locker ${n}: ${n === v.locker ? 'personal effects (keys, wallet)' : 'OCCUPIED — do not open'}`).join('\n') } },
        ...[1, 2, 3, 4].map((n) => ({ id: 'l' + n, prop: 'locker', num: n, x: -1.5 + (n - 1) * 1.0, z: -5.6, act: 'search', label: `Open locker ${n}`, has: (v) => v.locker === n, gives: 'key', scare: [15, 20, 19, 60][n - 1] })),
      ],
      exits: [{ id: 'gate', label: 'The cage gate', wall: 'right', u: 0.75, type: 'lockdoor', ok: true, requires: ['item:key'], locked: 'A padlocked cage gate. You need a key.' }] },
    { id: 'tunnel', title: 'The Way Out',
      layout: { W: 2.6, D: 18, H: 2.5, wall: 'brick', floor: 'concrete', bulbs: [[0, -3, 0.5], [0, -9, 0.3], [0, -15, 0.6]], spawn: [0, -0.8, 0], props: ['pipes:right'] },
      writing: [{ text: 'RUN', wall: 'left', u: 0.12, v: 0.6 }, { text: "DON'T STOP", wall: 'right', u: 0.5, v: 0.6 }],
      exits: [{ id: 'out', label: 'The cellar doors — OUT', wall: 'back', u: 0.5, type: 'door', ok: true }],
      events: [{ type: 'chase', char: 61, delay: 3.5, speed: 3.0 }] },
  ],
};

// =====================================================================================
//                                        CRIME
// =====================================================================================
const H_SUSPECTS = [
  { id: 'harold', name: 'Harold Halloway', desc: 'Husband. Navy veteran.', boot: 10, initials: 'H.H.', alibi: 'at the Elks Lodge until 12:30 AM — nine witnesses' },
  { id: 'rose', name: 'Rose Bennett', desc: "Victim's sister.", boot: 7, initials: 'R.B.', alibi: 'in Toledo — long-distance call logged 11:40 PM' },
  { id: 'dale', name: 'Dale Pruitt', desc: 'Next-door neighbor.', boot: 11, initials: 'D.P.', alibi: 'night shift at the bottling plant — clocked in 10 PM to 6 AM' },
];
const HALLOWAY = {
  id: 'halloway', theme: 'crime', title: 'The Halloway Case', cover: 'scene_70',
  blurb: 'Margaret Halloway is dead. Crack the keypad, the cipher and the safe — then name the killer.',
  minutes: { survivor: 14, nightmare: 9 }, penalty: { survivor: 45, nightmare: 75 },
  intro: 'October 1977. Margaret Halloway was found dead on Wren Street. You came back for one more look — and the door locked behind you. The killer rigged the house. Every lock hides a clue.',
  escapeImg: 'scene_86', escapeText: (v) => `${H_SUSPECTS.find((s) => s.id === v.killer).name} is in custody.`,
  gen: (r) => {
    const h = int(r, 1, 12), m = int(r, 0, 59);
    const words = ['WATER', 'KNIFE', 'GLOVE', 'RADIO', 'CHAIR', 'TOWEL'];
    const word = pick(r, words), shift = int(r, 2, 6);
    const items = [['HEMP ROPE 25FT', int(r, 280, 690)], ['WORK GLOVES', int(r, 150, 420)], ['LYE SOAP', int(r, 120, 380)]];
    const total = items.reduce((a, b) => a + b[1], 0);
    const doors = shuffle(r, ['kids', 'bath', 'study']);
    return { time: [h, m], word, shift, items, total, killer: pick(r, H_SUSPECTS).id, hallOk: doors[0] };
  },
  suspects: H_SUSPECTS,
  rooms: [
    { id: 'c-bedroom', title: "The Victim's Bedroom",
      layout: { W: 5, D: 6, H: 2.7, wall: ['#7b7356', '#4e3c2a'], floor: 'carpet', bulbs: [[0, -3, 1.4]], spawn: [0, -1.1, 0], police: 'left', tape: true,
        props: ['bed:-1.1:-4.9', 'dresser:1.95:-2.2', 'photo:back:0.15:scene_36'] },
      objects: [
        { id: 'clock', prop: 'clock', x: 1.95, z: -2.5, y: 0.95, act: 'examine', label: 'Examine the alarm clock', clock: (v) => `${String(v.time[0]).padStart(2, '0')}:${String(v.time[1]).padStart(2, '0')}`, card: { kind: 'tag', title: 'Alarm clock (smashed)', body: (v) => `Struck once — the digits froze at ${String(v.time[0]).padStart(2, '0')}:${String(v.time[1]).padStart(2, '0')}.\nCoroner: "Time of death consistent with the clock."` } },
        { id: 'note1', prop: 'note', x: -0.2, z: -5.85, y: 1.4, wall: 'back', u: 0.55, v: 0.55, act: 'examine', label: 'Read the note taped to the wall', card: { kind: 'note', title: 'Typed note', body: 'SHE STOPPED WHEN THE CLOCK DID.\nSO DOES THE DOOR.\n\n— a friend' } },
        { id: 'bed', prop: 'marker', x: -0.2, z: -4.2, act: 'examine', label: 'Examine the bedding', card: { kind: 'tag', title: 'Bedding', body: (v) => `Pillow missing. Hemp rope fibers on the blanket. A muddy boot print on the rug — size ${H_SUSPECTS.find((s) => s.id === v.killer).boot}.` } },
        { id: 'kp1', prop: 'keypad', exit: 'door', act: 'panel', puzzle: 'kp', label: 'Use the keypad' },
      ],
      puzzles: [{ id: 'kp', kind: 'digits', style: 'keypad', len: 4, prompt: 'A 4-digit keypad lock.', answer: (v) => `${String(v.time[0]).padStart(2, '0')}${String(v.time[1]).padStart(2, '0')}`, sets: 'kp1' }],
      exits: [{ id: 'door', label: 'The bedroom door', wall: 'front', u: 0.72, type: 'door', ok: true, requires: ['kp1'], locked: 'Locked by a keypad.' }] },
    { id: 'c-hall', title: 'Upstairs Hall',
      layout: { W: 2.4, D: 11, H: 2.6, wall: ['#5a6247', '#2f3424'], floor: 'carpet', bulbs: [[0, -2.5, 1.1], [0, -8, 0.9]], spawn: [0, -0.8, 0], tape: true, props: ['photo:left:0.3:scene_83', 'table:0.8:-3.6'] },
      objects: [
        { id: 'diary', prop: 'note', x: 0.8, z: -3.6, y: 0.79, act: 'examine', label: "Read Margaret's diary", card: { kind: 'note', title: "Margaret's diary (torn page)", body: (v) => `"Harold never sets foot in the ${{ kids: "children's room", bath: 'bathroom', study: 'study' }[v.hallOk]} anymore. That's where I hide the letters — and the spare key."` } },
        { id: 'boots', prop: 'marker', x: 0, z: -6, act: 'examine', label: 'Examine the boot prints', card: { kind: 'tag', title: 'Boot prints', body: (v) => `Size ${H_SUSPECTS.find((s) => s.id === v.killer).boot} work boots, walking with purpose. They pass every door.` } },
      ],
      exits: [
        { id: 'kids', label: "The children's room", wall: 'left', u: 0.45, type: 'door', okVar: 'hallOk' },
        { id: 'bath', label: 'The bathroom', wall: 'right', u: 0.6, type: 'door', okVar: 'hallOk' },
        { id: 'study', label: 'The study', wall: 'back', u: 0.5, type: 'door', okVar: 'hallOk' },
      ] },
    { id: 'c-study', title: 'The Study',
      layout: { W: 4.6, D: 5.5, H: 2.7, wall: ['#5a4632', '#2a1e12'], floor: 'wood', bulbs: [[0, -2.8, 0.9]], spawn: [0, -1, 0], tape: true, uv: true, props: ['desk:0:-4.4', 'shelf:-2.0:-3', 'photo:right:0.3:scene_44'] },
      writing: [{ text: (v) => `COUNT BACK ${v.shift}`, wall: 'left', u: 0.6, v: 0.62, kind: 'uv' }],
      objects: [
        { id: 'cipher', prop: 'note', x: 0.3, z: -4.35, y: 0.79, act: 'examine', label: 'Read the envelope on the desk', card: { kind: 'note', title: 'Envelope', body: (v) => `${caesar(v.word, v.shift)}\n\nOn the back: "Harold's old Navy trick. The rest is in the light you can't see."` } },
        { id: 'uvlamp', prop: 'marker', x: -1.2, z: -4.4, act: 'take', gives: 'uv', label: 'Take the UV blacklight', card: { kind: 'tag', title: 'UV blacklight', body: 'Press F (or the UV button) to switch your light to ultraviolet. Some ink only shows under UV.' } },
        { id: 'box', prop: 'safe', x: 1.6, z: -4.6, act: 'panel', puzzle: 'word', label: 'Try the strongbox' },
      ],
      puzzles: [{ id: 'word', kind: 'word', len: 5, prompt: 'A strongbox with five letter wheels.', answer: (v) => v.word, sets: 'box', reward: { kind: 'receipt', title: 'Inside the strongbox: a receipt', body: (v) => `FENWICK HARDWARE — Oct 14 1977\n${v.items.map(([n, c]) => `${n.padEnd(18, '.')} ${money(c)}`).join('\n')}\n-------------------------\nTOTAL ............... ????\nSigned: ${H_SUSPECTS.find((s) => s.id === v.killer).initials}` } }],
      exits: [{ id: 'kitchen', label: 'The back stairs to the kitchen', wall: 'front', u: 0.3, type: 'door', ok: true, requires: ['box'], locked: 'Chained shut. The chain runs into the strongbox.' }] },
    { id: 'c-kitchen', title: 'The Kitchen',
      layout: { W: 5, D: 5.5, H: 2.6, wall: ['#a39a72', '#5d6a4a'], floor: 'tiles', bulbs: [[0, -2.8, 1.2]], spawn: [0, -0.9, 0], police: 'back', tape: true, props: ['counter:-2.15:-2.9', 'table:0.4:-3', 'fridge:1.9:-4.8', 'photo:right:0.2:scene_90'] },
      objects: [
        { id: 'sink', prop: 'marker', x: -1.5, z: -2.4, act: 'examine', label: 'Examine the sink', card: { kind: 'tag', title: 'Kitchen sink', body: 'Scrubbed with lye. Traces of blood in the drain trap. Someone washed up here.' } },
        { id: 'safenote', prop: 'note', x: 0.4, z: -3, y: 0.79, act: 'examine', label: 'Read the note on the table', card: { kind: 'note', title: 'Note under the sugar bowl', body: 'THE SAFE WANTS WHAT HE PAID.\nNO DOTS.' } },
        { id: 'wsafe', prop: 'safe', x: 1.2, z: -5.2, act: 'panel', puzzle: 'safe', label: 'Open the wall safe' },
      ],
      puzzles: [{ id: 'safe', kind: 'digits', style: 'keypad', len: 4, prompt: 'The safe takes a 4-digit code.', answer: (v) => money(v.total).replace('.', '').padStart(4, '0'), sets: 'safe', reward: { kind: 'note', title: 'Inside the safe: witness statements', body: (v) => H_SUSPECTS.map((s) => `${s.name.toUpperCase()}: ${s.id === v.killer ? '"Home alone, asleep by ten." (unconfirmed)' : s.alibi}`).join('\n\n') } }],
      exits: [{ id: 'front', label: 'The front hall', wall: 'right', u: 0.6, type: 'door', ok: true, requires: ['safe'], locked: 'The door is wired to the safe. Open the safe first.' }] },
    { id: 'c-front', title: 'The Front Hall',
      layout: { W: 6, D: 7, H: 2.8, wall: ['#6d5a3f', '#3d2b1a'], floor: 'wood', bulbs: [[0, -2.2, 1.1]], spawn: [0.4, -1, 0], police: 'left', tape: true, props: ['coat:2.6:-1.2', 'photo:right:0.85:scene_79'] },
      objects: [
        { id: 'coat', prop: 'marker', x: 2.2, z: -1.6, act: 'examine', label: 'Search the coat rack', card: { kind: 'tag', title: 'Coat rack', body: (v) => `Muddy size-${H_SUSPECTS.find((s) => s.id === v.killer).boot} boots tucked behind the coats. A Fenwick Hardware bag in a pocket.` } },
        { id: 'plate', prop: 'note', wall: 'left', u: 0.3, v: 0.6, act: 'examine', label: 'Read the brass plate', card: { kind: 'tag', title: 'Brass plate on the front door', body: 'NAME ME AND YOU MAY LEAVE.' } },
        { id: 'accuse', prop: 'board', wall: 'back', u: 0.5, act: 'panel', puzzle: 'who', label: 'Make your accusation' },
      ],
      puzzles: [{ id: 'who', kind: 'accuse', prompt: 'Who killed Margaret Halloway?', options: H_SUSPECTS.map(({ id, name, desc, boot }) => ({ id, name, desc: `${desc} Boot size ${boot}.` })), answer: (v) => v.killer, sets: 'named' }],
      exits: [{ id: 'out', label: 'The front door', wall: 'left', u: 0.45, type: 'frontdoor', ok: true, requires: ['named'], locked: 'NAME ME AND YOU MAY LEAVE.' }] },
  ],
};

const M_SUSPECTS = [
  { id: 'vera', name: 'Vera Lyle', desc: 'Night clerk. Wears red lipstick.', item: 'a red lipstick-stained cigarette butt', checkin: null },
  { id: 'buck', name: 'Buck Tanner', desc: 'Long-haul trucker. Never without his cap.', item: "a torn trucker's cap with a Peterbilt patch", checkin: null },
  { id: 'joan', name: 'Joan Marlow', desc: "The victim's wife. Pearl earrings.", item: 'a single pearl earring', checkin: null },
];
const MOTEL = {
  id: 'motel', theme: 'crime', title: 'Room 6 — The Lakeview Motel', cover: 'scene_86',
  blurb: 'A salesman is dead in Room 6. Find the key, read the ledger, rebuild the timeline.',
  minutes: { survivor: 13, nightmare: 8 }, penalty: { survivor: 45, nightmare: 75 },
  intro: 'Route 9, 1978. Gene Marlow, traveling salesman, checked into Room 6 and never checked out. You wake up on the floor of Room 6 with a headache and a locked door. Someone wants you to take the fall.',
  escapeImg: 'scene_88', escapeText: (v) => `${M_SUSPECTS.find((s) => s.id === v.killer).name} is in the back of a squad car.`,
  gen: (r) => {
    const killer = pick(r, M_SUSPECTS).id;
    const rooms = shuffle(r, [2, 3, 4, 5, 7, 8, 9]).slice(0, 4);
    const times = shuffle(r, [[21, 10], [22, 5], [22, 40], [23, 15]]);
    const meet = int(r, 0, 3);
    const keySpot = pick(r, ['mattress', 'drawer', 'vent']);
    return { killer, rooms, times, meet, keySpot };
  },
  suspects: M_SUSPECTS,
  rooms: [
    { id: 'm-room6', title: 'Room 6',
      layout: { W: 4.6, D: 5.8, H: 2.6, wall: ['#6a7a5a', '#3a4a2a'], floor: 'carpet', bulbs: [[0, -3, 1.0]], spawn: [0, -1, 0], police: 'front', tape: true, uv: true, props: ['bed:-1.0:-4.6', 'dresser:1.9:-3.4', 'tv:1.9:-1.6'] },
      writing: [{ text: 'NOT THE BED. NOT THE DRAWER.', wall: 'back', u: 0.65, v: 0.75, kind: 'uv', show: (v) => v.keySpot === 'vent' }, { text: 'LOOK UNDER WHERE HE SLEPT', wall: 'back', u: 0.65, v: 0.75, kind: 'uv', show: (v) => v.keySpot === 'mattress' }, { text: 'THE DRAWER HAS A FALSE BOTTOM', wall: 'back', u: 0.65, v: 0.75, kind: 'uv', show: (v) => v.keySpot === 'drawer' }],
      objects: [
        { id: 'uvlamp', prop: 'marker', x: 0.6, z: -2.2, act: 'take', gives: 'uv', label: 'Take the UV blacklight', card: { kind: 'tag', title: 'UV blacklight', body: 'Press F (or the UV button) to switch to ultraviolet. Some messages only show under UV.' } },
        { id: 'pad', prop: 'note', x: 1.9, z: -3.2, y: 0.92, act: 'examine', label: 'Rub a pencil over the notepad', card: { kind: 'note', title: 'Phone notepad (pencil rubbing)', body: (v) => `"Meet at the office — ${twelve(...v.times[v.meet])}."` } },
        { id: 'mattress', prop: 'marker', x: -1.0, z: -3.4, act: 'search', label: 'Search under the mattress', has: (v) => v.keySpot === 'mattress', gives: 'key' },
        { id: 'drawer', prop: 'marker', x: 1.5, z: -3.9, act: 'search', label: 'Search the dresser drawer', has: (v) => v.keySpot === 'drawer', gives: 'key' },
        { id: 'vent', prop: 'vent', wall: 'right', u: 0.85, v: 0.85, act: 'search', label: 'Pry open the air vent', has: (v) => v.keySpot === 'vent', gives: 'key' },
        { id: 'item', prop: 'marker', x: -0.2, z: -2.8, act: 'examine', label: 'Examine what is under the chair', card: { kind: 'tag', title: 'Under the chair', body: (v) => `Found: ${M_SUSPECTS.find((s) => s.id === v.killer).item}.` } },
      ],
      exits: [{ id: 'door', label: 'The door to the walkway', wall: 'front', u: 0.7, type: 'door', ok: true, requires: ['item:key'], locked: 'Locked from the outside. The key must be in the room.' }] },
    { id: 'm-office', title: 'The Front Office',
      layout: { W: 5, D: 5, H: 2.6, wall: ['#8a7a58', '#4a3a20'], floor: 'tiles', bulbs: [[0, -2.5, 1.2]], spawn: [0, -0.9, 0], police: 'left', props: ['counter:0:-3.2:x', 'shelf:2.2:-4.2'] },
      objects: [
        { id: 'ledger', prop: 'note', x: 0.4, z: -3.2, y: 0.93, act: 'examine', label: 'Read the guest ledger', card: { kind: 'receipt', title: 'Guest ledger — last night', body: (v) => v.rooms.map((rm, i) => `ROOM ${String(rm).padStart(2, '0')} ... checked in ${String(v.times[i][0]).padStart(2, '0')}:${String(v.times[i][1]).padStart(2, '0')}`).join('\n') } },
        { id: 'keys', prop: 'keybox', wall: 'back', u: 0.75, v: 0.55, act: 'panel', puzzle: 'cab', label: 'Open the key cabinet' },
        { id: 'sign', prop: 'note', wall: 'back', u: 0.35, v: 0.6, act: 'examine', label: 'Read the sign', card: { kind: 'tag', title: 'Sign', body: 'KEY CABINET — ENTER ROOM NUMBER.\nManagement is not responsible for valuables.' } },
      ],
      puzzles: [{ id: 'cab', kind: 'digits', style: 'keypad', len: 2, prompt: 'The key cabinet asks for a 2-digit room number. Whose room had the meeting?', answer: (v) => String(v.rooms[v.meet]).padStart(2, '0'), sets: 'cab' }],
      exits: [{ id: 'back', label: 'The back office', wall: 'right', u: 0.6, type: 'door', ok: true, requires: ['cab'], locked: 'Locked. The key is in the cabinet.' }] },
    { id: 'm-back', title: 'The Back Office',
      layout: { W: 4.4, D: 5, H: 2.5, wall: ['#5a5248', '#2a241c'], floor: 'wood', bulbs: [[0, -2.5, 0.9]], spawn: [0, -0.9, 0], props: ['desk:0:-4.2', 'cabinetfile:-1.8:-4.5', 'monitor:0:-4.35'] },
      objects: [
        { id: 'tl', prop: 'board', wall: 'left', u: 0.55, act: 'panel', puzzle: 'timeline', label: 'Rebuild the timeline' },
        { id: 'tape', prop: 'note', x: 0.5, z: -4.15, y: 0.79, act: 'examine', label: 'Read the security log', card: { kind: 'note', title: 'Security camera log', body: 'Tape 1: "quarter past nine"\nTape 2: "five past ten"\nTape 3: "twenty to eleven"\nTape 4: "quarter past eleven"\n\nPut the night back together.' } },
      ],
      puzzles: [{ id: 'timeline', kind: 'timeline', prompt: 'Put the night in order — earliest first.', items: (v) => [
        { id: 'a', text: 'Gene Marlow checks in, alone (21:15)' },
        { id: 'b', text: 'A car with no headlights pulls in (10:05 PM)' },
        { id: 'c', text: 'Room 6 phone calls the office (twenty to eleven)' },
        { id: 'd', text: (`${M_SUSPECTS.find((s) => s.id === v.killer).name} is seen at Room 6 (quarter past eleven)`) },
      ], answer: () => 'abcd', sets: 'timeline', reward: { kind: 'note', title: 'The filing cabinet clicks open', body: (v) => M_SUSPECTS.map((s) => `${s.name}: ${s.id === v.killer ? 'NO ALIBI after 11 PM' : s.id === 'vera' ? 'on the switchboard all night — log confirms' : s.id === 'buck' ? 'asleep in his cab, weigh station logged him at 23:05' : 'in Cleveland, hotel desk confirms 22:30 check-in'}`).join('\n\n') } }],
      exits: [{ id: 'yard', label: 'The door to Room 4', wall: 'back', u: 0.5, type: 'door', ok: true, requires: ['timeline'], locked: 'Deadbolted. The timeline will tell you who has the key.' }] },
    { id: 'm-room4', title: 'Room 4',
      layout: { W: 4.6, D: 5.8, H: 2.6, wall: ['#7a5a5a', '#3a2a2a'], floor: 'carpet', bulbs: [[0, -3, 1.0]], spawn: [0, -1, 0], police: 'front', props: ['bed:1.0:-4.6', 'tv:-1.9:-1.6'] },
      objects: [
        { id: 'accuse', prop: 'board', wall: 'back', u: 0.3, act: 'panel', puzzle: 'who', label: 'Make your accusation' },
        { id: 'photo', prop: 'marker', x: -0.6, z: -3.5, act: 'examine', label: 'Examine the photograph on the floor', card: { kind: 'photo', title: 'Polaroid', body: 'Gene Marlow, smiling, Room 6. Someone else is reflected in the TV screen.', img: 'scene_33' } },
      ],
      puzzles: [{ id: 'who', kind: 'accuse', prompt: 'Who killed Gene Marlow?', options: M_SUSPECTS.map(({ id, name, desc }) => ({ id, name, desc })), answer: (v) => v.killer, sets: 'named' }],
      exits: [{ id: 'out', label: 'Walk out to the squad cars', wall: 'front', u: 0.7, type: 'door', ok: true, requires: ['named'], locked: 'Not until you name the killer.' }] },
  ],
};

const G_SUSPECTS = [
  { id: 'livia', name: 'Livia Varro', desc: 'Curator. Has every key.', mark: 'L.V.' },
  { id: 'otto', name: 'Otto Reyes', desc: 'Night guard. Twenty years on the job.', mark: 'O.R.' },
  { id: 'nina', name: 'Nina Park', desc: 'Art student. Copies the masters.', mark: 'N.P.' },
];
const PAINTINGS = [
  { id: 'peristyle', name: 'The Peristyle' }, { id: 'curia', name: 'The Senate at Night' }, { id: 'colonnade', name: 'Colonnade in Rain' }, { id: 'triclinium', name: 'The Last Supper of Gaius' },
];
const GALLERY = {
  id: 'gallery', theme: 'crime', title: 'The Aurelius Gallery Heist', cover: null, coverUrl: '/assets/gallery/curia.webp',
  blurb: 'A marble bust vanished overnight. Spot the forgery, crack the sculpture sequence, read the cameras.',
  minutes: { survivor: 13, nightmare: 8 }, penalty: { survivor: 45, nightmare: 75 },
  intro: 'The bust of Marcus Aurelius is gone from its pedestal, and the gallery doors sealed themselves at midnight. You have until the morning shift to find out who took it — and how to get out.',
  escapeImg: null, escapeUrl: '/assets/gallery/night_street.webp', escapeText: (v) => `${G_SUSPECTS.find((s) => s.id === v.thief).name} confessed. The bust was in a laundry cart.`,
  gen: (r) => {
    const fake = pick(r, PAINTINGS).id;
    const years = shuffle(r, [121, 161, 180, 212, 49, 65]).slice(0, 4);
    const cam = int(r, 0, 3);
    const t = [[0, 12], [0, 47], [1, 26], [2, 3]];
    return { fake, years, thief: pick(r, G_SUSPECTS).id, cam, camTimes: t };
  },
  suspects: G_SUSPECTS,
  rooms: [
    { id: 'g-main', title: 'The Main Gallery',
      layout: { W: 7, D: 8, H: 3.4, wall: ['#d9d2c0', '#c9c0aa'], floor: 'marble', bulbs: [[-1.6, -4, 1.2], [1.6, -4, 1.2]], spawn: [0, -1, 0], gallery: true, props: ['bench:0:-4'] },
      objects: [
        { id: 'curnote', prop: 'note', x: 0, z: -4, y: 0.5, act: 'examine', label: "Read the curator's note", card: { kind: 'note', title: "Curator's note", body: 'Every genuine work from the Varro collection carries the artist\'s mark: a tiny bronze owl in the lower corner.\n\nOne of these is a copy. The forger hid something behind it.' } },
        ...PAINTINGS.map((p, i) => ({ id: 'p_' + p.id, prop: 'painting', img: p.id, wall: ['left', 'left', 'right', 'right'][i], u: [0.35, 0.7, 0.35, 0.7][i], v: 0.52, act: 'examine', label: `Study "${p.name}"`, card: { kind: 'tag', title: p.name, body: (v) => (v.fake === p.id ? 'Oil on canvas. The varnish is suspiciously fresh. The lower corner is… plain.' : 'Oil on canvas. In the lower right corner, a tiny bronze owl.') } })),
        ...PAINTINGS.map((p, i) => ({ id: 'b_' + p.id, prop: 'none', wall: ['left', 'left', 'right', 'right'][i], u: [0.35, 0.7, 0.35, 0.7][i], v: 0.22, act: 'search', label: `Look behind "${p.name}"`, has: (v) => v.fake === p.id, gives: 'key' })),
      ],
      exits: [{ id: 'sculpt', label: 'The sculpture hall', wall: 'back', u: 0.5, type: 'arch', ok: true, requires: ['item:key'], locked: 'A brass gate. It needs the gallery key.' }] },
    { id: 'g-sculpt', title: 'The Sculpture Hall',
      layout: { W: 6, D: 9, H: 3.6, wall: ['#cfc6b0', '#bdb39a'], floor: 'marble', bulbs: [[0, -3, 1.0], [0, -7, 1.0]], spawn: [0, -1, 0], gallery: true },
      objects: [
        ...[['statue_deflector', -2, -3.2], ['statue_asker', 2, -3.2], ['bust_seneca', -2, -6.5], ['bust_marcus', 2, -6.5]].map(([img, x, z], i) => ({ id: 's' + i, prop: 'pedestal', img: img + '_cut', empty: img === 'bust_marcus', x, z, act: 'press', label: (v) => `Press the plaque — ${ROMAN(v.years[i])} AD` })),
        { id: 'plaq', prop: 'note', wall: 'back', u: 0.5, v: 0.55, act: 'examine', label: 'Read the inscription', card: { kind: 'tag', title: 'Inscription above the door', body: 'HISTORIA ORDINEM SERVAT\n\n"History keeps its order." Touch the oldest first.' } },
      ],
      sequence: { order: (v) => [0, 1, 2, 3].sort((a, b) => v.years[a] - v.years[b]).map((i) => 's' + i), sets: 'seq' },
      exits: [{ id: 'sec', label: 'The security office', wall: 'back', u: 0.5, type: 'door', ok: true, requires: ['seq'], locked: 'Sealed. Something about the plaques…' }] },
    { id: 'g-security', title: 'Security Office',
      layout: { W: 4.4, D: 5, H: 2.5, wall: ['#5c6470', '#3a4048'], floor: 'tiles', bulbs: [[0, -2.5, 0.9]], spawn: [0, -0.9, 0], props: ['desk:0:-4.2', 'monitor:0:-4.35'] },
      objects: [
        { id: 'feeds', prop: 'note', x: 0.6, z: -4.15, y: 0.79, act: 'examine', label: 'Check the camera log', card: { kind: 'receipt', title: 'Camera log', body: (v) => ['Cam 1 — Main Gallery', 'Cam 2 — Sculpture Hall', 'Cam 3 — Loading Dock', 'Cam 4 — Curator Office'].map((c, i) => `${c} ... ${i === v.cam ? `SIGNAL LOST ${String(v.camTimes[i][0]).padStart(2, '0')}:${String(v.camTimes[i][1]).padStart(2, '0')}` : 'OK'}`).join('\n') } },
        { id: 'roster', prop: 'note', wall: 'left', u: 0.5, v: 0.6, act: 'examine', label: 'Read the duty roster', card: { kind: 'note', title: 'Duty roster', body: 'The curator\'s office door code is the time the thief cut the camera.\n(24h, no colon.)' } },
        { id: 'kpad', prop: 'keypad', exit: 'office', act: 'panel', puzzle: 'kp', label: 'Use the keypad' },
      ],
      puzzles: [{ id: 'kp', kind: 'digits', style: 'keypad', len: 4, prompt: 'Office door keypad.', answer: (v) => v.camTimes[v.cam].map((x) => String(x).padStart(2, '0')).join(''), sets: 'kp' }],
      exits: [{ id: 'office', label: "The curator's office", wall: 'right', u: 0.6, type: 'door', ok: true, requires: ['kp'], locked: 'Keypad lock.' }] },
    { id: 'g-office', title: "The Curator's Office",
      layout: { W: 5, D: 5.5, H: 2.8, wall: ['#6b2e2e', '#3a1414'], floor: 'wood', bulbs: [[0, -2.7, 1.0]], spawn: [0, -0.9, 0], uv: true, props: ['desk:0:-4.4', 'shelf:-2.2:-3', 'photo:right:0.3:night_street'] },
      writing: [{ text: (v) => `${G_SUSPECTS.find((s) => s.id === v.thief).mark} WAS HERE`, wall: 'back', u: 0.7, v: 0.7, kind: 'uv' }],
      objects: [
        { id: 'uvlamp', prop: 'marker', x: 1.2, z: -3.6, act: 'take', gives: 'uv', label: 'Take the UV torch', card: { kind: 'tag', title: 'UV torch', body: 'Press F (or UV) to switch to ultraviolet. Fingerprints and invisible ink glow.' } },
        { id: 'cart', prop: 'marker', x: -1.2, z: -2.4, act: 'examine', label: 'Examine the laundry cart', card: { kind: 'tag', title: 'Laundry cart', body: 'Marble dust in the bottom. Something heavy rode in here tonight.' } },
        { id: 'accuse', prop: 'board', wall: 'left', u: 0.55, act: 'panel', puzzle: 'who', label: 'Name the thief' },
      ],
      puzzles: [{ id: 'who', kind: 'accuse', prompt: 'Who stole the bust of Marcus Aurelius?', options: G_SUSPECTS.map(({ id, name, desc }) => ({ id, name, desc })), answer: (v) => v.thief, sets: 'named' }],
      exits: [{ id: 'out', label: 'The fire exit', wall: 'front', u: 0.3, type: 'door', ok: true, requires: ['named'], locked: 'Alarmed. Name the thief and the police will open it.' }] },
  ],
};

export const SCENARIOS = { wren: WREN, xmas: XMAS, cellar: CELLAR, halloway: HALLOWAY, motel: MOTEL, gallery: GALLERY };
export const BY_THEME = { horror: ['wren', 'xmas', 'cellar'], crime: ['halloway', 'motel', 'gallery'] };
export const txt = (x, v) => (typeof x === 'function' ? x(v) : x);

/** The correct exit of a room for this game's random variables. */
export function exitIsCorrect(room, ex, v) {
  if (room.variants) return ex.id === room.variants[v.var[room.id]].ok;
  if (ex.okVar) return ex.id === v[ex.okVar];
  return !!ex.ok;
}
export function roomWriting(room, v) {
  if (room.variants) return room.variants[v.var[room.id]].writing.map((text, i) => ({ text, ...room.writingSlots[i] }));
  return (room.writing || []).filter((w) => !w.show || w.show(v)).map((w) => ({ ...w, text: txt(w.text, v) }));
}
