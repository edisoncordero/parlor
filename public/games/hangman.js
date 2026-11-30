import { resultCard, css } from './common.js';
import { esc } from '/js/ui.js';
import { MAX_WRONG, isLetter } from '/shared/games/hangman.js';

css('hm', `
.hm { height:100%; overflow:auto; display:flex; flex-direction:column; align-items:center; padding:64px 14px 24px; gap:14px; }
.hm-cat { font-size:12px; font-weight:800; letter-spacing:2px; text-transform:uppercase; color:#5eead4; background:rgba(20,184,166,.15); padding:6px 12px; border-radius:99px; }
.hm-stage { width:min(320px, 70vw); aspect-ratio:1.15; }
.hm-stage svg { width:100%; height:100%; }
.hm-stage .part { stroke-dasharray:300; stroke-dashoffset:300; transition:stroke-dashoffset .6s ease; }
.hm-stage .part.on { stroke-dashoffset:0; }
.hm-word { display:flex; flex-wrap:wrap; justify-content:center; gap:8px 6px; max-width:680px; }
.hm-word .slot { width:clamp(24px,7vw,42px); height:clamp(34px,9vw,54px); border-bottom:4px solid rgba(255,255,255,.35); display:grid; place-items:center; font-weight:900; font-size:clamp(20px,5.6vw,34px); }
.hm-word .slot.show { animation:pop .3s cubic-bezier(.2,1.4,.4,1); border-color:#5eead4; }
.hm-word .slot.miss { color:#ff6b81; }
.hm-word .gap { width:18px; }
.hm-word .sym { border:0; }
.hm-keys { display:grid; grid-template-columns:repeat(9, 1fr); gap:7px; width:min(560px, 100%); margin-top:6px; }
.hm-keys button { aspect-ratio:1/1.12; border-radius:12px; font-weight:800; font-size:clamp(14px,4vw,19px); background:linear-gradient(180deg,#2a3158,#1d2342); box-shadow:inset 0 -4px 0 rgba(0,0,0,.3); transition:.15s; }
.hm-keys button:hover:not(:disabled) { background:linear-gradient(180deg,#36407a,#262e58); }
.hm-keys button:disabled { cursor:default; }
.hm-keys button.hit { background:linear-gradient(180deg,#22c7a9,#0f8f7b); }
.hm-keys button.miss { background:#20223a; color:#4b4f72; box-shadow:none; }
.hm-lives { display:flex; gap:6px; }
.hm-lives i { width:12px; height:12px; border-radius:50%; background:#ff6b81; display:block; transition:.3s; }
.hm-lives i.gone { background:rgba(255,255,255,.12); transform:scale(.7); }
.hm-set { width:min(440px,100%); background:var(--panel); border:1px solid var(--line); border-radius:22px; padding:20px; }
`);

const PARTS = [
  '<circle class="part" cx="200" cy="92" r="22" />',
  '<path class="part" d="M200 114 V178" />',
  '<path class="part" d="M200 130 L172 160" />',
  '<path class="part" d="M200 130 L228 160" />',
  '<path class="part" d="M200 178 L178 220" />',
  '<path class="part" d="M200 178 L222 220" />',
];
const gallows = (wrong) => `<svg viewBox="0 0 300 260" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="#c9a46a" stroke-width="10"><path d="M30 244 H170"/><path d="M70 244 V24 H200"/><path d="M70 64 L110 24"/></g>
  <path d="M200 24 V70" stroke="#d8c7a2" stroke-width="4"/>
  <g stroke="#fff" stroke-width="6">${PARTS.map((p, i) => (i < wrong ? p.replace('class="part"', 'class="part on"') : p)).join('')}</g>
  ${wrong >= MAX_WRONG ? '<g stroke="#ff6b81" stroke-width="3"><path d="M191 86 l6 6 M197 86 l-6 6 M203 86 l6 6 M209 86 l-6 6"/></g>' : ''}
</svg>`;

let root, ctx, prevWrong = 0, prevGuessed = 0;
export default {
  startLabel: 'Start',
  mount(stage, c) {
    ctx = c; root = document.createElement('div'); root.className = 'hm'; stage.append(root);
    window.addEventListener('keydown', (e) => {
      const L = e.key.toUpperCase();
      if (/^[A-Z]$/.test(L) && !e.metaKey && !e.ctrlKey && document.activeElement?.tagName !== 'INPUT') root.querySelector(`[data-l="${L}"]:not(:disabled)`)?.click();
    });
  },
  lobby(el, s, c) {
    const host = c.isHost();
    el.innerHTML = `<div class="field"><label>Mode</label><div class="seg">
      <button data-m="coop" class="${s.mode === 'coop' ? 'on' : ''}">Team vs the word</button>
      <button data-m="duel" class="${s.mode === 'duel' ? 'on' : ''}" ${c.solo ? 'disabled style="opacity:.4"' : ''}>Pick words for each other</button></div></div>`;
    el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => host && !c.solo && c.send({ type: 'mode', mode: b.dataset.m }); });
  },
  update({ s }) {
    if (s.phase === 'lobby') { root.innerHTML = ''; return; }
    if (s.phase === 'setting') {
      if (s.setter === ctx.me) {
        if (root.querySelector('.hm-set')) return;
        root.innerHTML = `<div class="hm-set"><h2 style="margin:0 0 4px">Your turn to pick</h2><p style="color:var(--muted);margin:0 0 16px">Choose a word or phrase for everyone else to guess.</p>
          <form><div class="field"><label>Secret word</label><input class="input" name="w" maxlength="28" autocomplete="off" required placeholder="e.g. Pineapple"></div>
          <div class="field"><label>Category hint</label><input class="input" name="c" maxlength="24" placeholder="e.g. Fruit"></div>
          <button class="btn green block">Lock it in</button></form></div>`;
        const f = root.querySelector('form');
        f.onsubmit = (e) => { e.preventDefault(); ctx.send({ type: 'setword', word: f.w.value, category: f.c.value || 'Mystery' }); };
        f.w.focus();
      } else {
        root.innerHTML = `<div class="hm-set" style="text-align:center"><h2 style="margin:0 0 6px">✍️ ${esc(ctx.name(s.setter))} is picking a word…</h2><p style="color:var(--muted);margin:0">Get ready to guess.</p></div>`;
      }
      return;
    }
    const setterView = s.setter === ctx.me;
    const over = s.phase === 'over';
    if (s.wrong > prevWrong) ctx.sfx.wrong(); else if (s.guessed.length > prevGuessed) ctx.sfx.pop();
    prevWrong = s.wrong; prevGuessed = s.guessed.length;
    const slots = [...s.word].map((ch) => {
      if (ch === ' ') return '<div class="gap"></div>';
      if (!isLetter(ch) && ch !== '_') return `<div class="slot sym">${esc(ch)}</div>`;
      const shown = ch !== '_';
      const guessed = s.guessed.includes(ch.normalize('NFD').replace(/[̀-ͯ]/g, ''));
      return `<div class="slot ${shown ? 'show' : ''} ${over && !guessed && shown ? 'miss' : ''}">${shown ? esc(ch) : ''}</div>`;
    }).join('');
    const keys = 'QWERTYUIOPASDFGHJKLZXCVBNM'.split('');
    const plain = s.word.normalize('NFD').replace(/[̀-ͯ]/g, '');
    root.innerHTML = `<div class="hm-cat">${esc(s.category)}${s.setter ? ` · picked by ${esc(ctx.name(s.setter))}` : ''}</div>
      <div class="hm-stage">${gallows(s.wrong)}</div>
      <div class="hm-lives">${Array.from({ length: MAX_WRONG }, (_, i) => `<i class="${i < s.wrong ? 'gone' : ''}"></i>`).join('')}</div>
      <div class="hm-word">${slots}</div>
      ${setterView ? '<div style="color:var(--muted);font-weight:600">You picked this word — watch them squirm.</div>' : `<div class="hm-keys">${keys.map((k) => {
        const g = s.guessed.includes(k);
        const hit = g && (setterView || over ? plain.includes(k) : s.word.includes(k) || plain.includes(k));
        return `<button data-l="${k}" class="${g ? (hit ? 'hit' : 'miss') : ''}" ${g || over ? 'disabled' : ''}>${k}</button>`;
      }).join('')}</div>`}`;
    root.querySelectorAll('[data-l]').forEach((b) => { b.onclick = () => ctx.send({ type: 'guess', letter: b.dataset.l }); });
    if (over) {
      const iWin = s.result === 'win' ? !setterView : setterView;
      setTimeout(() => {
        iWin ? ctx.sfx.win() : ctx.sfx.lose();
        resultCard(root, {
          title: s.result === 'win' ? (setterView ? 'They got it!' : 'Solved! 🎉') : (setterView ? 'Stumped them! 😈' : 'Hanged!'),
          sub: `The word was “${s.word}”`,
          buttons: [{ label: ctx.isHost() ? 'Next word' : 'Waiting for host…', cls: 'green', onClick: () => ctx.isHost() && ctx.send({ type: 'next' }) }],
        });
      }, 700);
    }
  },
};
