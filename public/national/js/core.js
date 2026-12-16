// National Level 2.0 — shared state, helpers and the knowledge-check experience.
import { COURSES, allLessons, lessonId } from './data.js';
import * as FX from './fx.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const PASS = 80;

const ICONS = {
  play: '<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  quiz: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-.9.5-1.5 1.2-1.5 2.4M12 18h.01"/><circle cx="12" cy="12" r="10"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  chat: '<path d="M4 5h16v11H8l-4 4z"/>',
  car: '<path d="M3 16v-3l2-5h14l2 5v3"/><path d="M3 16h18M6.5 16v2M17.5 16v2"/>',
  game: '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 14h.01"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  quote: '<path d="M7 7h4v5H6v-2a3 3 0 0 1 1-3zM15 7h4v5h-5v-2a3 3 0 0 1 1-3zM6 12c0 3 1 5 4 6M14 12c0 3 1 5 4 6"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  star: '<path d="M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z" fill="url(#fl)" stroke="none"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
};
export const icon = (n, cls = 'icon') => n === 'flame'
  ? `<svg class="flame" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff3d8b"/><stop offset=".5" stop-color="#ff8a3d"/><stop offset="1" stop-color="#ffe27a"/></linearGradient></defs>${ICONS.flame}</svg>`
  : `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// ---------------------------------------------------------------- state (one viewer, this browser)
const KEY = 'nl2.state';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const DEF = { xp: 0, streak: 0, lastDay: '', done: {}, bestCombo: 0, saved: [], cards: [], cert: null };
export const S = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEF }; } })();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

export function touchStreak() {
  const t = today(); if (S.lastDay === t) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yd = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  S.streak = S.lastDay === yd ? S.streak + 1 : 1; S.lastDay = t; save(); paintHUD();
}
export function addXP(n) { S.xp += n; save(); FX.countUp($('#xpv'), S.xp, 700); }
export function paintHUD() {
  const x = $('#xpv'); if (x) { x.dataset.v = S.xp; x.textContent = S.xp.toLocaleString(); }
  const s = $('#streak'); if (s) s.innerHTML = `${icon('flame')}${S.streak || 0}`;
}
export const level = (xp = S.xp) => { const lv = Math.floor(Math.sqrt(xp / 60)) + 1; const a = 60 * (lv - 1) ** 2, b = 60 * lv ** 2; return { lv, pct: (xp - a) / (b - a), toNext: b - xp }; };

// lesson status with in-order unlocking
export function lessonState(course, i) {
  const id = lessonId(course, i), d = S.done[id] || {};
  const passed = (d.best ?? -1) >= PASS;
  const prevOk = i === 0 || (S.done[lessonId(course, i - 1)]?.best ?? -1) >= PASS;
  return { id, watched: !!d.w, best: d.best ?? null, passed, unlocked: prevOk || passed };
}
export function courseProgress(course) {
  const n = course.lessons.length, done = course.lessons.filter((_, i) => lessonState(course, i).passed).length;
  const next = course.lessons.findIndex((_, i) => { const s = lessonState(course, i); return s.unlocked && !s.passed; });
  return { n, done, pct: Math.round((done / n) * 100), next };
}
export function continueTarget() {
  let best = null;
  for (const c of COURSES) { const p = courseProgress(c); if (p.next >= 0 && p.done > 0 && (!best || p.pct > best.p.pct)) best = { c, p }; }
  if (!best) { const c = COURSES[0]; best = { c, p: courseProgress(c) }; }
  return best;
}

export function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2200); }
export async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Select the text to copy it'); } }

export function ring(pct, size = 110, stroke = 9, label = '') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg viewBox="0 0 ${size} ${size}"><defs><linearGradient id="rg${size}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b5cff"/><stop offset="1" stop-color="#f3c46b"/></linearGradient></defs><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(255,255,255,.1)" stroke-width="${stroke}"/><circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="url(#rg${size})" stroke-width="${stroke}" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-to="${c * (1 - pct)}" style="transition:stroke-dashoffset 1.4s cubic-bezier(.2,.8,.2,1)"/></svg>${label}`;
}
export function animateRings(root = document) { requestAnimationFrame(() => requestAnimationFrame(() => $$('circle.arc', root).forEach((c) => { c.style.strokeDashoffset = c.dataset.to; }))); }

// ---------------------------------------------------------------- KNOWLEDGE CHECK
/**
 * Full-screen knowledge check.
 * opts: { title, questions:[{q,o,a,x}], onDone(pct, result), lessonRef, nextLabel }
 */
export function startQuiz(opts) {
  const qs = opts.questions;
  let i = 0, score = 0, combo = 0, best = 0, xpEarned = 0, answered = false;
  const missed = [];
  const el = document.createElement('div');
  el.className = 'quiz'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Knowledge check: ${opts.title}`);
  el.innerHTML = `
    <div class="top">
      <button class="btn ghost sm" data-q="close" aria-label="Close knowledge check">${icon('x')}</button>
      <div class="qbar">${qs.map(() => '<i></i>').join('')}</div>
      <div class="row" style="gap:8px">
        <button class="btn ghost sm" data-q="mute" aria-label="Toggle sound">${icon(FX.sound.muted ? 'mute' : 'sound')}</button>
        <span class="combo" id="combo">${icon('flame')}<span>×0</span></span>
      </div>
    </div>
    <div class="stage" id="qstage" aria-live="polite"></div>
    <div class="foot"><span class="hint">Keys 1–4 to answer · Enter to continue</span><button class="btn gold" data-q="next" disabled>Check answer ${icon('arrow')}</button></div>`;
  document.body.append(el);
  document.body.style.overflow = 'hidden';
  const stage = $('#qstage', el), nextBtn = $('[data-q=next]', el), comboEl = $('#combo', el);
  const bars = $$('.qbar i', el);
  let pick = null;

  function paint() {
    const q = qs[i]; answered = false; pick = null;
    bars.forEach((b, k) => b.classList.toggle('cur', k === i));
    nextBtn.disabled = true; nextBtn.innerHTML = `Lock it in ${icon('arrow')}`;
    stage.innerHTML = `
      <p class="qnum">Question ${i + 1} of ${qs.length} · ${esc(opts.title)}</p>
      <h2 class="qtext">${esc(q.q)}</h2>
      <div class="opts" role="radiogroup">${q.o.map((o, k) => `
        <button class="opt" role="radio" aria-checked="false" data-k="${k}">
          <span class="k">${'ABCD'[k]}</span><span class="t">${esc(o)}</span>
          <svg class="mk" viewBox="0 0 32 32" aria-hidden="true"><path d="${k === q.a ? 'M7 16.5l6 6L25 10' : 'M9 9l14 14M23 9 9 23'}"/></svg>
        </button>`).join('')}</div>`;
    $('.opt', stage)?.focus({ preventScroll: true });
  }
  function choose(k) {
    if (answered) return;
    if (pick === k) return check(); // tap / Enter the picked answer again to lock it in
    pick = k;
    $$('.opt', stage).forEach((b) => { const on = +b.dataset.k === k; b.setAttribute('aria-checked', on); b.style.borderColor = on ? 'var(--gold)' : ''; b.style.background = on ? 'rgba(243,196,107,.1)' : ''; });
    nextBtn.disabled = false;
    FX.sound.tick();
  }
  function check() {
    const q = qs[i], k = pick; answered = true;
    const opts2 = $('.opts', stage); opts2.classList.add('locked');
    const btns = $$('.opt', stage); btns.forEach((b) => { b.style.borderColor = ''; b.style.background = ''; });
    const chosen = btns[k];
    const ok = k === q.a;
    if (ok) {
      score++; combo++; best = Math.max(best, combo);
      chosen.classList.add('correct');
      const gain = 10 + Math.min(combo - 1, 5) * 5;
      xpEarned += gain;
      const r = chosen.getBoundingClientRect();
      FX.burst(r.left + r.width * 0.12, r.top + r.height / 2, { power: Math.min(1 + combo * 0.25, 2.2), count: 46 });
      FX.shockwave(chosen, 'var(--good)');
      FX.edge('good');
      FX.sound.correct(combo);
      FX.haptic([14, 40, 22]);
      FX.flyXP(chosen, gain, () => addXP(gain));
      if (combo >= 3) { FX.slam(`${combo}× combo`, 'hot'); setTimeout(() => FX.sound.streak(), 160); }
      else if (combo === 1 && i > 0) FX.slam(['Locked in', 'Clean', 'Money'][i % 3], 'good');
      bars[i].className = 'ok';
    } else {
      chosen.classList.add('wrong');
      setTimeout(() => btns[q.a].classList.add('reveal'), 260);
      FX.edge('bad'); FX.sound.wrong(); FX.haptic([40, 60, 40]);
      if (combo >= 2) { FX.shatter(comboEl); setTimeout(() => FX.sound.shatter(), 80); }
      combo = 0;
      missed.push(q);
      bars[i].className = 'no';
    }
    FX.react(ok, combo);
    comboEl.classList.toggle('hot', combo >= 3);
    $('span', comboEl).textContent = `×${combo}`;
    comboEl.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    const why = document.createElement('div');
    why.className = `why ${ok ? 'good' : 'bad'}`;
    why.innerHTML = `<h4>${ok ? 'That\'s the move.' : 'Here\'s the move: ' + esc(q.o[q.a])}</h4><p>${esc(q.x)}</p>`;
    stage.append(why);
    nextBtn.disabled = false;
    nextBtn.innerHTML = i === qs.length - 1 ? `See results ${icon('arrow')}` : `Next question ${icon('arrow')}`;
    nextBtn.focus({ preventScroll: true });
  }
  function results() {
    FX.hideReact();
    const pct = Math.round((score / qs.length) * 100), pass = pct >= PASS;
    if (pass) xpEarned += 25;
    S.bestCombo = Math.max(S.bestCombo, best); save();
    const res = opts.onDone?.(pct, { pass, xp: xpEarned, best }) || {};
    stage.innerHTML = `
      <div class="res">
        <p class="qnum">${esc(opts.title)}</p>
        <h2 class="d ${pass ? 'goldt' : 'chrome'}" style="font-size:clamp(34px,6vw,64px)">${pass ? 'Lesson passed' : 'Run it back'}</h2>
        <div class="bigring">${ring(pct / 100, 200, 12)}<div class="v"><b data-c>0</b><small class="mute">${score} of ${qs.length} right</small></div></div>
        <div class="statrow">
          <span class="pill gold">${icon('star')} +${xpEarned} XP</span>
          <span class="pill">${icon('flame')} Best combo ×${best}</span>
          <span class="pill ${pass ? 'good' : ''}">${pass ? icon('check') : icon('quiz')} Pass mark ${PASS}%</span>
        </div>
        ${pass && res.unlocked ? `<div class="unlock"><span class="lk">${icon('unlock')}</span> Unlocked: ${esc(res.unlocked)}</div>` : ''}
        ${!pass ? `<p class="mute" style="margin-top:18px">You need ${PASS}% to unlock the next lesson. Here's what slipped:</p><div class="missed">${missed.map((m) => `<div>${esc(m.q)}<br><b>${esc(m.o[m.a])}</b></div>`).join('')}</div>` : ''}
      </div>`;
    animateRings(stage);
    FX.countUp($('[data-c]', stage), pct, 1300);
    setTimeout(() => { $('[data-c]', stage).textContent = pct + '%'; }, 1350);
    if (pass) { setTimeout(() => { FX.fireworks(6); FX.rain(140); FX.sound.pass(); FX.haptic([20, 50, 20, 50, 60]); }, 350); addXP(25); }
    else FX.sound.fail();
    $('.foot', el).innerHTML = pass
      ? `<button class="btn ghost" data-q="close">Done</button>${res.nextHref ? `<a class="btn gold" href="${res.nextHref}" data-q="go">${esc(opts.nextLabel || 'Next lesson')} ${icon('arrow')}</a>` : ''}`
      : `<button class="btn ghost" data-q="close">Rewatch the lesson</button><button class="btn gold" data-q="retry">Try again ${icon('arrow')}</button>`;
    bars.forEach((b) => b.classList.remove('cur'));
  }
  function close() { FX.hideReact(); document.body.style.overflow = ''; removeEventListener('keydown', onKey); el.remove(); opts.onClose?.(); }
  function advance() {
    if (!answered) { if (pick != null) check(); return; }
    if (i < qs.length - 1) { i++; paint(); } else results();
  }
  el.addEventListener('click', (e) => {
    const o = e.target.closest('.opt'); if (o) return choose(+o.dataset.k);
    const a = e.target.closest('[data-q]')?.dataset.q;
    if (a === 'close' || a === 'go') close();
    else if (a === 'next') advance();
    else if (a === 'mute') { const m = FX.sound.toggle(); e.target.closest('button').innerHTML = icon(m ? 'mute' : 'sound'); }
    else if (a === 'retry') { close(); startQuiz(opts); }
  });
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    else if (/^[1-4]$/.test(e.key) && !answered && $('.opt', stage)) choose(+e.key - 1);
    else if (e.key === 'Enter' && !e.target.closest?.('a,.opt')) { e.preventDefault(); if (!nextBtn.disabled) advance(); }
  };
  addEventListener('keydown', onKey);
  paint();
}

/** Run a lesson's knowledge check and record the result. */
export function lessonQuiz(course, i, after) {
  const l = course.lessons[i];
  startQuiz({
    title: l.t, questions: l.qz,
    onDone(pct) {
      const id = lessonId(course, i), d = (S.done[id] ||= {});
      const wasPassed = (d.best ?? -1) >= PASS;
      d.best = Math.max(d.best ?? 0, pct); d.w = 1; save(); touchStreak();
      const next = course.lessons[i + 1];
      if (pct >= PASS) return { unlocked: !wasPassed && next ? next.t : null, nextHref: next ? `#lesson-${course.slug}-${i + 2}` : `#course-${course.slug}` };
      return {};
    },
    nextLabel: course.lessons[i + 1] ? 'Next lesson' : 'Back to course',
    onClose: after,
  });
}

export const randomQuestions = (n, filter = () => true) => {
  const pool = allLessons().filter(filter).flatMap((l) => l.qz.map((q) => ({ ...q, from: l.t })));
  for (let k = pool.length - 1; k > 0; k--) { const j = (Math.random() * (k + 1)) | 0; [pool[k], pool[j]] = [pool[j], pool[k]]; }
  return pool.slice(0, n);
};
