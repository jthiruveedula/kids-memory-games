// Tool pictures. Each has its own outline, so no tool is told apart by colour alone.
// `currentColor` is the paint the child holds.
import { draw } from '../../js/engine/dom.js';

const INK = 'stroke="#2b2118" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const svg = body => `<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;

const ICONS = {
  bucket: `<path d="M12 26h36l-5 28H17z" fill="#fffef8" ${INK}/><path d="M14 36h32l-3 18H17z" fill="currentColor" ${INK}/><path d="M14 26a16 16 0 0 1 32 0" fill="none" ${INK}/><path d="M54 34c5 7 5 12 0 12s-5-5 0-12z" fill="currentColor" ${INK}/>`,
  star: `<path d="M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2z" fill="#ffc81a" ${INK}/>`,
  wash: `<path d="M8 40a24 17 0 0 0 48 0z" fill="#8fd3f2" ${INK}/><path d="M6 40h52" fill="none" ${INK}/><circle cx="24" cy="26" r="9" fill="#fffef8" ${INK}/><circle cx="41" cy="22" r="6" fill="#fffef8" ${INK}/><circle cx="30" cy="10" r="4" fill="#fffef8" ${INK}/>`,
  pastel: `<circle cx="32" cy="32" r="12" fill="#ffe08a" ${INK}/><path d="M32 6v7M32 51v7M6 32h7M51 32h7M14 14l5 5M45 45l5 5M50 14l-5 5M19 45l-5 5" fill="none" ${INK}/>`,
  earth: `<path d="M12 52C8 26 24 10 54 10c0 28-14 44-42 42z" fill="#8fbf5a" ${INK}/><path d="M12 52 38 26" fill="none" ${INK}/>`,
  night: `<path d="M42 8a25 25 0 1 0 14 34A21 21 0 0 1 42 8z" fill="#ffe08a" ${INK}/>`,
  party: `<path d="M12 58 24 22l20 20z" fill="#ff8fb1" ${INK}/><path d="M36 26c0-8 6-8 6-16M42 34c8 0 8-6 16-6" fill="none" ${INK}/><circle cx="54" cy="12" r="4" fill="#ffc81a" ${INK}/>`,
  glow: `<path d="M24 46h16v10H24z" fill="#cfd8e3" ${INK}/><path d="M24 46c0-8-9-10-9-22a17 17 0 0 1 34 0c0 12-9 14-9 22z" fill="#fff0a0" ${INK}/>`,
  crayon: `<path d="M24 24 32 6l8 18z" fill="currentColor" ${INK}/><path d="M20 24h24v34H20z" fill="currentColor" ${INK}/><path d="M20 34h24M20 48h24" fill="none" ${INK}/>`,
  marker: `<path d="M27 16V8l10-3v11z" fill="currentColor" ${INK}/><path d="M22 16h20v12H22z" fill="#fffef8" ${INK}/><path d="M18 28h28v30H18z" fill="currentColor" ${INK}/>`,
  water: `<path d="M29 6h6v26h-6z" fill="#fffef8" ${INK}/><path d="M25 32h14c4 12-2 18-7 26-5-8-11-14-7-26z" fill="currentColor" ${INK}/>`,
  pencil: `<path d="M26 20h12v38H26z" fill="currentColor" ${INK}/><path d="M26 20 32 5l6 15z" fill="#fffef8" ${INK}/><path d="M32 22v34" fill="none" ${INK}/>`,
  spray: `<path d="M22 28h22v30H22z" fill="currentColor" ${INK}/><path d="M27 18h12v10H27z" fill="#fffef8" ${INK}/><path d="M18 20h.1M11 14h.1M11 26h.1M5 20h.1M18 9h.1" fill="none" ${INK}/>`,
  rainbow: `<path d="M8 50a24 24 0 0 1 48 0" fill="none" stroke="#d9381e" stroke-width="7"/><path d="M15 50a17 17 0 0 1 34 0" fill="none" stroke="#ffc81a" stroke-width="7"/><path d="M22 50a10 10 0 0 1 20 0" fill="none" stroke="#1d5fc4" stroke-width="7"/>`,
  glitter: `<path d="M28 8l6 16 16 6-16 6-6 16-6-16-16-6 16-6z" fill="currentColor" ${INK}/><path d="M50 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fffef8" ${INK} stroke-width="3"/>`,
  eraser: `<path d="M10 40 34 14l20 18-22 24H22z" fill="#f7a9b8" ${INK}/><path d="M10 40l12 16h10l6-7-17-21z" fill="#fffef8" ${INK}/>`,
  mixer: `<circle cx="22" cy="26" r="16" fill="#ffc81a" ${INK}/><circle cx="42" cy="26" r="16" fill="#1d5fc4" ${INK}/><path d="M32 13.500a16 16 0 0 1 0 25 16 16 0 0 1 0-25z" fill="#43a852" ${INK}/><path d="M32 46v12M26 52h12" fill="none" ${INK}/>`,
  more: `<circle cx="14" cy="32" r="7" fill="#ffc81a" ${INK}/><circle cx="32" cy="32" r="7" fill="#ffc81a" ${INK}/><circle cx="50" cy="32" r="7" fill="#ffc81a" ${INK}/>`,
  frame: `<path d="M6 10h52v44H6z" fill="#c98a4b" ${INK}/><path d="M15 19h34v26H15z" fill="#fffef8" ${INK}/><path d="M17 43l10-13 8 8 5-5 7 10z" fill="#43a852" ${INK} stroke-width="3"/>`,
  left: `<path d="M42 10 18 32l24 22z" fill="#ffc81a" ${INK}/>`,
  right: `<path d="M22 10l24 22-24 22z" fill="#ffc81a" ${INK}/>`,
  back: `<path d="M20 14 8 27l12 13" fill="none" ${INK} stroke-width="7"/><path d="M10 27h26a15 15 0 0 1 0 30H24" fill="none" ${INK} stroke-width="7"/>`,
  forth: `<path d="M44 14l12 13-12 13" fill="none" ${INK} stroke-width="7"/><path d="M54 27H28a15 15 0 0 0 0 30h12" fill="none" ${INK} stroke-width="7"/>`,
  dice: `<rect x="8" y="8" width="48" height="48" rx="11" fill="#fffef8" ${INK}/><path d="M21 21h.1M43 21h.1M32 32h.1M21 43h.1M43 43h.1" fill="none" ${INK} stroke-width="9"/>`,
  again: `<path d="M50 20a22 22 0 1 0 4 16" fill="none" ${INK} stroke-width="6"/><path d="M52 6v15H37" fill="none" ${INK} stroke-width="6"/>`,
  paper: `<path d="M12 6h30l10 10v42H12z" fill="#fffef8" ${INK}/><path d="M42 6v10h10" fill="none" ${INK}/><path d="M32 26v18M23 35h18" fill="none" ${INK} stroke-width="5"/>`,
  pages: `<path d="M8 14h30v40H8z" fill="#fffef8" ${INK}/><path d="M20 8h34v42H20z" fill="#fffef8" ${INK}/><circle cx="37" cy="27" r="9" fill="#ffc81a" ${INK}/><path d="M37 36v10" fill="none" ${INK}/>`,
  box: `<path d="M8 28h48v28H8z" fill="#ffc81a" ${INK}/><path d="M14 28V16l4-7 4 7v12M28 28V16l4-7 4 7v12M42 28V16l4-7 4 7v12" fill="#fffef8" ${INK}/>`,
  wheel: `<circle cx="32" cy="32" r="25" fill="#fffef8" ${INK}/><path d="M32 32V7a25 25 0 0 1 21.700 12.500z" fill="#ffc81a"/><path d="M32 32l21.700-12.500a25 25 0 0 1 0 25z" fill="#43a852"/><path d="M32 32l21.700 12.500A25 25 0 0 1 32 57z" fill="#1d5fc4"/><path d="M32 32v25a25 25 0 0 1-21.700-12.500z" fill="#6d3fc0"/><path d="M32 32 10.300 44.500a25 25 0 0 1 0-25z" fill="#d9381e"/><path d="M32 32 10.300 19.500A25 25 0 0 1 32 7z" fill="#f59e0b"/><circle cx="32" cy="32" r="25" fill="none" ${INK}/>`,
  hand: `<path d="M23 34V12a5 5 0 0 1 10 0v16l15 4c4 1 5 4 4 8l-3 18H28L14 42c-3-5 3-9 7-5z" fill="#fffef8" ${INK}/>`,
  heart: `<path d="M32 54C6 36 10 14 22 14c6 0 10 6 10 6s4-6 10-6c12 0 16 22-10 40z" fill="currentColor" ${INK}/>`,
  up: `<path d="M10 42 32 18l22 24z" fill="#ffc81a" ${INK}/>`,
  down: `<path d="M10 22l22 24 22-24z" fill="#ffc81a" ${INK}/>`,
  plus: `<path d="M26 10h12v16h16v12H38v16H26V38H10V26h16z" fill="#ffc81a" ${INK}/>`,
  minus: `<path d="M10 26h44v12H10z" fill="#ffc81a" ${INK}/>`,
  swap: `<path d="M8 22h30V11l18 17-18 17V34H8z" transform="translate(0 -6) scale(1 .8)" fill="#ffc81a" ${INK}/><path d="M56 22H26V11L8 28l18 17V34h30z" transform="translate(0 22) scale(1 .8)" fill="#fffef8" ${INK}/>`,
  tuck: `<rect x="8" y="10" width="48" height="44" rx="6" fill="#fffef8" ${INK}/><path d="M8 40h48v8a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#ffc81a" ${INK}/><path d="M22 20l10 10 10-10" fill="none" ${INK}/>`,
  mirror: `<path d="M26 16L8 48h18z" fill="currentColor" ${INK}/><path d="M38 16l18 32H38z" fill="#fffef8" ${INK}/><path d="M32 6v52" fill="none" ${INK} stroke-dasharray="4 8"/>`,
  neon: `<path d="M14 50L44 20" fill="none" stroke="currentColor" stroke-width="20" stroke-linecap="round" opacity=".35"/><path d="M14 50L44 20" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/><path d="M14 50L44 20" fill="none" stroke="#fffef8" stroke-width="3" stroke-linecap="round"/><path d="M46 8v5M56 18h-5M53 11l-3 3" fill="none" ${INK}/>`,
  untuck: `<rect x="8" y="10" width="48" height="44" rx="6" fill="#fffef8" ${INK}/><path d="M8 40h48v8a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#ffc81a" ${INK}/><path d="M22 30l10-10 10 10" fill="none" ${INK}/>`,
  stamp: `<path d="M24 34c4-6-2-10-2-16a10 10 0 0 1 20 0c0 6-6 10-2 16z" fill="#ffc81a" ${INK}/><rect x="10" y="34" width="44" height="12" rx="4" fill="#fffef8" ${INK}/><path d="M14 55h36" fill="none" ${INK}/>`,
  signs: `<path d="M12 18l6-5v18M29 17q7-8 12 0 1 5-12 14h13M22 40q10-5 10 3 0 4-6 4 7 0 7 5 0 8-12 4M42 44l5 5 9-11" fill="none" ${INK}/>`,
  camera: `<rect x="6" y="18" width="52" height="36" rx="7" fill="#c5e9ff" ${INK}/><path d="M22 18l4-8h12l4 8" fill="#fff" ${INK}/><circle cx="32" cy="36" r="11" fill="#fff" ${INK}/>`,
  print: `<path d="M18 24V8h28v16" fill="#fffef8" ${INK}/><rect x="8" y="24" width="48" height="22" rx="6" fill="#ffc81a" ${INK}/><path d="M18 38h28v18H18z" fill="#fffef8" ${INK}/>`,
  save: `<path d="M8 38v14a5 5 0 0 0 5 5h38a5 5 0 0 0 5-5V38" fill="#ffc81a" ${INK}/><path d="M26 6h12v20h10L32 44 16 26h10z" fill="#8fd3f2" ${INK}/>`,
  share: `<path d="M20 32 44 16M20 32l24 16" fill="none" ${INK}/><circle cx="17" cy="32" r="10" fill="#ffc81a" ${INK}/><circle cx="47" cy="14" r="10" fill="#8fd3f2" ${INK}/><circle cx="47" cy="50" r="10" fill="#8fbf5a" ${INK}/>`,
  bulb: `<path d="M24 42c-1-7-10-10-10-20a18 18 0 0 1 36 0c0 10-9 13-10 20z" fill="#ffc81a" ${INK}/><path d="M24 50h16M27 58h10" fill="none" ${INK}/><path d="M26 22a7 7 0 0 1 7-7" fill="none" ${INK}/>`,
  full: `<rect x="6" y="6" width="52" height="52" rx="9" fill="#fffef8" ${INK}/><path d="M16 26V16h10M38 16h10v10M48 38v10H38M26 48H16V38" fill="none" ${INK}/>`,
};
export const ICON_NAMES = Object.keys(ICONS);
export const icon = (name, cls = 'ico') => draw(svg(ICONS[name]), cls);
