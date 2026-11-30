// Escape room content. Images are Deadly Whispers stills from Higgsfield (public/assets/horror).
// Positions (x, y) are percentages of the room photo.

export const CHARACTERS = {
  13: { name: 'The Man in the Hat', line: 'He was standing at the foot of your bed the whole time.' },
  14: { name: 'The Smiling Widow', line: 'She never stopped smiling. Not even when she found you.' },
  15: { name: 'The Crawler', line: 'It lives under the floorboards. Now so do you.' },
  16: { name: 'The Photographer', line: 'Say cheese. This one is for the album.' },
  17: { name: 'The Undertaker', line: 'He already measured you for the box.' },
  18: { name: 'The Lodger', line: 'He has rented the room you were hiding in for forty years.' },
  19: { name: 'The Hag', line: 'She crawled out of the closet faster than you could scream.' },
  20: { name: 'The Patient', line: 'He gave you a thumbs up. Then he got hungry.' },
  21: { name: 'The Porcelain Bride', line: 'She wanted someone to dance with. Forever.' },
  59: { name: 'The Night Watchman', line: 'He keeps watch. He keeps everything.' },
  60: { name: 'The Butcher Brother', line: 'He was in the pantry. Waiting for dinner.' },
  61: { name: 'The Big Brother', line: 'He does not like visitors in the basement.' },
  62: { name: 'The Neighbor', line: 'Shhh. He saw you through the blinds.' },
  63: { name: 'The Smiling Son', line: 'He just wanted a hug. A long, long hug.' },
  64: { name: 'The Visitor', line: 'He let himself in. He always does.' },
  97: { name: 'The Elf', line: 'He moved again. This time, onto you.' },
  milk: { name: 'The Milk Man', line: 'The Milk Man is coming. He always delivers.' },
};

export const HORROR = {
  title: 'The House on Wren Street',
  minutes: { survivor: 7, nightmare: 5 },
  lives: { survivor: 3, nightmare: 1 },
  intro: 'You wake up at 11:48 PM. The house is silent except for something breathing in the walls. Find the writing — it only shows in your light. Choose the right door. Remember every number. Get out before they find you.',
  escapeImg: 'scene_92',
  rooms: [
    {
      id: 'bedroom', title: 'The Bedroom', img: 'scene_70', type: 'choice',
      blood: [
        { text: 'HE WATCHES THROUGH THE GLASS', x: 50, y: 13, rot: -4, size: 1.0 },
        { text: 'SHE WAITS BEHIND THE CLOTHES', x: 46, y: 78, rot: 3, size: 0.95 },
      ],
      digitPos: { x: 82, y: 40, rot: 8 },
      exits: [
        { id: 'window', label: 'Climb out the window', ok: false, scare: 62, peek: 'scene_71' },
        { id: 'closet', label: 'Hide in the closet', ok: false, scare: 19, peek: 'scene_38' },
        { id: 'door', label: 'The bedroom door', ok: true },
      ],
    },
    {
      id: 'hall', title: 'The Upstairs Hall', img: 'scene_10', type: 'choice',
      blood: [
        { text: 'THE LEFT ROOM IS NEVER EMPTY', x: 50, y: 16, rot: -3, size: 1.0 },
        { text: 'NOTHING THAT BATHES HERE IS ALIVE', x: 54, y: 66, rot: 2, size: 0.9 },
      ],
      digitPos: { x: 22, y: 42, rot: -10 },
      exits: [
        { id: 'left', label: 'The room on the left', ok: false, scare: 16, peek: 'scene_33' },
        { id: 'bath', label: 'The bathroom', ok: false, scare: 21 },
        { id: 'stairs', label: 'The stairs at the end', ok: true },
      ],
    },
    {
      id: 'stairs', title: 'The Staircase', img: 'scene_77', type: 'choice',
      blood: [
        { text: 'WHAT CLIMBS BACK UP NEVER COMES DOWN', x: 58, y: 12, rot: -2, size: 0.9 },
        { text: 'THE ATTIC BELONGS TO HIM', x: 60, y: 46, rot: 4, size: 1.0 },
      ],
      digitPos: { x: 76, y: 26, rot: 6 },
      exits: [
        { id: 'up', label: 'Run back upstairs', ok: false, scare: 15, peek: 'scene_23' },
        { id: 'attic', label: 'Pull down the attic hatch', ok: false, scare: 13, peek: 'scene_39' },
        { id: 'down', label: 'Keep going down', ok: true },
      ],
    },
    {
      id: 'front', title: 'The Front Hall', img: 'scene_82', type: 'choice',
      blood: [
        { text: "DON'T LOOK AT THEM", x: 60, y: 14, rot: -5, size: 1.15 },
        { text: 'THE FRONT DOOR IS A MOUTH', x: 52, y: 70, rot: 3, size: 0.95 },
        { text: 'FOLLOW THE SMELL OF DINNER', x: 46, y: 88, rot: -2, size: 0.85 },
      ],
      digitPos: { x: 30, y: 36, rot: -6 },
      exits: [
        { id: 'frontdoor', label: 'Open the front door', ok: false, scare: 63, peek: 'scene_83' },
        { id: 'living', label: 'Walk past them into the living room', ok: false, scare: 60 },
        { id: 'kitchen', label: 'The kitchen', ok: true },
      ],
    },
    {
      id: 'kitchen', title: 'The Kitchen', img: 'scene_84', type: 'choice',
      blood: [
        { text: 'IT IS HUNGRY BELOW', x: 50, y: 12, rot: -3, size: 1.1 },
        { text: 'THE PANTRY IS FULL OF HIM', x: 50, y: 70, rot: 2, size: 0.95 },
        { text: 'GRANDMA KEEPS THE KEY', x: 52, y: 88, rot: -2, size: 0.85 },
      ],
      exits: [
        { id: 'basement', label: 'The basement stairs', ok: false, scare: 61 },
        { id: 'pantry', label: 'The pantry', ok: false, scare: 60 },
        { id: 'guest', label: "Grandma's room", ok: true },
      ],
    },
    {
      id: 'guest', title: "Grandma's Room", img: 'scene_99', type: 'choice',
      blood: [
        { text: 'HE MOVES WHEN YOU LOOK AWAY', x: 50, y: 12, rot: -4, size: 1.0 },
        { text: 'NEVER TURN YOUR BACK ON HIM', x: 44, y: 86, rot: 2, size: 0.9 },
        { text: 'THE BACK HALL. WALK BACKWARDS.', x: 54, y: 30, rot: 3, size: 0.75 },
      ],
      exits: [
        { id: 'bed', label: 'Hide under the bed', ok: false, scare: 15, peek: 'scene_23' },
        { id: 'wardrobe', label: 'Hide in the wardrobe', ok: false, scare: 19, peek: 'scene_38' },
        { id: 'backwards', label: 'The back hall door', ok: true },
      ],
    },
    {
      id: 'backdoor', title: 'The Back Door', img: 'scene_78', type: 'lock',
      blood: [
        { text: 'THE NUMBERS ON THE WALLS', x: 46, y: 12, rot: -3, size: 1.0 },
        { text: 'IN THE ORDER YOU FOUND THEM', x: 46, y: 22, rot: 2, size: 0.9 },
      ],
      puzzle: { kind: 'digits', len: 4, prompt: 'A rusted padlock hangs from the chain. Four dials.' },
      exits: [],
    },
  ],
};

export const CRIME = {
  title: 'The Halloway Case',
  minutes: { survivor: 14, nightmare: 9 },
  lives: { survivor: 99, nightmare: 99 },
  penalty: { survivor: 45, nightmare: 75 },
  intro: 'October 1977. Margaret Halloway was found dead in her bedroom on Wren Street. You came to look one more time — and the door locked behind you. The killer left the house rigged. Search the evidence, solve each lock, and name the killer before the house burns down at midnight.',
  escapeImg: 'scene_86',
  rooms: [
    {
      id: 'c-bedroom', title: "The Victim's Bedroom", img: 'scene_70', type: 'lock',
      evidence: [
        { id: 'clock', x: 24, y: 63, label: '1', kind: 'tag', title: 'Alarm clock (smashed)', body: 'The clock face is cracked from a blow. It stopped — the red digits are frozen. Coroner: "Time of death consistent with the clock."' },
        { id: 'note1', x: 72, y: 30, label: '2', kind: 'note', title: 'Typed note, taped to the blinds', body: 'SHE STOPPED WHEN THE CLOCK DID.\nSO DOES THE DOOR.\n\n— a friend' },
        { id: 'bed', x: 60, y: 86, label: '3', kind: 'tag', title: 'Bedding', body: 'Pillow missing. Fibers of coarse hemp rope on the blanket edge. Whoever did this came prepared.' },
      ],
      puzzle: { kind: 'digits', len: 4, answer: '1148', prompt: 'The bedroom door has a 4-digit keypad lock.' },
      tape: true,
    },
    {
      id: 'c-hall', title: 'Upstairs Hall', img: 'scene_10', type: 'choice',
      evidence: [
        { id: 'boots', x: 50, y: 84, label: '4', kind: 'tag', title: 'Boot prints on the carpet', body: 'Muddy size-11 work boots. They walk past the first two doors without stopping and end at the far room.' },
        { id: 'diary', x: 18, y: 50, label: '5', kind: 'note', title: "Margaret's diary, torn page", body: '"Harold never goes into the far room anymore. Neither do the children. That is where I keep the letters I can\'t let him find."' },
        { id: 'lights', x: 70, y: 34, label: '6', kind: 'tag', title: 'Christmas lights', body: 'Still plugged in. Neighbors reported them blinking all night — someone was here after 11.' },
      ],
      exits: [
        { id: 'kids', label: "The children's room", ok: false },
        { id: 'bath', label: 'The bathroom', ok: false },
        { id: 'far', label: 'The far room (the study)', ok: true },
      ],
      tape: true,
    },
    {
      id: 'c-stairs', title: 'The Study Stairs', img: 'scene_77', type: 'lock',
      evidence: [
        { id: 'cipher', x: 30, y: 32, label: '7', kind: 'note', title: 'Envelope pinned to a family photo', body: 'Inside, in block letters:\n\nZDWHU\n\nOn the back: "Harold\'s old Navy trick. Count back three."' },
        { id: 'box', x: 64, y: 70, label: '8', kind: 'tag', title: 'Strongbox on the stairs', body: 'A letter-lock strongbox. Five letter wheels. A tag reads: "Where she was found last — I washed my hands of it."' },
        { id: 'photos', x: 14, y: 22, label: '9', kind: 'photo', title: 'Family photos', body: 'Harold in Navy whites, 1952. Margaret and her sister Rose at a lake. A neighbor, Dale Pruitt, at a block party — waving with his left hand, a beer in his right.' },
      ],
      puzzle: { kind: 'word', len: 5, answer: 'WATER', prompt: 'A five-letter word lock on the strongbox.' },
      tape: true,
    },
    {
      id: 'c-kitchen', title: 'The Kitchen', img: 'scene_84', type: 'lock',
      evidence: [
        { id: 'receipt', x: 60, y: 62, label: '10', kind: 'receipt', title: 'Receipt (found in the strongbox)', body: 'FENWICK HARDWARE — Oct 14 1977\nHEMP ROPE 25FT ...... 4.25\nWORK GLOVES ......... 2.80\nLYE SOAP ............ 3.15\n-------------------------\nTOTAL ............... ????\nSigned: D. Pruitt' },
        { id: 'sink', x: 30, y: 58, label: '11', kind: 'tag', title: 'Kitchen sink', body: 'Scrubbed with lye. Traces of blood in the drain trap. A left-handed smear on the faucet — three fingers and a palm.' },
        { id: 'safe', x: 86, y: 74, label: '12', kind: 'note', title: 'Wall safe behind the calendar', body: 'Four dials. A scrap of paper wedged in the hinge: "WHAT HE PAID FOR IT. NO DOTS."' },
      ],
      puzzle: { kind: 'digits', len: 4, answer: '1020', prompt: 'The wall safe has four number dials.' },
      tape: true,
    },
    {
      id: 'c-front', title: 'The Front Hall', img: 'scene_82', type: 'accuse',
      evidence: [
        { id: 'alibi', x: 22, y: 30, label: '13', kind: 'note', title: 'Statements (from the safe)', body: 'HAROLD HALLOWAY (husband): at the Elks Lodge until 12:30 AM. 9 witnesses.\nROSE BENNETT (sister): in Toledo — long-distance call logged 11:40 PM.\nDALE PRUITT (neighbor): "home alone, asleep by ten."' },
        { id: 'door', x: 18, y: 70, label: '14', kind: 'tag', title: 'Front door', body: 'Bolted from inside with a padlock wired to a timer. A brass plate is screwed above the lock:\n"NAME ME AND YOU MAY LEAVE."' },
        { id: 'coat', x: 66, y: 56, label: '15', kind: 'tag', title: 'Coat rack', body: 'A pair of muddy size-11 work boots tucked behind the coats. A Fenwick Hardware bag in the pocket of a plaid jacket.' },
      ],
      puzzle: { kind: 'accuse', answer: 'dale', options: [
        { id: 'harold', name: 'Harold Halloway', desc: 'Husband. Navy veteran. Right-handed.' },
        { id: 'rose', name: 'Rose Bennett', desc: "Victim's sister. Lives in Toledo." },
        { id: 'dale', name: 'Dale Pruitt', desc: 'Neighbor. Size 11 boots. Left-handed.' },
      ], prompt: 'Who killed Margaret Halloway?' },
      tape: true,
    },
  ],
};

export const THEMES = { horror: HORROR, crime: CRIME };
