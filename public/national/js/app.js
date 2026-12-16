// National Level 2.0 — router, homepage, course finder, library, course and lesson pages.
import { COURSES, SITUATIONS, GLYPHS, allLessons, fmt, mins, lessonId, TRACKS } from './data.js';
import { $, $$, esc, icon, S, save, paintHUD, touchStreak, level, lessonState, courseProgress, continueTarget, ring, animateRings, lessonQuiz, startQuiz, randomQuestions, addXP, PASS } from './core.js';
import * as FX from './fx.js';
import { PAGES } from './pages.js';

const main = $('#main');
const REELS = [
  { id: 'champion', label: '2026 national champion', kicker: 'Back-to-back podium', to: '#course-walkarounds' },
  { id: 'psychology', label: 'No is the new yes', kicker: 'The Psychology of the Sale', to: '#course-psychology' },
  { id: 'drivewise', label: 'Drive Wise decoded', kicker: '23 features, 3 tiers', to: '#course-drive-wise' },
  { id: 'ffb', label: 'Feature. Function. Benefit.', kicker: 'Make it land', to: '#course-ffb' },
  { id: 'walkaround', label: 'The tailored walkaround', kicker: 'Walkarounds', to: '#course-walkarounds' },
];
const NAV = [['library', 'Library'], ['coach', 'AI Coach'], ['deal-match', 'Deal Match'], ['drive-wise', 'Drive Wise'], ['product', 'Product'], ['deals', 'Deals'], ['games', 'Games'], ['word-tracks', 'Word Tracks'], ['telluride', '3D Walkaround'], ['documents', 'Documents'], ['calendar', 'Calendar'], ['team', 'Team'], ['compare', 'Why us']];
const TABS = [['library', 'Learn', 'grid'], ['coach', 'Coach', 'chat'], ['find', 'Find', 'search'], ['games', 'Games', 'game'], ['more', 'More', 'more']];
const totalLessons = COURSES.reduce((n, c) => n + c.lessons.length, 0);
const totalQs = COURSES.reduce((n, c) => n + c.lessons.reduce((m, l) => m + l.qz.length, 0), 0);
let cleanup = [];

// ---------------------------------------------------------------- shell
function shell(route) {
  const top = route.split('-')[0] === 'lesson' || route.startsWith('course') ? 'library' : route;
  const link = ([h, l]) => `<a href="#${h}" ${top === h ? 'aria-current="page"' : ''}>${l}</a>`;
  const prim = ['library', 'coach', 'deal-match', 'drive-wise', 'games', 'compare'];
  const rest = NAV.filter(([h]) => !prim.includes(h));
  $('#nav').innerHTML = NAV.filter(([h]) => prim.includes(h)).map(link).join('') +
    `<div class="navmore"><button type="button" aria-haspopup="true" ${rest.some(([h]) => h === top) ? 'aria-current="page"' : ''}>More ${icon('chev')}</button><div class="navmenu">${rest.map(link).join('')}</div></div>`;
  $('#tabbar').innerHTML = TABS.map(([h, l, ic]) => `<a href="${h === 'find' || h === 'more' ? '#' + route : '#' + h}" data-tab="${h}" ${top === h ? 'aria-current="page"' : ''}>${icon(ic)}${l}</a>`).join('');
  document.body.classList.toggle('app', route !== 'home');
  $('#hdr').classList.toggle('solid', route !== 'home' || scrollY > 40);
}
addEventListener('scroll', () => $('#hdr').classList.toggle('solid', !document.body.classList.contains('app') ? scrollY > 40 : true), { passive: true });

const art = (c) => c.reel
  ? `<img src="media/reel-${c.reel}.jpg" alt="" loading="lazy"><video muted loop playsinline preload="none" data-src="media/reel-${c.reel}.mp4"></video>`
  : `<div class="art" style="--art:${c.art}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[c.glyph]}</svg></div>`;

function courseCard(c, extra = '') {
  const p = courseProgress(c);
  return `<a class="cc tilt" href="#course-${c.slug}" data-tilt ${extra}>
    <div class="cv">${art(c)}
      <div class="top"><span class="pill gold">${esc(c.level)}</span><span class="pill">${c.lessons.length} lessons</span></div>
      <div class="ttl"><b>${esc(c.name)}</b></div>
    </div>
    <div class="body"><p>${esc(c.tagline)}</p><div class="prog"><i style="--w:${p.pct}%"></i></div>
      <div class="row between" style="margin-top:8px;font-size:12px;color:var(--mute);font-weight:700"><span>${p.done}/${p.n} passed</span><span>${mins(c.lessons.reduce((s, l) => s + l.s, 0))} min</span></div></div>
  </a>`;
}

// ---------------------------------------------------------------- HOME
function home() {
  main.innerHTML = `
  <section class="hero" id="hero">
    <video id="rv0" muted playsinline autoplay preload="auto" poster="media/reel-champion.jpg" src="media/reel-champion.mp4" aria-hidden="true"></video>
    <video id="rv1" class="out" muted playsinline preload="none" aria-hidden="true"></video>
    <canvas id="dust" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none"></canvas>
    <div class="wrap">
      <p class="kick">Kia National Skills That Inspire · 1st place 2026 · 2nd place 2025</p>
      <h1 class="d" id="h1"><span class="line"><span class="chrome">Train like</span></span><span class="line"><span class="chrome">a national</span></span><span class="line"><span class="goldt">champion</span></span></h1>
      <p class="lead">The walkaround, delivery and objection-handling playbook from the #1 product specialist in the USA — built for our sales floor.</p>
      <div class="row cta"><a class="btn gold" href="#finder">${icon('search')} Find my course</a><a class="btn" href="#library">${icon('play')} Enter the academy</a></div>
      <div class="stats">${[[COURSES.length, 'courses'], [totalLessons, 'lessons'], [totalQs, 'knowledge-check questions'], [23, 'Drive Wise features']].map(([n, l]) => `<div><b data-count="${n}">0</b><span>${l}</span></div>`).join('')}</div>
      <div class="reelbar" style="--n:${REELS.length}" role="tablist" aria-label="Video highlights">${REELS.map((r, k) => `<button role="tab" data-reel="${k}" aria-current="${k === 0}"><i></i><small>${esc(r.label)}</small></button>`).join('')}</div>
    </div>
  </section>

  <div class="marquee" aria-label="Credentials"><div class="track">${[0, 1].map(() => [
    ['trophy', '<b>1st Place 2026</b> · Kia National Skills That Inspire'], ['trophy', '<b>2nd Place 2025</b> · Kia National Skills That Inspire'],
    ['car', '<b>City Kia</b> of Greater Orlando'], ['car', '<b>Werner Kia</b> Tallahassee'], ['car', '<b>Werner Hyundai</b>'],
    ['quiz', `<b>${totalQs}</b> real knowledge-check questions`], ['radar', '<b>Drive Wise</b> certification']].map(([i, t]) => `<span class="it">${icon(i)}${t}</span>`).join('')).join('')}</div></div>

  <section class="band" id="finder">
    <div class="wrap mm">
      <div class="rv">
        <p class="kick">Course finder</p>
        <h2 class="d chrome">Tell us what's happening on your floor</h2>
        <p class="lead">Pick what's costing you deals. We rank every course and lesson against it and hand you the one to start with.</p>
        <div class="q"><p>What's going on?</p><div class="chips" id="sits">${SITUATIONS.map((s) => `<button class="chip" aria-pressed="false" data-sit="${s.id}">${esc(s.label)}</button>`).join('')}</div></div>
        <div class="q"><p>How much time do you have?</p><div class="seg" id="time">${[['3', '3 min'], ['10', '10 min'], ['60', 'Go deep']].map(([v, l], k) => `<button aria-pressed="${k === 1}" data-time="${v}">${l}</button>`).join('')}</div></div>
      </div>
      <div class="card rv d2" style="min-height:360px"><div class="results" id="mmres"></div></div>
    </div>
  </section>

  <section class="band" style="padding-top:0">
    <div class="wrap">
      <div class="row between rv"><div><p class="kick">The program</p><h2 class="d chrome">${COURSES.length} courses. Zero filler.</h2></div><a class="btn ghost sm" href="#library">Open the library ${icon('arrow')}</a></div>
      <div class="rail" style="margin-top:22px">${COURSES.map((c) => courseCard(c)).join('')}</div>
      <p class="note">Hover a course to preview its highlight reel.</p>
    </div>
  </section>

  <section class="band" id="stage3d" style="padding-top:0">
    <div class="wrap">
      <div class="rv"><p class="kick">Drive Wise, in 3D</p><h2 class="d chrome">See what the car sees</h2>
      <p class="lead">Move your mouse to steer, drag to spin. Pick a sense to isolate it — the same five senses the Drive Wise course teaches.</p></div>
      <div class="card" style="padding:0;margin-top:24px">
        <div id="car" style="position:relative;height:clamp(380px,56vw,620px)"></div>
        <div class="row" id="senses" style="padding:16px;gap:8px;border-top:1px solid var(--line)"></div>
        <p id="senseinfo" class="mute" style="padding:0 18px 18px;margin:0;min-height:3em"></p>
      </div>
    </div>
  </section>

  <section class="band" style="padding-top:0">
    <div class="wrap">
      <div class="rv"><p class="kick">Highlights</p><h2 class="d chrome">Seven seconds. One idea.</h2><p class="lead">Short vertical drills you can watch between ups. Tap one to go full screen; tap the sides to skip.</p></div>
      <div class="shorts" style="margin-top:22px">${REELS.map((r, k) => `<button class="short" data-short="${k}" aria-label="Play highlight: ${esc(r.label)}"><video muted loop playsinline preload="none" poster="media/reel-${r.id}.jpg" data-src="media/reel-${r.id}.mp4" style="object-position:${['72%', '64%', '67%', '68%', '68%'][k]} 50%"></video><span class="play">${icon('play')}</span><span class="meta"><b>${esc(r.label)}</b><span>${esc(r.kicker)}</span></span></button>`).join('')}</div>
    </div>
  </section>

  <section class="band" style="padding-top:0">
    <div class="wrap g2 grid" style="align-items:center">
      <div class="rv"><p class="kick">Knowledge checks, rebuilt</p><h2 class="d chrome">Every answer hits different</h2>
        <p class="lead">Right answers lock in with a shockwave, confetti and XP that flies into your score. Combos stack and catch fire. Miss one and the streak shatters — then we show you the move and why.</p>
        <div class="row" style="margin-top:24px"><button class="btn gold" data-act="demo">${icon('bolt')} Try a real question</button><span class="note">Sound on for the full effect.</span></div></div>
      <div class="card spot rv d2"><div class="chat" id="teaser"></div></div>
    </div>
  </section>

  <section class="band" style="padding-top:0">
    <div class="wrap trainer">
      <div class="portrait rv" id="portrait"><img src="media/edison.jpg" alt="Edison Cordero, City Kia of Greater Orlando"><div class="tag"><span class="pill gold">Your trainer</span></div></div>
      <div class="rv d2"><p class="kick">Learn from the floor, not a classroom</p><h2 class="d chrome">Edison Cordero</h2>
        <p class="lead">Product specialist at City Kia of Greater Orlando. Every lesson is filmed on a real sales floor and built from deliveries that won on the national stage.</p>
        <div class="medals">
          <div class="medal"><span class="disc">1st</span><div><b>Kia National Skills That Inspire — 2026</b><div class="note">The winning delivery is lesson 5 of Walkarounds.</div></div></div>
          <div class="medal"><span class="disc silver">2nd</span><div><b>Kia National Skills That Inspire — 2025</b><div class="note">Back-to-back national podium finishes.</div></div></div>
        </div></div>
    </div>
  </section>

  <section class="band" style="padding-top:0">
    <div class="wrap"><div class="rv"><p class="kick">How it works</p><h2 class="d chrome">Watch. Prove it. Unlock.</h2></div>
      <div class="steps" style="margin-top:24px">${[['play', 'Watch the lesson', 'Short, focused lessons filmed on a real sales floor.'], ['quiz', 'Prove it', `Score ${PASS}% or better on the knowledge check.`], ['unlock', 'Unlock the next', 'Lessons open in order, so every rep builds on the last.'], ['chat', 'Sharpen it live', 'Practice the conversation with the AI coach before you take an up.']].map(([i, t, d], k) => `<div class="step rv d${k}"><div class="ic">${icon(i)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></div>
  </section>

  <section class="band final">
    <div class="wrap rv"><h2 class="d" style="font-size:clamp(40px,7vw,92px)"><span class="chrome">Train like a</span><br><span class="goldt">national champion</span></h2>
      <p class="lead" style="margin-inline:auto">Every lesson you pass is saved and your progress is visible to management.</p>
      <div class="row" style="justify-content:center;margin-top:30px"><a class="btn gold" href="#library">${icon('play')} Start training</a><a class="btn" href="#compare">Why this beats the rest</a></div></div>
  </section>`;

  heroReels();
  $$('[data-count]').forEach((el) => setTimeout(() => FX.countUp(el, +el.dataset.count, 1400), 500));
  matchmaker($('#sits'), $('#time'), $('#mmres'));
  teaser();
  import('./stage3d.js').then((m) => {
    if (!$('#dust')) return;
    try { cleanup.push(m.heroField($('#dust'))); } catch (e) { console.warn(e); }
    mountCar(m, $('#car'), $('#senses'), $('#senseinfo'));
  }).catch((e) => console.warn('3D unavailable', e));
  const por = $('#portrait img');
  const onScroll = () => { const r = $('#portrait')?.getBoundingClientRect(); if (r) por.style.setProperty('--py', `${(r.top / innerHeight - 0.5) * -30}px`); };
  addEventListener('scroll', onScroll, { passive: true }); cleanup.push(() => removeEventListener('scroll', onScroll));
}

export function mountCar(m, host, sensesEl, info) {
  import('./data.js').then(({ SENSES }) => {
    try {
      const api = m.carStage(host, (id) => {
        $$('[data-sense]', sensesEl).forEach((b) => b.setAttribute('aria-pressed', b.dataset.sense === id));
        const s = SENSES.find((x) => x.id === id);
        info.innerHTML = s ? `<b style="color:${s.color}">${esc(s.name)}</b> — ${esc(s.what)}. ${esc(s.does)}` : 'All five senses live. Pick one to isolate it.';
      });
      sensesEl.innerHTML = SENSES.map((s) => `<button class="chip" aria-pressed="false" data-sense="${s.id}"><span style="width:10px;height:10px;border-radius:50%;background:${s.color};box-shadow:0 0 10px ${s.color}"></span>${esc(s.name)}</button>`).join('');
      info.textContent = 'All five senses live. Pick one to isolate it.';
      sensesEl.addEventListener('click', (e) => { const b = e.target.closest('[data-sense]'); if (b) api.focus(b.dataset.sense); });
      cleanup.push(api.dispose);
    } catch (e) { host.innerHTML = '<p class="empty">3D needs WebGL, which this browser has turned off.</p>'; }
  });
}

function heroReels() {
  const vids = [$('#rv0'), $('#rv1')]; let cur = 0, idx = 0, paused = false;
  const btns = $$('[data-reel]');
  const play = (k) => {
    idx = (k + REELS.length) % REELS.length;
    const next = vids[1 - cur];
    next.src = `media/reel-${REELS[idx].id}.mp4`; next.poster = `media/reel-${REELS[idx].id}.jpg`;
    next.currentTime = 0;
    next.play().catch(() => {});
    next.classList.remove('out'); vids[cur].classList.add('out');
    setTimeout(() => vids[1 - cur === 0 ? 1 : 0]?.pause(), 900);
    cur = 1 - cur;
    btns.forEach((b, j) => { b.setAttribute('aria-current', j === idx); b.style.setProperty('--p', j < idx ? 1 : 0); });
  };
  vids.forEach((v, j) => {
    v.addEventListener('timeupdate', () => { if (j === cur && v.duration) btns[idx]?.style.setProperty('--p', v.currentTime / v.duration); });
    v.addEventListener('ended', () => { if (j === cur && !paused) play(idx + 1); });
  });
  vids[0].play().catch(() => {});
  $('.reelbar').addEventListener('click', (e) => { const b = e.target.closest('[data-reel]'); if (b) play(+b.dataset.reel); });
  // hero headline tilts in 3D with the mouse
  const h1 = $('#h1'); let raf = 0, mx = 0, my = 0, cx = 0, cy = 0;
  const onMove = (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
  const tick = () => { cx += (mx - cx) * 0.08; cy += (my - cy) * 0.08; if (h1) h1.style.transform = `perspective(900px) rotateY(${cx * 10}deg) rotateX(${-cy * 7}deg) translateZ(0)`; raf = requestAnimationFrame(tick); };
  if (!FX.REDUCED) { addEventListener('pointermove', onMove, { passive: true }); tick(); }
  cleanup.push(() => { cancelAnimationFrame(raf); removeEventListener('pointermove', onMove); vids.forEach((v) => v.pause()); });
}

export function matchmaker(sitsEl, timeEl, out) {
  const picked = new Set(['price']); let time = 10;
  $(`[data-sit=price]`, sitsEl)?.setAttribute('aria-pressed', 'true');
  const render = () => {
    const want = SITUATIONS.filter((s) => picked.has(s.id)).flatMap((s) => s.tags);
    if (!want.length) { out.innerHTML = '<p class="mute">Pick at least one thing that\'s happening on your floor.</p>'; return; }
    const scored = COURSES.map((c) => {
      const hits = want.filter((t) => c.tags.includes(t)).length;
      const pct = Math.min(99, Math.round((hits / Math.max(3, want.length)) * 100) + 38);
      const p = courseProgress(c);
      // best starting lesson: the next unlocked one, or the shortest if time is tight
      let li = p.next >= 0 ? p.next : 0;
      if (time <= 3) { const ok = c.lessons.map((l, i) => [l.s, i]).filter(([, i]) => lessonState(c, i).unlocked).sort((a, b) => a[0] - b[0]); if (ok.length) li = ok[0][1]; }
      return { c, hits, pct, li };
    }).filter((x) => x.hits > 0).sort((a, b) => b.pct - a.pct).slice(0, 3);
    out.innerHTML = `<p class="kick" style="margin-bottom:4px">Your best matches</p>` + (scored.length ? scored.map(({ c, pct, li }, k) => {
      const l = c.lessons[li], r = 25, C = 2 * Math.PI * r;
      return `<a class="result" style="animation-delay:${k * 0.08}s" href="#lesson-${c.slug}-${li + 1}">
        <span class="th">${c.reel ? `<img src="media/reel-${c.reel}.jpg" alt="">` : `<div class="art" style="--art:${c.art};position:relative;height:100%"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">${GLYPHS[c.glyph]}</svg></div>`}</span>
        <span><h4>${esc(c.name)}</h4><p>Start: ${esc(l.t)} · ${fmt(l.s)}</p></span>
        <span class="match"><svg viewBox="0 0 58 58"><circle cx="29" cy="29" r="${r}" stroke="rgba(255,255,255,.1)"/><circle class="arc" cx="29" cy="29" r="${r}" stroke="${k ? '#7b5cff' : '#f3c46b'}" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C * (1 - pct / 100)}" style="transition:stroke-dashoffset 1s .2s"/></svg>${pct}%</span>
      </a>`;
    }).join('') : '<p class="mute">No course covers that yet.</p>');
    animateRings(out);
  };
  sitsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-sit]'); if (!b) return; const id = b.dataset.sit; picked.has(id) ? picked.delete(id) : picked.add(id); b.setAttribute('aria-pressed', picked.has(id)); FX.sound.tick(); render(); });
  timeEl.addEventListener('click', (e) => { const b = e.target.closest('[data-time]'); if (!b) return; time = +b.dataset.time; $$('[data-time]', timeEl).forEach((x) => x.setAttribute('aria-pressed', x === b)); render(); });
  render();
}

function teaser() {
  const box = $('#teaser'); if (!box) return;
  const lines = [['me', 'Guest just said: "That trade number is insulting. CarMax would give me way more."'], ['ai', '<b>The read:</b> he feels disrespected — it\'s about his truck, not the math.'], ['ai', '<b>The words:</b> "It sounds like that number feels disrespectful, especially for a truck you\'ve taken care of." Then stop talking.'], ['ai', '<b>The close:</b> "Would you be against me showing you the real KBB and CarMax offers side by side?"']];
  let k = 0; const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); next(); } }); io.observe(box);
  function next() {
    if (k >= lines.length || !box.isConnected) return;
    const [who, html] = lines[k++];
    if (who === 'ai') { const t = document.createElement('div'); t.className = 'typing'; t.innerHTML = '<i></i><i></i><i></i>'; box.append(t); setTimeout(() => { t.remove(); add(); }, 900); } else add();
    function add() { const m = document.createElement('div'); m.className = `msg ${who}`; m.innerHTML = html; box.append(m); setTimeout(next, 700); }
  }
}

// ---------------------------------------------------------------- LIBRARY (the finder)
function library() {
  const { c: cc, p: cp } = continueTarget();
  const L = level(); const nl = cp.next >= 0 ? cp.next : 0;
  main.innerHTML = `
  <section class="ph"><div class="wrap">
    <div class="welcome">
      <div class="card spot"><div class="level">
        <div class="ring">${ring(L.pct)}<div class="v"><div><b>${L.lv}</b><small>LEVEL</small></div></div></div>
        <div><p class="kick">Welcome back</p><h1 class="d chrome" style="font-size:clamp(28px,4vw,44px)">Your training</h1>
        <p class="mute" style="margin:6px 0 0">${L.toNext} XP to level ${L.lv + 1} · ${S.streak || 0}-day streak · best combo ×${S.bestCombo}</p></div></div></div>
      <a class="card spot cont" href="#lesson-${cc.slug}-${nl + 1}">
        <span class="th">${cc.reel ? `<img src="media/reel-${cc.reel}.jpg" alt="">` : `<div class="art" style="--art:${cc.art};position:relative;height:100%"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">${GLYPHS[cc.glyph]}</svg></div>`}<span class="pl">${icon('play')}</span></span>
        <span><p class="kick" style="margin:0">${cp.done ? 'Continue' : 'Start here'}</p><b style="font-size:17px">${esc(cc.lessons[nl].t)}</b><p class="note" style="margin:4px 0 0">${esc(cc.name)} · lesson ${nl + 1} of ${cc.lessons.length}</p><div class="prog"><i style="--w:${cp.pct}%"></i></div></span>
      </a>
    </div>
  </div></section>

  <section><div class="wrap">
    <div class="row between"><div><p class="kick">Course orbit</p><h2 class="d chrome" style="font-size:clamp(24px,3vw,36px)">Spin to browse</h2></div><span class="note">Move your mouse or drag · click the front course</span></div>
    <div id="orbit" style="position:relative;height:clamp(300px,34vw,400px);perspective:1400px;margin:10px 0 0;touch-action:pan-y"></div>
  </div></section>

  <section style="padding:20px 0 0"><div class="wrap">
    <div class="filters"><div class="row">
      <div style="flex:1 1 260px;position:relative">${icon('search', 'icon in-ico')}<input type="search" id="q" placeholder="Search ${totalLessons} lessons — try “trade”, “price”, “LFA”" style="padding-left:44px" aria-label="Search lessons"></div>
      <div class="seg" id="len">${[['all', 'Any length'], ['short', '< 2 min'], ['mid', '2–5'], ['long', '5+']].map(([v, l], k) => `<button aria-pressed="${!k}" data-len="${v}">${l}</button>`).join('')}</div>
      <div class="seg" id="stat">${[['all', 'All'], ['todo', 'To do'], ['done', 'Passed']].map(([v, l], k) => `<button aria-pressed="${!k}" data-stat="${v}">${l}</button>`).join('')}</div>
    </div>
    <div class="row" id="tags" style="margin-top:10px;gap:6px">${['walkaround', 'objections', 'price', 'trade', 'discovery', 'delivery', 'adas', 'psychology', 'closing', 'certification'].map((t) => `<button class="chip" aria-pressed="false" data-tag="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
    <div id="libout" style="margin-top:8px"></div>
    <details class="card" style="margin-top:28px"><summary style="cursor:pointer;font-weight:800">Not sure where to start? Open the course finder</summary>
      <div class="mm" style="margin-top:16px"><div><div class="chips row" id="sits2" style="gap:8px">${SITUATIONS.map((s) => `<button class="chip" aria-pressed="false" data-sit="${s.id}">${esc(s.label)}</button>`).join('')}</div><div class="seg" id="time2" style="margin-top:12px">${[['3', '3 min'], ['10', '10 min'], ['60', 'Go deep']].map(([v, l], k) => `<button aria-pressed="${k === 1}" data-time="${v}">${l}</button>`).join('')}</div></div><div class="results" id="mmres2"></div></div>
    </details>
  </div></section>
  <div style="height:60px"></div>`;
  animateRings(main);
  orbit($('#orbit'));
  matchmaker($('#sits2'), $('#time2'), $('#mmres2'));
  const f = { q: '', len: 'all', stat: 'all', tags: new Set() };
  const draw = () => {
    const lens = { all: () => true, short: (s) => s < 120, mid: (s) => s >= 120 && s <= 300, long: (s) => s > 300 };
    const q = f.q.toLowerCase().trim();
    const lessons = allLessons().filter((l) => {
      const st = lessonState(l.c, l.i);
      const text = `${l.t} ${l.d} ${l.c.name} ${l.qz.map((x) => x.q + ' ' + x.o.join(' ')).join(' ')}`.toLowerCase();
      return lens[f.len](l.s) && (f.stat === 'all' || (f.stat === 'done') === st.passed) && (!f.tags.size || [...f.tags].some((t) => l.c.tags.includes(t))) && (!q || q.split(/\s+/).every((w) => text.includes(w)));
    });
    const filtering = q || f.len !== 'all' || f.stat !== 'all' || f.tags.size;
    if (!filtering) { $('#libout').innerHTML = `<div class="grid g3">${COURSES.map((c) => courseCard(c)).join('')}</div>`; hoverPreviews($('#libout')); return; }
    $('#libout').innerHTML = lessons.length ? `<p class="note">${lessons.length} lesson${lessons.length === 1 ? '' : 's'}</p><div class="road">${lessons.map((l) => lessonNode(l.c, l.i, q)).join('')}</div>` : `<div class="empty">No lessons match. Try fewer filters, or ask the <a href="#coach">AI coach</a>.</div>`;
  };
  $('#q').addEventListener('input', (e) => { f.q = e.target.value; draw(); });
  $('#len').addEventListener('click', (e) => { const b = e.target.closest('[data-len]'); if (!b) return; f.len = b.dataset.len; $$('[data-len]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#stat').addEventListener('click', (e) => { const b = e.target.closest('[data-stat]'); if (!b) return; f.stat = b.dataset.stat; $$('[data-stat]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
  $('#tags').addEventListener('click', (e) => { const b = e.target.closest('[data-tag]'); if (!b) return; const t = b.dataset.tag; f.tags.has(t) ? f.tags.delete(t) : f.tags.add(t); b.setAttribute('aria-pressed', f.tags.has(t)); draw(); });
  draw();
}

function hl(text, q) {
  const t = esc(text); if (!q) return t;
  const words = q.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return words.length ? t.replace(new RegExp(`(${words.join('|')})`, 'gi'), '<mark style="background:none;color:var(--gold);font-weight:900">$1</mark>') : t;
}
function lessonNode(c, i, q = '') {
  const s = lessonState(c, i), l = c.lessons[i];
  const cls = s.passed ? 'done' : s.unlocked ? 'next' : 'locked';
  return `<a class="node ${cls}" href="#lesson-${c.slug}-${i + 1}">
    <span class="dot">${s.passed ? icon('check') : s.unlocked ? i + 1 : icon('lock')}</span>
    <span><b>${hl(l.t, q)}</b><div class="note">${esc(c.short)} · ${fmt(l.s)} · ${l.qz.length} questions</div></span>
    <span>${s.passed ? `<span class="pill good">${s.best}%</span>` : s.best != null ? `<span class="pill">Best ${s.best}%</span>` : s.unlocked ? `<span class="pill gold">${icon('play')} Start</span>` : '<span class="pill lock">Locked</span>'}</span>
  </a>`;
}

/** 3D course carousel: cards on a cylinder, the mouse turns it, drag spins it. */
function orbit(host) {
  const n = COURSES.length, step = 360 / n;
  const R = () => Math.max(260, Math.min(520, host.clientWidth * 0.36));
  host.innerHTML = `<div class="ring3" style="position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d">${COURSES.map((c, k) => `
    <a href="#course-${c.slug}" class="cc" data-k="${k}" style="position:absolute;width:min(300px,64vw);left:calc(min(300px,64vw)/-2);top:-130px;backface-visibility:hidden">
      <div class="cv">${art(c)}<div class="top"><span class="pill gold">${esc(c.level)}</span></div><div class="ttl"><b>${esc(c.name)}</b></div></div>
    </a>`).join('')}</div>`;
  const ringEl = $('.ring3', host), cards = $$('.cc', host);
  let ang = 0, target = 0, drag = null, raf = 0, hover = 0;
  const onMove = (e) => { const r = host.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom) return; hover = ((e.clientX - r.left) / r.width - 0.5); };
  host.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, a: target, moved: 0 }; });
  const pm = (e) => { onMove(e); if (drag) { drag.moved = Math.abs(e.clientX - drag.x); target = drag.a + (e.clientX - drag.x) * 0.3; } };
  const pu = () => { if (drag) { target = Math.round(target / step) * step; setTimeout(() => { drag = null; }, 0); } };
  addEventListener('pointermove', pm); addEventListener('pointerup', pu);
  cleanup.push(() => { removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); });
  host.addEventListener('click', (e) => { if (drag?.moved > 6) e.preventDefault(); const a = e.target.closest('.cc'); if (!a) return; const k = +a.dataset.k; const front = ((Math.round(-ang / step) % n) + n) % n; if (k !== front) { e.preventDefault(); target = -k * step + Math.round((ang + k * step) / 360) * 360; } });
  const tick = () => {
    if (!host.isConnected) return;
    if (!drag) target += hover * 0.6;
    ang += (target - ang) * 0.08;
    const r = R();
    ringEl.style.transform = 'rotateX(-4deg)';
    cards.forEach((el, k) => {
      const a = ((k * step + ang) % 360 + 540) % 360 - 180; // -180..180, 0 = front
      const rad = (a * Math.PI) / 180, f = Math.cos(rad);
      const x = Math.sin(rad) * r * 1.15, z = (f - 1) * r * 0.9;
      el.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${-a * 0.42}deg) scale(${0.86 + 0.14 * Math.max(0, f)})`;
      const vis = Math.max(0, Math.min(1, (f + 0.55) / 0.7));
      el.style.opacity = vis * (0.45 + 0.55 * Math.max(0, f));
      el.style.pointerEvents = vis < 0.2 ? 'none' : '';
      el.style.filter = f > 0.97 ? 'none' : `brightness(${0.5 + 0.5 * Math.max(0, f)}) saturate(${0.7 + 0.3 * Math.max(0, f)})`;
      el.style.zIndex = Math.round(f * 100) + 100;
    });
    raf = requestAnimationFrame(tick);
  };
  tick();
  cleanup.push(() => cancelAnimationFrame(raf));
}

// ---------------------------------------------------------------- COURSE
function course(slug) {
  const c = COURSES.find((x) => x.slug === slug); if (!c) return notFound();
  const p = courseProgress(c), run = c.lessons.reduce((s, l) => s + l.s, 0);
  const nx = p.next >= 0 ? p.next : 0;
  main.innerHTML = `
  <section class="ph"><div class="wrap">
    <a href="#library" class="btn ghost sm">${icon('back')} Library</a>
    <div class="ch" style="margin-top:18px">
      <div class="media">${c.reel ? `<video src="media/reel-${c.reel}.mp4" poster="media/reel-${c.reel}.jpg" muted loop autoplay playsinline></video>` : `<div class="art" style="--art:${c.art}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">${GLYPHS[c.glyph]}</svg></div>`}</div>
      <div><p class="kick">${esc(c.level)} course</p><h1 class="d chrome">${esc(c.name)}</h1><p class="lead">${esc(c.tagline)}</p>
        <div class="row" style="margin-top:18px;gap:18px">
          <div class="ring" style="width:84px;height:84px">${ring(p.pct / 100, 84, 8)}<div class="v"><b style="font-size:20px">${p.pct}%</b></div></div>
          <div class="stats" style="margin:0">${[[c.lessons.length, 'lessons'], [mins(run), 'minutes'], [c.lessons.reduce((n, l) => n + l.qz.length, 0), 'questions']].map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
        </div>
        <div class="row" style="margin-top:22px"><a class="btn gold" href="#lesson-${c.slug}-${nx + 1}">${icon('play')} ${p.done ? (p.done === p.n ? 'Review' : 'Resume') : 'Start'} lesson ${nx + 1}</a>${c.slug === 'walkarounds' ? `<a class="btn" href="#telluride">${icon('radar')} 3D walkaround: 2027 Telluride</a>` : ''}${c.slug === 'drive-wise' ? `<a class="btn" href="#drive-wise">${icon('radar')} Certification</a>` : ''}</div>
      </div>
    </div>
  </div></section>
  <section><div class="wrap"><div class="road">${c.lessons.map((_, i) => lessonNode(c, i)).join('')}</div></div></section>`;
  animateRings(main);
}

// ---------------------------------------------------------------- LESSON
function lesson(slug, n) {
  const c = COURSES.find((x) => x.slug === slug); const i = n - 1; const l = c?.lessons[i];
  if (!l) return notFound();
  const st = lessonState(c, i);
  if (!st.unlocked) {
    main.innerHTML = `<section class="ph"><div class="wrap"><div class="empty">${icon('lock')}<h2 class="d chrome" style="font-size:32px;margin:12px 0">Locked</h2><p>Pass <b>${esc(c.lessons[i - 1].t)}</b> with ${PASS}% or better to unlock this lesson.</p><a class="btn gold" href="#lesson-${c.slug}-${i}">Go to lesson ${i}</a></div></div></section>`;
    return;
  }
  const reel = c.reel || 'champion';
  main.innerHTML = `
  <section class="ph"><div class="wrap">
    <div class="row between"><a href="#course-${c.slug}" class="btn ghost sm">${icon('back')} ${esc(c.short)}</a><span class="note">Lesson ${n} of ${c.lessons.length}</span></div>
    <div class="lesson" style="margin-top:16px">
      <div>
        <div class="player" id="player"><video id="lv" src="media/reel-${reel}.mp4" poster="media/reel-${reel}.jpg" playsinline preload="metadata"></video>
          <div class="ov" id="ov"><button class="bigplay" aria-label="Play lesson">${icon('play')}</button></div><div class="bar"><i id="lbar" style="--w:${st.watched ? 100 : 0}%"></i></div></div>
        <p class="note" style="margin:8px 2px 0">Preview reel shown here · the full ${fmt(l.s)} lesson streams from your training library.</p>
        <h1 class="d chrome" style="font-size:clamp(26px,3.6vw,42px);margin-top:18px">${esc(l.t)}</h1>
        <p class="lead">${esc(l.d)}</p>
        <div class="kc" id="kc">
          <div><b style="font-size:18px">${icon('quiz')} Knowledge check · ${l.qz.length} questions</b><div class="note" style="color:#d9d5f5">${st.best != null ? `Best score ${st.best}% · ` : ''}Pass with ${PASS}% to unlock ${c.lessons[i + 1] ? 'the next lesson' : 'course completion'}.</div></div>
          <button class="btn gold" data-act="quiz" ${st.watched ? '' : 'disabled'} id="kcb">${st.watched ? (st.passed ? 'Retake' : 'Start') : 'Watch to unlock'} ${icon('arrow')}</button>
        </div>
        <div class="row between" style="margin-top:22px">${i > 0 ? `<a class="btn ghost sm" href="#lesson-${c.slug}-${i}">${icon('back')} Previous</a>` : '<span></span>'}${c.lessons[i + 1] ? `<a class="btn ghost sm" href="#lesson-${c.slug}-${i + 2}">Next ${icon('arrow')}</a>` : ''}</div>
      </div>
      <aside class="card side"><p class="kick">${esc(c.name)}</p>${c.lessons.map((x, k) => { const s = lessonState(c, k); return `<a class="li" href="#lesson-${c.slug}-${k + 1}" ${k === i ? 'aria-current="page"' : ''}><span class="n">${s.passed ? `<span style="color:var(--good)">${icon('check')}</span>` : s.unlocked ? k + 1 : icon('lock')}</span><span>${esc(x.t)}</span><span class="note">${fmt(x.s)}</span></a>`; }).join('')}</aside>
    </div>
  </div></section>`;
  const v = $('#lv'), ov = $('#ov'), bar = $('#lbar'), kcb = $('#kcb');
  const unlock = () => {
    if (S.done[st.id]?.w) return;
    (S.done[st.id] ||= {}).w = 1; save(); touchStreak(); addXP(5);
    kcb.disabled = false; kcb.innerHTML = `Start ${icon('arrow')}`;
    $('#kc').animate([{ boxShadow: '0 0 0 0 rgba(243,196,107,.8)' }, { boxShadow: '0 0 0 22px rgba(243,196,107,0)' }], { duration: 900 });
    FX.sound.tick();
  };
  ov.addEventListener('click', () => { v.play(); ov.classList.add('hide'); });
  v.addEventListener('click', () => { if (v.paused) v.play(); else { v.pause(); ov.classList.remove('hide'); } });
  v.addEventListener('timeupdate', () => { if (v.duration) { bar.style.setProperty('--w', `${(v.currentTime / v.duration) * 100}%`); if (v.currentTime / v.duration > 0.9) unlock(); } });
  v.addEventListener('ended', () => { ov.classList.remove('hide'); unlock(); });
  const onQuiz = (e) => { if (e.target.closest('[data-act=quiz]')) lessonQuiz(c, i, () => route()); };
  main.addEventListener('click', onQuiz); cleanup.push(() => main.removeEventListener('click', onQuiz));
}

function notFound() { main.innerHTML = `<section class="ph"><div class="wrap empty"><h2 class="d chrome">Not found</h2><p><a href="#library">Back to the library</a></p></div></section>`; }

// ---------------------------------------------------------------- vertical player (shorts)
function vplayer(k) {
  let idx = k;
  const el = document.createElement('div'); el.className = 'vplayer'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Highlights player');
  document.body.append(el);
  const show = () => {
    const r = REELS[idx];
    el.innerHTML = `<div class="frame"><div class="bars">${REELS.map((_, j) => `<i style="--p:${j < idx ? 1 : 0}"></i>`).join('')}</div>
      <video src="media/reel-${r.id}.mp4" autoplay muted playsinline style="object-position:${['72%', '64%', '67%', '68%', '68%'][idx]} 50%"></video>
      <div class="nav2"><button aria-label="Previous"></button><button aria-label="Next"></button></div>
      <div class="cap"><b class="d" style="font-size:24px">${esc(r.label)}</b><div class="row between" style="margin-top:10px"><span class="mute">${esc(r.kicker)}</span><a class="btn gold sm" href="${r.to}">Watch the course</a></div></div>
      <button class="btn sm x" aria-label="Close">${icon('x')}</button></div>`;
    const v = $('video', el), cur = $$('.bars i', el)[idx];
    v.addEventListener('timeupdate', () => v.duration && cur.style.setProperty('--p', v.currentTime / v.duration));
    v.addEventListener('ended', () => { if (idx < REELS.length - 1) { idx++; show(); } else close(); });
  };
  const close = () => { el.remove(); removeEventListener('keydown', key); };
  const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight' && idx < REELS.length - 1) { idx++; show(); } if (e.key === 'ArrowLeft' && idx > 0) { idx--; show(); } };
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('.x') || e.target.closest('a')) return close();
    const nb = e.target.closest('.nav2 button'); if (!nb) return;
    if (nb === $$('.nav2 button', el)[0]) { if (idx > 0) idx--; } else if (idx < REELS.length - 1) idx++; else return close();
    show();
  });
  addEventListener('keydown', key);
  show();
}

// ---------------------------------------------------------------- command palette (⌘K)
function cmdk() {
  if ($('.cmdk')) return;
  const items = [
    ...NAV.map(([h, l]) => ({ g: 'Go to', t: l, h: '#' + h, i: 'arrow' })),
    ...COURSES.map((c) => ({ g: 'Courses', t: c.name, s: `${c.lessons.length} lessons`, h: '#course-' + c.slug, i: 'grid' })),
    ...allLessons().map((l) => ({ g: 'Lessons', t: l.t, s: `${l.c.short} · ${fmt(l.s)}`, h: `#lesson-${l.c.slug}-${l.i + 1}`, i: 'play', k: l.d })),
    ...TRACKS.map((t) => ({ g: 'Word tracks', t: t.t, s: t.cat, h: '#word-tracks', i: 'quote' })),
  ];
  const el = document.createElement('div'); el.className = 'cmdk';
  el.innerHTML = `<div class="box" role="dialog" aria-label="Find anything"><input type="search" placeholder="Find a course, lesson, word track or page…" aria-label="Search" autocomplete="off"><ul role="listbox"></ul></div>`;
  document.body.append(el);
  const inp = $('input', el), ul = $('ul', el); let sel = 0, list = [];
  const score = (it, q) => {
    if (!q) return it.g === 'Courses' || it.g === 'Go to' ? 1 : 0;
    const t = (it.t + ' ' + (it.s || '') + ' ' + (it.k || '')).toLowerCase(); let s = 0;
    for (const w of q.split(/\s+/)) { const k = t.indexOf(w); if (k < 0) return 0; s += k === 0 ? 3 : t[k - 1] === ' ' ? 2 : 1; }
    return s + (it.t.toLowerCase().startsWith(q) ? 4 : 0);
  };
  const render = () => {
    const q = inp.value.toLowerCase().trim();
    list = items.map((it) => [it, score(it, q)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([it]) => it);
    sel = Math.min(sel, Math.max(0, list.length - 1));
    let g = ''; ul.innerHTML = list.map((it, k) => `${it.g !== g ? `<li class="grp">${(g = it.g)}</li>` : ''}<li><a href="${it.h}" role="option" aria-selected="${k === sel}" data-k="${k}"><span class="ic">${icon(it.i)}</span><span>${hl(it.t, q)}${it.s ? `<br><small>${esc(it.s)}</small>` : ''}</span><small>↵</small></a></li>`).join('') || '<li class="grp">Nothing found</li>';
  };
  const close = () => { el.remove(); removeEventListener('keydown', key, true); };
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(list.length - 1, sel + 1); render(); $('[aria-selected=true]', ul)?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); render(); $('[aria-selected=true]', ul)?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && list[sel]) { e.preventDefault(); location.hash = list[sel].h; close(); }
  };
  inp.addEventListener('input', () => { sel = 0; render(); });
  el.addEventListener('click', (e) => { if (e.target === el) close(); if (e.target.closest('a')) close(); });
  addEventListener('keydown', key, true);
  render(); inp.focus();
}

function moreSheet() {
  const el = document.createElement('div'); el.className = 'cmdk';
  el.innerHTML = `<div class="box"><ul>${NAV.map(([h, l]) => `<li><a href="#${h}"><span class="ic">${icon('arrow')}</span><span>${l}</span><small></small></a></li>`).join('')}</ul></div>`;
  document.body.append(el); el.addEventListener('click', () => el.remove());
}

// ---------------------------------------------------------------- global micro-interactions
function hoverPreviews(root = document) {
  $$('.cc video[data-src]', root).forEach((v) => {
    const card = v.closest('.cc');
    card.addEventListener('pointerenter', () => { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('ready')).catch(() => {}); });
    card.addEventListener('pointerleave', () => { v.pause(); v.classList.remove('ready'); });
  });
  $$('.short video[data-src]', root).forEach((v) => {
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }, { threshold: 0.6 });
    io.observe(v); cleanup.push(() => io.disconnect());
  });
}
function reveals(root = document) {
  const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px' });
  $$('.rv', root).forEach((el) => io.observe(el)); cleanup.push(() => io.disconnect());
}
addEventListener('pointermove', (e) => {
  const card = e.target.closest?.('.spot, .card');
  if (card) { const r = card.getBoundingClientRect(); card.style.setProperty('--mx', `${e.clientX - r.left}px`); card.style.setProperty('--my', `${e.clientY - r.top}px`); }
  if (FX.REDUCED) return;
  const t = e.target.closest?.('[data-tilt]');
  if (t && !t.closest('#orbit')) { const r = t.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; t.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`; }
  const m = e.target.closest?.('.btn.gold');
  if (m) { const r = m.getBoundingClientRect(); m.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.12}px ${(e.clientY - r.top - r.height / 2) * 0.2}px`; }
}, { passive: true });
document.addEventListener('pointerout', (e) => {
  const t = e.target.closest?.('[data-tilt]'); if (t && !t.contains(e.relatedTarget)) t.style.transform = '';
  const m = e.target.closest?.('.btn.gold'); if (m && !m.contains(e.relatedTarget)) m.style.translate = '';
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act], [data-short], [data-tab=find], [data-tab=more]');
  if (!a) return;
  if (a.dataset.tab === 'find') { e.preventDefault(); cmdk(); }
  else if (a.dataset.tab === 'more') { e.preventDefault(); moreSheet(); }
  else if (a.dataset.short != null) vplayer(+a.dataset.short);
  else if (a.dataset.act === 'demo') startQuiz({ title: 'Try it', questions: randomQuestions(3, (l) => ['psychology', 'ffb'].includes(l.c.slug)), onDone: () => ({ nextHref: '#library' }), nextLabel: 'Enter the academy' });
});
$('#find').addEventListener('click', cmdk);
addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdk(); } if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName) && !$('.quiz')) { e.preventDefault(); cmdk(); } });

// ---------------------------------------------------------------- router
function route() {
  const h = location.hash.slice(1) || 'home';
  const anchor = h === 'finder' || h === 'stage3d';
  if (anchor && $('#hero')) { $('#' + h)?.scrollIntoView({ behavior: FX.REDUCED ? 'auto' : 'smooth' }); return; }
  cleanup.forEach((f) => { try { f?.(); } catch {} }); cleanup = [];
  render(anchor ? 'home' : h);
  if (anchor) setTimeout(() => $('#' + h)?.scrollIntoView(), 60);
}
function render(h) {
  shell(h);
  const go = () => {
    let m;
    if (h === 'home') home();
    else if (h === 'library') library();
    else if ((m = h.match(/^course-(.+)$/))) course(m[1]);
    else if ((m = h.match(/^lesson-(.+)-(\d+)$/))) lesson(m[1], +m[2]);
    else if (PAGES[h]) PAGES[h](main, { cleanup, mountCar, matchmaker });
    else { shell('home'); home(); }
    reveals(main); hoverPreviews(main);
    scrollTo({ top: 0, behavior: 'instant' });
    main.focus({ preventScroll: true });
  };
  if (document.startViewTransition && !FX.REDUCED) { const vt = document.startViewTransition(go); [vt.ready, vt.finished, vt.updateCallbackDone].forEach((pr) => pr?.catch(() => {})); } else go();
}
addEventListener('hashchange', route);
$('#yr').textContent = new Date().getFullYear();
paintHUD();
route();
