// Kia Quiz Race — bits shared by the phone, TV and admin pages (no three.js here).
export const ROSTER = [
  { id: 'golf', name: 'Volkswagen Golf GTI', short: 'Golf GTI', cls: 'Hot hatch' },
  { id: 'eclipse', name: 'Mitsubishi Eclipse GT', short: 'Eclipse GT', cls: 'Sport coupe' },
  { id: 'rx7', name: 'Mazda RX-7', short: 'RX-7', cls: 'Rotary' },
  { id: 's2000', name: 'Honda S2000', short: 'S2000', cls: 'Roadster' },
  { id: 'sti', name: 'Subaru WRX STI', short: 'WRX STI', cls: 'Rally' },
  { id: 'elise', name: 'Lotus Elise 111R', short: 'Elise', cls: 'Lightweight' },
  { id: 'sl65', name: 'Mercedes SL65 AMG', short: 'SL65 AMG', cls: 'V12 GT' },
  { id: 'z06', name: 'Corvette Z06', short: 'Corvette Z06', cls: 'V8 muscle' },
  { id: 'db9', name: 'Aston Martin DB9', short: 'DB9', cls: 'V12 GT' },
  { id: 'viper', name: 'Dodge Viper SRT-10', short: 'Viper', cls: 'V10 brute' },
];
export const EMOJIS = ['😎', '🔥', '🚀', '⚡', '🦊', '🐯', '🦁', '🐺', '🦅', '🐉', '👑', '💎', '🤖', '👽', '🥷', '🦈', '🐍', '🦄', '🍀', '🎯', '💥', '🌶️', '🏆', '😈'];
export const PAINTS = [0xc8202a, 0xff2bd6, 0x19e6ff, 0x1c3f8c, 0xf2c418, 0x7ac943, 0xe86a1a, 0x5a2a8c, 0xe8e6e0, 0x101114, 0x8c9096, 0x1f8a5a];
export const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
export const fmtT = (ms) => { if (ms == null) return '–'; const t = Math.max(0, ms) / 1000, m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(1).padStart(4, '0')}`; };
export const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
