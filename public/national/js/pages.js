// National Level 2.0 — every amenity from the original app, rebuilt.
import { COURSES, COACH_MODES, PERSONAS, SCENARIOS, TRACKS, DRIVE_WISE, DEAL, INVENTORY, NEEDS, TEAM, DOCS, allLessons } from './data.js';
import { $, $$, esc, icon, S, save, addXP, toast, copy, ring, animateRings, startQuiz, randomQuestions, touchStreak, PASS } from './core.js';
import * as FX from './fx.js';

const head = (kick, title, lead = '', right = '') => `<section class="ph"><div class="wrap row between" style="align-items:end"><div><p class="kick">${kick}</p><h1 class="d chrome">${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>${right}</div></section>`;
const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

// ---------------------------------------------------------------- AI COACH
const OBJ = [
  { k: /insult|carmax|trade.*(low|worth)|worth more|lowball/i, read: 'He feels disrespected — it\'s about his truck, not the math.', words: '"It sounds like that number feels disrespectful, especially for a truck you\'ve taken care of." Then stop talking and let it land.', close: '"Would you be against me showing you the real KBB and CarMax offers side by side?"', from: 'Name the Feeling' },
  { k: /think about it|sleep on|not today|come back|wait/i, read: 'Something is unresolved, and "why" will only make them defend it.', words: '"What\'s making later feel like the better time?"', close: '"Would it be a terrible idea to look at what would have to be true for today to make sense?"', from: 'Kill the "Why"' },
  { k: /price|expensive|too much|lot for|payment|afford|budget/i, read: 'Price shows up when value doesn\'t. The walkaround never landed in their life.', words: 'Go back to their words: "You told me you drive to Jacksonville every other weekend — this is a second set of eyes on I-95 when you\'re worn out."', close: '"Do you want to see it with the lowest payment, or the shortest term?"', from: "Price Shows Up When Value Doesn't" },
  { k: /wife|husband|spouse|partner|talk to/i, read: 'They want to make the decision together — respect it and include them.', words: '"It sounds like this is a decision you two make together, and that matters."', close: '"Would you be against a quick FaceTime so they can see it while you\'re sitting in it?"', from: 'Hand Them the Wheel' },
  { k: /other dealer|shopping|quote|better deal|cheaper|internet/i, read: 'If you sound like every salesperson, you get shopped on price.', words: '"I\'m about to sound like every salesperson you\'ve ever met… so let me show you the real numbers instead."', close: 'Hand them the real thing: real offers, not a range.', from: "Don't Be the Other Guy" },
  { k: /just looking|browsing|not buying/i, read: 'Saying yes to a salesperson feels like committing — so they protect themselves with no.', words: '"Would it be a terrible idea to take a quick look while you\'re here?"', close: '"No" feels safe — and it moves you forward.', from: 'No Is the New Yes' },
];
const DEMO_REPLIES = {
  deal: (t) => `<b>The math:</b> at ${DEAL.apr.Good}% for 72 months, every $1,000 financed is about ${money(1000 * (DEAL.apr.Good / 1200) / (1 - (1 + DEAL.apr.Good / 1200) ** -72))}/mo. <b>The levers:</b> term, down, trade equity and City Care (${money(DEAL.cityCare)}, optional). <b>The T.O. plan:</b> summarize their world until you get a "that's right," then bring in the manager with two options, their pick.`,
  walk: (t) => `<b>Feature:</b> pick the one that matches what they told you${t ? ` ("${esc(t.slice(0, 60))}")` : ''}. <b>Function:</b> say what it does in one line. <b>Benefit:</b> land it in their life, in their words — then ask "so what?" for them until it does. Three benefits they remember beat ten they won't.`,
  follow: () => `<b>Text:</b> "Have you given up on getting into a new Sportage?" <b>Why it works:</b> nobody likes being told they quit, so it gets answered. <b>Call:</b> open with an accusation audit — "It probably feels like I'm calling to pressure you."`,
  coachme: () => `<b>Game film:</b> count your "why" questions and swap each for "what" or "how". Find every tie-down ("right?") and replace it with a summary that earns "that's right". Label one feeling out loud, then stay quiet.`,
};
function scoreLine(t) {
  const hits = [], miss = [];
  if (/it (sounds|seems|looks) like/i.test(t)) hits.push('Labeled the feeling');
  if (/would (you|it) be (against|a terrible idea)|have you given up/i.test(t)) hits.push('No-oriented question');
  if (/^(what|how)\b|\b(what|how) (would|is|are|do|does|made)/i.test(t)) hits.push('Calibrated "what/how"');
  if (/you told me|so let me make sure|so .*(and|,).*(and|,)/i.test(t)) hits.push('Summarized their world');
  if (/\bwhy\b/i.test(t)) miss.push('"Why" puts them on defense');
  if (/,? right\?|wouldn'?t you\?|isn'?t it\?/i.test(t)) miss.push('Tie-down trains fake yeses');
  if (/^i (hear|understand|think)/i.test(t)) miss.push('Starts with "I"');
  if (/drives itself|basically drives/i.test(t)) miss.push('Overselling safety');
  return { hits, miss, delta: hits.length * 8 - miss.length * 7 };
}
const OPENERS = {
  Danielle: 'Hi… I\'m just kind of looking. This is my first time buying a car on my own, so I don\'t really know what I\'m doing.',
  Mike: 'I\'ve got a CarMax offer for my truck and a quote from another dealer. Can you beat it or not?',
  Marcus: 'Honestly my Jeep payment is killing me. $689 a month and the gas on top of that. I need out.',
  Priya: 'I like it, but my husband and I make the decision together. I can\'t do anything today.',
  Jason: 'I emailed four dealers. Here\'s the lowest quote. Just tell me your best price.',
};
const FOLLOWS = ['Okay… that actually makes sense.', 'Hmm. I mean, I guess. What else?', 'That\'s right — that\'s exactly it.', 'I don\'t know, it still feels like a lot.', 'Alright, what would you do in my shoes?'];

function coach(main) {
  let mode = 'objection', persona = PERSONAS[0].name, sc = 50, scenario = SCENARIOS[0];
  main.innerHTML = head('AI sales coach', 'Rehearse the hard part', 'Built on Edison\'s playbook and the lessons in this program.') + `
  <section><div class="wrap coach">
    <div class="modes">${COACH_MODES.map((m) => `<button class="mode" data-mode="${m.id}" aria-pressed="${m.id === mode}"><b>${m.label}</b><span>${m.sub}</span></button>`).join('')}
      <p class="note">Demo coach: answers are scripted from the National Level lessons. The production coach runs on your AI model.</p></div>
    <div class="card convo">
      <div id="rp"></div>
      <div class="log" id="log" aria-live="polite"></div>
      <form class="composer" id="cf"><input type="text" id="ci" placeholder="Paste what the customer said…" aria-label="Message"><button class="btn gold" type="submit">${icon('arrow')}</button></form>
    </div>
  </div></section>`;
  const log = $('#log'), ci = $('#ci');
  const say = (who, html) => { const m = document.createElement('div'); m.className = `msg ${who}`; m.innerHTML = html; log.append(m); log.scrollTop = log.scrollHeight; };
  const think = (fn) => { const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>'; log.append(t); log.scrollTop = log.scrollHeight; setTimeout(() => { t.remove(); fn(); }, 700 + Math.random() * 500); };
  const setup = () => {
    log.innerHTML = '';
    $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    if (mode === 'roleplay') {
      sc = 50;
      $('#rp').innerHTML = `<div class="personas">${PERSONAS.map((p) => `<button class="persona" data-p="${p.name}" aria-pressed="${p.name === persona}"><b>${p.name}</b><span class="note">${p.mood}</span></button>`).join('')}</div>
        <div class="row" style="margin-top:8px"><select id="scn" aria-label="Scenario" style="max-width:240px">${SCENARIOS.map((s) => `<option ${s === scenario ? 'selected' : ''}>${s}</option>`).join('')}</select>
        <div style="flex:1"><div class="row between note"><span>Live score</span><b id="scv">${sc}</b></div><div class="meter"><i id="scm" style="--w:${sc}%"></i></div></div></div>`;
      const p = PERSONAS.find((x) => x.name === persona);
      say('ai', `<b>${p.name}</b> · ${esc(p.summary)}`);
      think(() => say('ai', esc(OPENERS[persona])));
      ci.placeholder = `Reply to ${persona}…`;
    } else {
      $('#rp').innerHTML = '';
      const m = COACH_MODES.find((x) => x.id === mode);
      say('ai', `<b>${m.label}.</b> ${m.sub}. ${mode === 'objection' ? 'Paste exactly what the guest said.' : 'Tell me about the guest or the deal.'}`);
      ci.placeholder = mode === 'objection' ? 'e.g. "I need to think about it"' : 'Describe the situation…';
    }
  };
  main.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mode]'); if (m) { mode = m.dataset.mode; setup(); return; }
    const p = e.target.closest('[data-p]'); if (p) { persona = p.dataset.p; setup(); }
  });
  main.addEventListener('change', (e) => { if (e.target.id === 'scn') scenario = e.target.value; });
  $('#cf').addEventListener('submit', (e) => {
    e.preventDefault(); const t = ci.value.trim(); if (!t) return; ci.value = '';
    say('me', esc(t));
    if (mode === 'objection') {
      const o = OBJ.find((x) => x.k.test(t)) || OBJ[1];
      think(() => say('ai', `<b>The read:</b> ${o.read}<br><br><b>The words:</b> ${o.words}<br><br><b>The close:</b> ${o.close}<br><span class="note">From the lesson “${esc(o.from)}”.</span>`));
    } else if (mode === 'roleplay') {
      const r = scoreLine(t); sc = Math.max(0, Math.min(100, sc + r.delta + 2));
      $('#scv').textContent = sc; $('#scm').style.setProperty('--w', sc + '%');
      const chips = [...r.hits.map((h) => `<span class="pill good">${icon('check')} ${h}</span>`), ...r.miss.map((h) => `<span class="pill" style="color:var(--bad)">${icon('x')} ${h}</span>`)].join(' ');
      if (r.delta > 0) { FX.sound.correct(1); } else if (r.delta < 0) FX.sound.wrong();
      think(() => { say('ai', esc(r.delta > 6 ? FOLLOWS[2] : r.delta < 0 ? FOLLOWS[3] : FOLLOWS[(Math.random() * FOLLOWS.length) | 0])); if (chips) say('ai', `<span class="note">Coach:</span> ${chips}`); });
    } else think(() => say('ai', DEMO_REPLIES[mode](t)));
  });
  setup();
}

// ---------------------------------------------------------------- DEAL MATCH
function dealMatch(main) {
  main.innerHTML = head('Deal Match', 'The right car, the real math', 'Guest needs plus inventory in, a tailored pitch plan out. APR tiers, tax and City Care match the live app\'s settings.') + `
  <section><div class="wrap grid g2" style="align-items:start">
    <form class="card stack" id="dm">
      <div class="grid g2" style="gap:12px">
        <label class="f">Target payment / mo<input type="number" id="pay" value="550" min="100" step="10"></label>
        <label class="f">Cash down<input type="number" id="down" value="3000" min="0" step="500"></label>
        <label class="f">Trade value<input type="number" id="tv" value="9000" min="0" step="500"></label>
        <label class="f">Trade payoff<input type="number" id="po" value="6000" min="0" step="500"></label>
        <label class="f">Credit<select id="cr">${Object.keys(DEAL.apr).map((k) => `<option ${k === 'Good' ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
        <label class="f">Term<select id="tm"><option>60</option><option selected>72</option><option>84</option></select></label>
      </div>
      <div><p style="font-weight:800;font-size:13px;color:var(--mute);margin:6px 0">What did they tell you? (their must-haves)</p><div class="row" id="needs" style="gap:6px">${NEEDS.map((n) => `<button type="button" class="chip" aria-pressed="${['family', 'third row', 'tech'].includes(n)}" data-need="${n}">${n}</button>`).join('')}</div></div>
      <label class="row" style="gap:10px;font-weight:700"><input type="checkbox" id="cc" style="width:20px;height:20px"> Include City Care (${money(DEAL.cityCare)}, optional)</label>
      <p class="note">Sample inventory and prices for the demo.</p>
    </form>
    <div id="dmout" class="stack"></div>
  </div></section>`;
  const val = (id) => +$('#' + id).value || 0;
  const calc = () => {
    const apr = DEAL.apr[$('#cr').value] / 1200, n = val('tm'), needs = $$('[data-need][aria-pressed=true]').map((b) => b.dataset.need);
    const equity = val('tv') - val('po');
    const rows = INVENTORY.map((v) => {
      const financed = v.price * (1 + DEAL.tax / 100) + ($('#cc').checked ? DEAL.cityCare : 0) - val('down') - equity;
      const pay = financed * apr / (1 - (1 + apr) ** -n);
      const fit = needs.filter((x) => v.tags.includes(x)).length;
      const budget = Math.max(0, 1 - Math.max(0, pay - val('pay')) / val('pay'));
      const score = Math.round((needs.length ? fit / needs.length : 0.5) * 60 + budget * 40);
      return { v, pay, score, fit, hit: needs.filter((x) => v.tags.includes(x)) };
    }).sort((a, b) => b.score - a.score).slice(0, 3);
    $('#dmout').innerHTML = `<p class="kick">Top matches · equity ${money(equity)}</p>` + rows.map((r, k) => `
      <div class="card spot" style="animation:pop .5s ${k * 0.08}s var(--spring) both">
        <div class="row between"><div><h3 style="font-size:22px">${r.v.model} <span class="mute" style="font-weight:600">${r.v.trim}</span></h3><p class="note" style="margin:2px 0 0">${r.v.body} · ${r.v.seats} seats · Drive Wise ${r.v.tier}${r.v.mpg ? ` · ${r.v.mpg} mpg` : ' · electric'}</p></div>
          <div class="ring" style="width:72px;height:72px">${ring(r.score / 100, 72, 7)}<div class="v"><b style="font-size:18px">${r.score}</b></div></div></div>
        <div class="row" style="margin-top:12px;gap:18px"><div><b style="font-size:26px;font-stretch:125%">${money(r.pay)}</b><span class="note"> /mo · ${$('#tm').value} mo</span></div><span class="pill ${r.pay <= val('pay') ? 'good' : ''}">${r.pay <= val('pay') ? 'Inside budget' : `${money(r.pay - val('pay'))} over`}</span></div>
        <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:800;color:var(--gold)">Pitch plan</summary><ol class="mute" style="margin:10px 0 0;padding-left:20px">
          <li>Summarize their world until you hear "that's right" — ${r.hit.length ? r.hit.map(esc).join(', ') : 'their must-haves'}.</li>
          ${r.hit.slice(0, 3).map((h) => `<li><b>${esc(h)}:</b> Feature → Function → a benefit in their words.</li>`).join('')}
          <li>Numbers: "Do you want to see it with the lowest payment, or the shortest term?"</li></ol></details>
      </div>`).join('');
    animateRings($('#dmout'));
  };
  $('#dm').addEventListener('input', calc);
  $('#needs').addEventListener('click', (e) => { const b = e.target.closest('[data-need]'); if (!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); calc(); });
  calc();
}

// ---------------------------------------------------------------- DRIVE WISE
function driveWise(main, ctx) {
  const certQs = () => randomQuestions(12, (l) => l.c.slug === 'drive-wise');
  main.innerHTML = head('Certification', 'Drive Wise Decoded', 'Green, Blue, Gold. Learn what every sensor sees, then certify.', `<button class="btn gold" data-cert>${icon('trophy')} Take the certification</button>`) + `
  <section><div class="wrap">
    ${S.cert ? `<div class="card" style="margin-bottom:18px;background:linear-gradient(120deg,rgba(243,196,107,.22),rgba(123,92,255,.18));border-color:rgba(243,196,107,.5)"><div class="row between"><div><p class="kick">Certified</p><h3 style="font-size:24px">Drive Wise Decoded · ${S.cert.pct}%</h3><p class="note">Earned ${esc(S.cert.date)}</p></div>${icon('trophy')}</div></div>` : ''}
    <div class="card" style="padding:0"><div id="car" style="position:relative;height:clamp(360px,50vw,560px)"></div>
      <div class="row" id="senses" style="padding:16px;gap:8px;border-top:1px solid var(--line)"></div><p id="senseinfo" class="mute" style="padding:0 18px 18px;margin:0;min-height:3em"></p></div>
    <div class="grid g3" style="margin-top:22px">${Object.values(DRIVE_WISE).map((t) => `
      <div class="card tier" style="--c:${t.color}"><p class="kick" style="color:${t.color}">${t.label} · ${t.feats.length}</p><h3>${t.sub}</h3>
        <div class="stack" style="margin-top:14px">${t.feats.map(([c, n, code]) => `<div class="feat" style="--c:${t.color}"><span><code>${esc(c)}</code> ${esc(n)}</span>${code ? `<span class="note">“${esc(code)}”</span>` : ''}</div>`).join('')}</div></div>`).join('')}</div>
  </div></section>`;
  import('./stage3d.js').then((m) => ctx.mountCar(m, $('#car'), $('#senses'), $('#senseinfo')));
  $('[data-cert]').addEventListener('click', () => startQuiz({
    title: 'Drive Wise certification', questions: certQs(),
    onDone(pct) { if (pct >= PASS) { S.cert = { pct, date: new Date().toLocaleDateString() }; save(); touchStreak(); } return pct >= PASS ? { nextHref: '#drive-wise', unlocked: 'Drive Wise certified badge' } : {}; },
    nextLabel: 'See your badge', onClose: () => driveWise(main, ctx),
  }));
}

// ---------------------------------------------------------------- PRODUCT
function product(main) {
  main.innerHTML = head('Product', 'Model guide', 'Every model, its seats, its tier — and the walkaround angle.') + `<section><div class="wrap grid g3">${INVENTORY.map((v) => `
    <article class="card spot tilt" data-tilt><div class="row between"><span class="pill" style="color:${DRIVE_WISE[v.tier.toLowerCase()].color}">${icon('radar')} Drive Wise ${v.tier}</span><span class="note">from ${money(v.price)}*</span></div>
      <h3 class="d chrome" style="font-size:34px;margin-top:14px">${v.model}</h3><p class="mute" style="margin:4px 0 12px">${v.body} · ${v.seats} seats${v.mpg ? ` · ${v.mpg} mpg` : ' · all-electric'}</p>
      <div class="row" style="gap:6px">${v.tags.map((t) => `<span class="pill">${esc(t)}</span>`).join('')}</div></article>`).join('')}</div>
    <div class="wrap"><p class="note" style="margin-top:14px">*Illustrative starting prices for the demo — the live guide pulls trims and pricing from your product data.</p></div></section>`;
}

// ---------------------------------------------------------------- DEALS: pencil scorecards
const CATS = ['Greeting', 'Guest sheet', 'Walkaround', 'Demo drive', 'Trade walk', 'Pencil prep'];
function deals(main) {
  const draw = () => {
    main.innerHTML = head('Deals', 'Pencil scorecards', 'Score the presentation before the first pencil. 5 is National Level.') + `
    <section><div class="wrap grid g2" style="align-items:start">
      <form class="card stack" id="sf"><label class="f">Guest / deal<input type="text" id="sg" placeholder="e.g. Danielle — Sportage EX" required></label>
        ${CATS.map((c) => `<div class="row between"><b style="font-size:14px">${c}</b><span class="score5" data-cat="${c}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" aria-label="${c} ${n}${n === 5 ? ' (National Level)' : ''}" aria-pressed="${n === 3}" data-n="${n}">${n}</button>`).join('')}</span></div>`).join('')}
        <button class="btn gold" type="submit">Save scorecard ${icon('check')}</button></form>
      <div class="stack">${S.cards.length ? S.cards.slice().reverse().map((c) => `<div class="card"><div class="row between"><b>${esc(c.g)}</b><span class="pill ${c.pct >= 80 ? 'good' : 'gold'}">${c.pct}%</span></div><div class="bars">${CATS.map((k) => `<div class="b"><span class="note">${k}</span><i style="--w:${c.s[k] * 20}%"></i><b>${c.s[k]}</b></div>`).join('')}</div><p class="note">${esc(c.d)}</p></div>`).join('') : '<div class="empty">Your saved scorecards show up here.</div>'}</div>
    </div></section>`;
    $('#sf').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (!b) return; $$('button', b.parentElement).forEach((x) => x.setAttribute('aria-pressed', x === b)); if (b.dataset.n === '5') FX.sound.tick(); });
    $('#sf').addEventListener('submit', (e) => {
      e.preventDefault(); const s = {};
      $$('[data-cat]').forEach((g) => { s[g.dataset.cat] = +($('[aria-pressed=true]', g)?.dataset.n || 3); });
      const pct = Math.round((Object.values(s).reduce((a, b) => a + b, 0) / (CATS.length * 5)) * 100);
      S.cards.push({ g: $('#sg').value, s, pct, d: new Date().toLocaleDateString() }); save(); addXP(10); toast('Scorecard saved · +10 XP'); draw();
    });
  };
  draw();
}

// ---------------------------------------------------------------- GAMES: Lightning Round
function games(main) {
  main.innerHTML = head('Games', 'Lightning Round', '60 seconds. Real questions from every course. Combos multiply your XP.') + `
  <section><div class="wrap grid g2" style="align-items:start">
    <div class="card spot" id="lr" style="min-height:420px"></div>
    <div class="stack">
      <div class="card"><p class="kick">Team game · Lock-In</p><h3>Play the whole floor on the TV</h3><p class="mute">Everyone joins on their phone, the TV shows the live leaderboard, and the report shows the questions people missed most. Runs on the live game server.</p><div class="row" style="margin-top:12px"><span class="pill gold" style="font-size:20px;letter-spacing:.2em;padding:10px 16px" id="code">— — — —</span><button class="btn sm" id="mk">New room code</button></div></div>
      <div class="card"><p class="kick">Your records</p><div class="row" style="gap:24px"><div><b style="font-size:30px;font-stretch:125%">${S.lrBest || 0}</b><div class="note">Best Lightning score</div></div><div><b style="font-size:30px;font-stretch:125%">×${S.bestCombo}</b><div class="note">Best combo</div></div></div></div>
    </div>
  </div></section>`;
  $('#mk').addEventListener('click', () => { $('#code').textContent = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 24) | 0]).join(' '); });
  const box = $('#lr');
  const idle = () => { box.innerHTML = `<div style="display:grid;place-items:center;text-align:center;min-height:380px"><div><span class="bigicon">${icon('bolt')}</span><h2 class="d goldt" style="font-size:48px;margin:10px 0">Ready?</h2><p class="mute">Answer fast. Wrong answers cost 3 seconds.</p><button class="btn gold" id="go" style="margin-top:14px">Start · 60s</button></div></div>`; $('#go').addEventListener('click', play); };
  function play() {
    const qs = randomQuestions(60); let k = 0, t = 60, pts = 0, combo = 0, timer;
    const end = () => { clearInterval(timer); S.lrBest = Math.max(S.lrBest || 0, pts); save(); addXP(Math.round(pts / 10)); FX.sound.pass(); if (pts > 0) FX.fireworks(3); box.innerHTML = `<div style="text-align:center;padding:30px 0"><p class="kick">Time</p><h2 class="d goldt" style="font-size:64px">${pts}</h2><p class="mute">points · +${Math.round(pts / 10)} XP</p><button class="btn gold" id="again">Run it back</button></div>`; $('#again').addEventListener('click', play); };
    const q = () => {
      const x = qs[k++]; if (!x) return end();
      box.innerHTML = `<div class="row between"><span class="pill gold" id="tt">${t}s</span><span class="combo ${combo >= 3 ? 'hot' : ''}">${icon('flame')}×${combo}</span><b>${pts} pts</b></div>
        <p class="note" style="margin:14px 0 0">${esc(x.from)}</p><h3 style="font-size:20px;margin:6px 0 16px;line-height:1.3">${esc(x.q)}</h3>
        <div class="opts">${x.o.map((o, j) => `<button class="opt" data-j="${j}"><span class="k">${'ABCD'[j]}</span><span class="t">${esc(o)}</span><span></span></button>`).join('')}</div>`;
      $('.opts', box).addEventListener('click', (e) => {
        const b = e.target.closest('.opt'); if (!b) return; $('.opts', box).classList.add('locked');
        if (+b.dataset.j === x.a) { combo++; pts += 100 * Math.min(combo, 5); b.classList.add('correct'); const r = b.getBoundingClientRect(); FX.burst(r.left + 30, r.top + r.height / 2, { count: 26, power: Math.min(1 + combo * 0.2, 2) }); FX.sound.correct(combo); FX.haptic(12); if (combo >= 3) FX.slam(`×${Math.min(combo, 5)}`, 'hot'); }
        else { if (combo >= 2) FX.shatter($('.combo', box)); combo = 0; t = Math.max(0, t - 3); b.classList.add('wrong'); $$('.opt', box)[x.a].classList.add('reveal'); FX.sound.wrong(); FX.edge('bad'); FX.haptic([30, 40, 30]); }
        setTimeout(q, +b.dataset.j === x.a ? 550 : 1100);
      });
    };
    timer = setInterval(() => { t--; const el = $('#tt'); if (el) el.textContent = t + 's'; if (t <= 5 && t > 0) FX.sound.tick(); if (t <= 0) end(); }, 1000);
    q();
  }
  idle();
}

// ---------------------------------------------------------------- WORD TRACKS
function wordTracks(main) {
  const cats = [...new Set(TRACKS.map((t) => t.cat))]; let cat = 'All', q = '', saved = false;
  main.innerHTML = head('Word tracks', 'Say it like a champion', 'Every line comes straight from a lesson. Search, copy, save the ones you use.') + `
  <section><div class="wrap"><div class="filters"><div class="row"><div style="flex:1 1 260px"><input type="search" id="wq" placeholder="Search word tracks" aria-label="Search word tracks"></div><button class="chip" id="sv" aria-pressed="false">${icon('star')} Saved</button></div>
    <div class="row" id="wc" style="margin-top:10px;gap:6px">${['All', ...cats].map((c) => `<button class="chip" data-c="${c}" aria-pressed="${c === 'All'}">${c}</button>`).join('')}</div></div>
    <div class="grid g2" id="wl" style="margin-top:12px"></div></div></section>`;
  const draw = () => {
    const list = TRACKS.map((t, i) => ({ ...t, i })).filter((t) => (cat === 'All' || t.cat === cat) && (!q || (t.t + t.from).toLowerCase().includes(q)) && (!saved || S.saved.includes(t.i)));
    $('#wl').innerHTML = list.map((t) => `<div class="card spot"><div class="row between"><span class="pill gold">${t.cat}</span><span class="row" style="gap:4px"><button class="btn ghost sm" data-copy="${t.i}" aria-label="Copy">${icon('copy')}</button><button class="btn ghost sm" data-save="${t.i}" aria-label="Save" style="${S.saved.includes(t.i) ? 'color:var(--gold)' : ''}">${icon('star')}</button></span></div><p style="font-size:18px;font-weight:700;line-height:1.4;margin:12px 0 8px">“${esc(t.t)}”</p><p class="note" style="margin:0">From “${esc(t.from)}”</p></div>`).join('') || '<div class="empty">No tracks match.</div>';
  };
  $('#wq').addEventListener('input', (e) => { q = e.target.value.toLowerCase(); draw(); });
  $('#sv').addEventListener('click', (e) => { saved = !saved; e.currentTarget.setAttribute('aria-pressed', saved); draw(); });
  $('#wc').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; $$('[data-c]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#wl').addEventListener('click', (e) => {
    const c = e.target.closest('[data-copy]'); if (c) return copy(TRACKS[+c.dataset.copy].t);
    const s = e.target.closest('[data-save]'); if (s) { const i = +s.dataset.save; S.saved = S.saved.includes(i) ? S.saved.filter((x) => x !== i) : [...S.saved, i]; save(); draw(); }
  });
  draw();
}

// ---------------------------------------------------------------- DOCUMENTS
function documents(main) {
  main.innerHTML = head('Documents', 'Forms & resources', 'Printable forms, scripts and the certification.') + `<section><div class="wrap grid g3">${DOCS.map((d) => `<div class="card spot tilt" data-tilt><div class="row between"><span class="pill gold">${d.k}</span>${icon('doc')}</div><h3 style="margin-top:14px">${esc(d.t)}</h3><p class="mute">${esc(d.d)}</p></div>`).join('')}</div></section>`;
}

// ---------------------------------------------------------------- CALENDAR
function calendar(main) {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y, m, 1), start = new Date(y, m, 1 - first.getDay());
  const evs = (d) => { const w = d.getDay(), out = []; if (w === 2) out.push(['Role-play Tuesday', '']); if (w === 4) out.push(['Lesson drop', 'g']); if (d.getDate() === 15) out.push(['Drive Wise cert', 'g']); if (w === 6 && d.getDate() <= 7) out.push(['Lock-In team game', '']); return out; };
  const ics = () => { const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//National Level//Training Calendar//EN']; for (let k = 1; k <= 28; k++) { const d = new Date(y, m, k); evs(d).forEach(([t]) => lines.push('BEGIN:VEVENT', `DTSTART;VALUE=DATE:${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(k).padStart(2, '0')}`, `SUMMARY:${t}`, 'END:VEVENT')); } lines.push('END:VCALENDAR'); return lines.join('\r\n'); };
  main.innerHTML = head('Calendar', now.toLocaleString('en-US', { month: 'long', year: 'numeric' }), 'Team training rhythm. Sample schedule.', `<button class="btn" id="ics">${icon('copy')} Copy .ics</button>`) + `
  <section><div class="wrap"><div class="cal">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="dh">${d}</div>`).join('')}${Array.from({ length: 42 }, (_, k) => { const d = new Date(start); d.setDate(start.getDate() + k); const t = d.toDateString() === now.toDateString(); return `<div class="day ${d.getMonth() !== m ? 'o' : ''} ${t ? 't' : ''}"><b>${d.getDate()}</b>${evs(d).map(([e, c]) => `<span class="ev ${c}">${e}</span>`).join('')}</div>`; }).join('')}</div></div></section>`;
  $('#ics').addEventListener('click', () => copy(ics()));
}

// ---------------------------------------------------------------- TEAM (manager)
function team(main) {
  const week = TEAM.reduce((n, r) => n + r.checks, 0);
  const missed = allLessons().slice(0).sort(() => 0.5 - Math.random()).slice(0, 4);
  main.innerHTML = head('Manager view', 'Team pulse', 'The north-star metric is knowledge checks passed each week.') + `
  <section><div class="wrap grid g4">${[[week, 'Knowledge checks passed this week', '+18%'], [TEAM.length, 'Reps training', ''], [Math.round(TEAM.reduce((n, r) => n + r.avg, 0) / TEAM.length) + '%', 'Average score', '+3 pts'], [TEAM.filter((r) => r.done >= 14).length, 'On pace for certification', '']].map(([v, l, d]) => `<div class="card"><b style="font-size:40px;font-stretch:125%;line-height:1">${v}</b><p class="mute" style="margin:6px 0 0">${l}</p>${d ? `<span class="pill good" style="margin-top:8px">${d}</span>` : ''}</div>`).join('')}</div>
  <div class="wrap grid g2" style="margin-top:18px;align-items:start">
    <div class="card"><p class="kick">Lessons passed</p><div class="bars">${TEAM.map((r) => `<div class="b"><span>${esc(r.name)}</span><i style="--w:${(r.done / 34) * 100}%"></i><b>${r.done}</b></div>`).join('')}</div></div>
    <div class="card"><p class="kick">Most-missed this week</p><div class="stack">${missed.map((l, k) => `<div class="feat"><span>${esc(l.qz[0].q)}</span><span class="pill" style="color:var(--bad)">${42 - k * 7}%</span></div>`).join('')}</div></div>
  </div><div class="wrap"><p class="note" style="margin-top:12px">Sample team data for the demo.</p></div></section>`;
}

// ---------------------------------------------------------------- COMPARE
const COMP = ['National Level 2.0', 'Duolingo', 'MasterClass', 'Brilliant', 'Cardone U', 'JVTN'];
const ROWS = [
  ['Video highlights on the homepage', 'y', 'n', 'y', 'n', 'p', 'n'],
  ['Real-time 3D you can steer', 'y', 'n', 'n', 'p', 'n', 'n'],
  ['Find-your-course matcher', 'y', 'p', 'n', 'p', 'n', 'p'],
  ['⌘K search across every lesson', 'y', 'n', 'p', 'n', 'p', 'n'],
  ['Knowledge check after every lesson', 'y', 'y', 'n', 'y', 'p', 'p'],
  ['Combo, XP and streak feedback', 'y', 'y', 'n', 'p', 'n', 'n'],
  ['Explains every wrong answer', 'y', 'p', 'n', 'y', 'n', 'p'],
  ['AI role-play with live scoring', 'y', 'p', 'n', 'n', 'n', 'n'],
  ['Built for the dealership floor', 'y', 'n', 'n', 'n', 'p', 'y'],
  ['Trainer won on the national stage', 'y', 'n', 'p', 'n', 'n', 'n'],
];
function compare(main) {
  const mark = { y: '<i class="mk y" aria-label="Has it"></i>', p: '<i class="mk p" aria-label="Partly"></i>', n: '<i class="mk n" aria-label="Not found"></i>' };
  main.innerHTML = head('Why us', 'How we stack up', 'Measured against the learning products 18–30-year-olds actually use, and the dealership-training incumbents.') + `
  <section><div class="wrap">
    <div class="card scroll"><div class="vs" style="--cols:${COMP.length};min-width:640px">
      <div class="r h"><div></div>${COMP.map((c, k) => `<div class="${k ? '' : 'us'}">${c}</div>`).join('')}</div>
      ${ROWS.map(([f, ...v]) => `<div class="r"><div>${f}</div>${v.map((x, k) => `<div class="${k ? '' : 'us'}">${mark[x]}</div>`).join('')}</div>`).join('')}
    </div><p class="note" style="margin-top:12px"><i class="mk y"></i> has it · <i class="mk p"></i> partly · <i class="mk n"></i> not found. Based on each product's public pages and coverage as of Dec 2026; see the write-up for sources.</p></div>
    <div class="grid g3" style="margin-top:22px">${[
      ['Duolingo sets the bar for feedback', 'Its correct/wrong character reactions and streaks drive daily habit at huge scale. We match the mechanics and point them at sales skills, with an explanation on every miss.'],
      ['MasterClass sets the bar for cinema', 'Premium video, 10–15 minute lessons, passive watching. We keep the cinema but cut to 2–3 minute lessons and make you prove it before moving on.'],
      ['The incumbents sell volume', 'Cardone U and JVTN offer large libraries of general or older-format content. We go narrow and deep: one floor, one process, real questions, and a 3D Drive Wise lab.'],
    ].map(([t, d]) => `<div class="card spot"><h3>${t}</h3><p class="mute">${d}</p></div>`).join('')}</div>
  </div></section>`;
}

// ---------------------------------------------------------------- 3D WALKAROUND (2027 Telluride)
function telluride(main, ctx) {
  main.innerHTML = `
  <section class="tstudio">
    <div class="tstage" id="tstage" aria-label="Interactive 3D 2027 Kia Telluride. Drag to walk around it.">
      <div class="tload" id="tload"><div><p class="kick">Building the Telluride</p><div class="meter"><i id="tbar" style="--w:4%"></i></div><p class="note" id="tpct">Loading the model and photos…</p></div></div>
      <div class="thead"><p class="kick">Walkarounds · 3D studio</p><h1 class="d chrome">2027 Telluride</h1><p class="note">Built from this unit's own photos. Drag to walk around, scroll or pinch to step closer.</p></div>
      <div class="tctl" role="toolbar" aria-label="Vehicle controls">
        <button class="btn sm" id="thood" aria-pressed="false">${icon('unlock')} <span>Open hood</span></button>
        <button class="btn sm" id="tgate" aria-pressed="false">${icon('unlock')} <span>Open liftgate</span></button>
        <button class="btn sm gold" id="tauto" aria-pressed="false">${icon('play')} <span>Auto walk</span></button>
      </div>
      <div class="trail" id="trail" role="tablist" aria-label="Walkaround stops"></div>
    </div>
    <aside class="tcard" id="tcard" aria-live="polite"></aside>
  </section>`;
  const stage = $('#tstage');
  let api = null, STOPS = [], disposed = false;
  ctx.cleanup.push(() => { disposed = true; api?.dispose(); });
  const card = (s, i) => {
    $('#tcard').innerHTML = `
      <div class="row between"><span class="pill gold">Stop ${s.n} of ${STOPS.length}</span><span class="row" style="gap:6px"><button class="btn ghost sm" data-t="prev" aria-label="Previous stop">${icon('back')}</button><button class="btn ghost sm" data-t="next" aria-label="Next stop">${icon('arrow')}</button></span></div>
      <p class="kick" style="margin-top:14px">${esc(s.kicker)}</p><h2 class="d goldt" style="font-size:clamp(26px,3vw,38px)">${esc(s.title)}</h2>
      <blockquote class="tsay">“${esc(s.say)}”</blockquote>
      <ul class="tpts">${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      <div class="tphotos">${s.photos.map(([f, c]) => `<figure><img src="media/telluride/${f}" alt="${esc(c)}" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>
      ${s.id === 'seat' ? `<a class="btn sm" href="#drive-wise" style="margin-top:12px">${icon('radar')} Drive Wise on the demo drive</a>` : ''}`;
    $$('#trail button').forEach((b, k) => b.setAttribute('aria-selected', k === i));
  };
  const paintState = (st) => {
    const set = (id, on, a, b) => { const el = $(id); if (!el) return; el.setAttribute('aria-pressed', on); $('span', el).textContent = on ? a : b; };
    set('#thood', st.hood, 'Close hood', 'Open hood'); set('#tgate', st.gate, 'Close liftgate', 'Open liftgate'); set('#tauto', st.auto, 'Stop auto walk', 'Auto walk');
  };
  import('./telluride.js').then(async (m) => {
    STOPS = m.STOPS;
    $('#trail').innerHTML = STOPS.map((s, i) => `<button role="tab" data-i="${i}" aria-selected="${i === 0}"><b>${s.n}</b><span>${esc(s.title)}</span></button>`).join('');
    try {
      api = await m.mountTelluride(stage, {
        onStop: (s, i) => { card(s, i); FX.sound.tick(); },
        onState: paintState,
        onProgress: (p) => { const b = $('#tbar'); if (b) { b.style.setProperty('--w', Math.round(p * 100) + '%'); $('#tpct').textContent = Math.round(p * 100) + '%'; } },
      });
      if (disposed) { api.dispose(); return; }
      $('#tload')?.classList.add('done');
    } catch (err) {
      console.error(err);
      $('#tload').innerHTML = '<div><p class="kick">3D needs WebGL</p><p class="note">This browser could not start the 3D studio. The stops and photos still work.</p></div>';
      card(STOPS[0], 0);
    }
  });
  main.addEventListener('click', (e) => {
    const b = e.target.closest('#trail button'); if (b && api) { api.goTo(+b.dataset.i); return; }
    const t = e.target.closest('[data-t]')?.dataset.t; if (t && api) { api[t](); return; }
    if (!api) return;
    if (e.target.closest('#thood')) { api.toggleHood(); FX.sound.pop(); }
    else if (e.target.closest('#tgate')) { api.toggleGate(); FX.sound.pop(); }
    else if (e.target.closest('#tauto')) api.auto();
  });
  const onKey = (e) => {
    if (!api || e.target.closest?.('input,textarea')) return;
    if (e.key === 'ArrowRight') api.next(); else if (e.key === 'ArrowLeft') api.prev();
    else if (e.key.toLowerCase() === 'h') api.toggleHood(); else if (e.key.toLowerCase() === 'l') api.toggleGate();
  };
  addEventListener('keydown', onKey); ctx.cleanup.push(() => removeEventListener('keydown', onKey));
}

export const PAGES = { telluride, coach, 'deal-match': dealMatch, 'drive-wise': driveWise, product, deals, games, 'word-tracks': wordTracks, documents, calendar, team, compare };
