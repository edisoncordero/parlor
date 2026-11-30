// Hand-built SVG cover art for each game card.
const ball = (cx, cy, r, color, n, stripe) => `
  <g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${stripe ? '#f6f1e6' : color}"/>
    ${stripe ? `<clipPath id="c${n}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><rect clip-path="url(#c${n})" x="${cx - r}" y="${cy - r * 0.55}" width="${r * 2}" height="${r * 1.1}" fill="${color}"/>` : ''}
    <circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="#fff"/>
    <text x="${cx}" y="${cy + r * 0.2}" font-size="${r * 0.55}" font-weight="800" font-family="Inter" text-anchor="middle" fill="#111">${n}</text>
    <circle cx="${cx - r * 0.35}" cy="${cy - r * 0.4}" r="${r * 0.28}" fill="#fff" opacity=".45"/>
  </g>`;

export const ART = {
  pool: `<svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <defs><radialGradient id="felt" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#2fae63"/><stop offset="1" stop-color="#0c5a2c"/></radialGradient>
    <linearGradient id="wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7a4520"/><stop offset="1" stop-color="#3b1d0a"/></linearGradient>
    <linearGradient id="cue" x1="0" x2="1"><stop offset="0" stop-color="#2a160a"/><stop offset=".7" stop-color="#d9a868"/><stop offset=".97" stop-color="#f5e6c8"/><stop offset="1" stop-color="#3a7bd5"/></linearGradient></defs>
    <rect width="300" height="160" fill="url(#wood)"/><rect x="14" y="14" width="272" height="132" rx="6" fill="url(#felt)"/>
    <circle cx="16" cy="16" r="9" fill="#050505"/><circle cx="284" cy="16" r="9" fill="#050505"/><circle cx="16" cy="144" r="9" fill="#050505"/><circle cx="284" cy="144" r="9" fill="#050505"/><circle cx="150" cy="12" r="8" fill="#050505"/><circle cx="150" cy="148" r="8" fill="#050505"/>
    ${ball(196, 80, 11, '#f2c418', 1)}${ball(215, 69, 11, '#1d4fd0', 10, 1)}${ball(215, 91, 11, '#d92b2b', 3)}${ball(234, 58, 11, '#6b2bb0', 12, 1)}${ball(234, 80, 11, '#111', 8)}${ball(234, 102, 11, '#e8661c', 5)}
    <circle cx="96" cy="80" r="11" fill="#f8f5ec"/><circle cx="92" cy="76" r="3.5" fill="#fff" opacity=".7"/>
    <line x1="107" y1="80" x2="185" y2="80" stroke="#fff" stroke-width="1.4" stroke-dasharray="4 4" opacity=".8"/>
    <rect x="-40" y="77" width="128" height="6" rx="3" fill="url(#cue)" transform="rotate(-4 88 80)"/>
  </svg>`,
  basketball: `<svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a3d"/><stop offset="1" stop-color="#c4410e"/></linearGradient>
    <radialGradient id="bb" cx=".35" cy=".3"><stop offset="0" stop-color="#ffa65a"/><stop offset="1" stop-color="#c2500f"/></radialGradient></defs>
    <rect width="300" height="160" fill="url(#bk)"/>
    <rect x="95" y="14" width="110" height="74" rx="6" fill="#fff" opacity=".95"/><rect x="128" y="40" width="44" height="32" fill="none" stroke="#e8461f" stroke-width="4"/>
    <ellipse cx="150" cy="86" rx="26" ry="6" fill="none" stroke="#ff3d14" stroke-width="5"/>
    <path d="M126 88 L134 118 M142 90 L144 120 M158 90 L156 120 M174 88 L166 118 M130 102 L170 102" stroke="#fff" stroke-width="2" opacity=".85"/>
    <circle cx="232" cy="118" r="30" fill="url(#bb)"/><path d="M202 118 h60 M232 88 v60 M210 97 q22 21 0 42 M254 97 q-22 21 0 42" stroke="#3a1a06" stroke-width="2.4" fill="none"/>
  </svg>`,
  bowling: `<svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="lane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c58f"/><stop offset="1" stop-color="#b9853f"/></linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3460ff"/><stop offset="1" stop-color="#7fb2ff"/></linearGradient>
    <radialGradient id="bowl" cx=".35" cy=".3"><stop offset="0" stop-color="#6b8cff"/><stop offset="1" stop-color="#1a2a8a"/></radialGradient></defs>
    <rect width="300" height="160" fill="url(#sky)"/><path d="M120 40 L180 40 L270 160 L30 160 Z" fill="url(#lane)"/>
    <path d="M150 40 L150 160" stroke="#8a5a20" stroke-width=".6" opacity=".5"/>
    ${[[150, 46], [141, 50], [159, 50], [132, 54], [150, 54], [168, 54], [123, 58], [141, 58], [159, 58], [177, 58]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 -14 C4 -14 4 -9 3 -6 C6 -2 6 4 4 8 L-4 8 C-6 4 -6 -2 -3 -6 C-4 -9 -4 -14 0 -14Z" fill="#fff"/><rect x="-3" y="-9" width="6" height="1.6" fill="#e33"/></g>`).join('')}
    <circle cx="150" cy="128" r="26" fill="url(#bowl)"/><circle cx="143" cy="118" r="3" fill="#0b1240"/><circle cx="153" cy="116" r="3" fill="#0b1240"/><circle cx="149" cy="127" r="3.4" fill="#0b1240"/>
  </svg>`,
  imposter: `<svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="imp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b5c"/><stop offset="1" stop-color="#7a0b2e"/></linearGradient></defs>
    <rect width="300" height="160" fill="url(#imp)"/>
    ${[40, 95, 205, 260].map((x) => `<g transform="translate(${x} 70)" fill="#fff" opacity=".92"><circle r="17" cy="-4"/><path d="M-27 52 C-27 22 27 22 27 52Z"/></g>`).join('')}
    <g transform="translate(150 66)"><circle r="22" cy="-4" fill="#14060c"/><path d="M-34 60 C-34 22 34 22 34 60Z" fill="#14060c"/><text y="4" font-family="Inter" font-weight="900" font-size="28" text-anchor="middle" fill="#ff3b5c">?</text></g>
  </svg>`,
  escape: `<div style="position:absolute;inset:0;background:url(/assets/horror/scene_74.webp) center 30%/cover;filter:contrast(1.2) saturate(.8)"></div>
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.75))"></div>
    <div style="position:absolute;left:14px;bottom:10px;font-family:Creepster,serif;font-size:30px;color:#c40d0d;text-shadow:0 0 12px #000,0 2px 0 #300">GET OUT</div>`,
  connect4: `<svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <rect width="300" height="160" fill="#162a7a"/><rect x="45" y="16" width="210" height="150" rx="14" fill="#2453e6"/>
    ${Array.from({ length: 28 }, (_, i) => { const c = i % 7, r = Math.floor(i / 7); const f = [[3, 6], [2, 5], [3, 5], [4, 6], [2, 6], [4, 5], [3, 4], [5, 6]]; const k = f.findIndex(([cc, rr]) => cc === c && rr === r + 3); const col = k < 0 ? '#0d1a52' : k % 2 ? '#ffcc2e' : '#ff3d4f'; return `<circle cx="${66 + c * 28}" cy="${36 + r * 30}" r="11" fill="${col}"/>`; }).join('')}
    <circle cx="150" cy="4" r="12" fill="#ffcc2e"/>
  </svg>`,
  tictactoe: `<svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="tt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#3b1a8a"/></linearGradient></defs>
    <rect width="300" height="160" fill="url(#tt)"/>
    <g stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"><path d="M127 22 V138 M173 22 V138 M92 60 H208 M92 100 H208"/></g>
    <g stroke="#ff6b9a" stroke-width="9" stroke-linecap="round"><path d="M98 28 l20 22 M118 28 l-20 22 M144 108 l20 22 M164 108 l-20 22"/></g>
    <g stroke="#5ee7ff" stroke-width="8" fill="none"><circle cx="190" cy="40" r="11"/><circle cx="150" cy="80" r="11"/></g>
  </svg>`,
  hangman: `<svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#0b4f63"/></linearGradient></defs>
    <rect width="300" height="160" fill="url(#hg)"/>
    <g stroke="#f7f1de" stroke-width="6" stroke-linecap="round" fill="none"><path d="M40 146 H120 M70 146 V22 H140 V40"/></g>
    <g stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"><circle cx="140" cy="54" r="13"/><path d="M140 67 V100 M140 76 l-14 12 M140 76 l14 12"/></g>
    <g font-family="Inter" font-weight="900" font-size="20" fill="#fff"><text x="172" y="120">P _ R _ O R</text></g>
  </svg>`,
};
