// What time of year it is, for the shelf of pages.
// Days are whole day numbers, as dayOf gives them. No network and no clock of its own.

import { dayOf } from '../../js/today.js';

const DAY = 86_400_000;
const at = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
const yearOf = (day) => new Date(day * DAY).getUTCFullYear();
const num = (when) => (typeof when === 'number' ? when : dayOf(when));

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
/** The name said and shown for every `when` key. */
export const NAMES = {
  spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter',
  newyear: 'New Year', christmas: 'Christmas', lunar: 'Lunar New Year', valentine: "Valentine's Day", earthday: 'Earth Day',
  mothers: "Mother's Day", fathers: "Father's Day", school: 'Back to school',
  midautumn: 'Mid-Autumn Festival', halloween: 'Halloween', thanksgiving: 'Thanksgiving',
};
export const KEYS = Object.keys(NAMES);
export const nameOf = (key) => NAMES[key] ?? null;

// The moon calendar comes with the browser. If it is missing there is no date.
const scanned = new Map();
function moonDays(month, date, y) {
  if (!scanned.has(y)) {
    let days = [];
    try {
      const f = new Intl.DateTimeFormat('en-u-ca-chinese', { timeZone: 'UTC', month: 'numeric', day: 'numeric' });
      if (f.resolvedOptions().calendar === 'chinese') {
        for (let day = at(y, 1, 1); day < at(y + 1, 1, 1); day++) {
          const p = Object.fromEntries(f.formatToParts(day * DAY).map((x) => [x.type, x.value]));
          days.push([day, `${p.month} ${p.day}`]);
        }
      }
    } catch { days = []; }
    scanned.set(y, days);
  }
  return scanned.get(y).filter(([, md]) => md === `${month} ${date}`).map(([day]) => day);
}

// Mothering Sunday, in Britain and Ireland, is three weeks before Easter Sunday.
function motheringSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return at(y, Math.floor(n / 31), (n % 31) + 1) - 21;
}
/** The nth of a weekday in a month; Sunday is 0. */
function nth(y, m, weekday, n) {
  const first = at(y, m, 1);
  return first + ((weekday - new Date(first * DAY).getUTCDay() + 7) % 7) + 7 * (n - 1);
}

// Each spell is [first day, days shown before, days shown after, days it lasts].
const spell = (days, before, after, length = 1) => days.map((day) => [day, before, after, length]);
const RULES = {
  newyear: (y) => spell([at(y, 1, 1)], 6, 3),
  christmas: (y) => spell([at(y, 12, 25)], 24, 1),
  lunar: (y) => spell(moonDays(1, 1, y), 10, 5, 3),
  valentine: (y) => spell([at(y, 2, 14)], 10, 1),
  earthday: (y) => spell([at(y, 4, 22)], 7, 2),
  // Countries differ: Mothering Sunday, or the second Sunday of May.
  mothers: (y) => [...spell([motheringSunday(y)], 7, 1), ...spell([nth(y, 5, 0, 2)], 10, 3)],
  // The third Sunday of June in most places, the first of September in Australia and New Zealand.
  fathers: (y) => [...spell([nth(y, 6, 0, 3)], 10, 3), ...spell([nth(y, 9, 0, 1)], 7, 1)],
  school: (y) => spell([at(y, 9, 1)], 17, 12),
  midautumn: (y) => spell(moonDays(8, 15, y), 10, 2),
  halloween: (y) => spell([at(y, 10, 31)], 14, 1),
  // The United States in November, Canada in October.
  thanksgiving: (y) => [...spell([nth(y, 11, 4, 4)], 10, 3), ...spell([nth(y, 10, 1, 2)], 7, 1)],
};

const spellsAround = (key, day) => [-1, 0, 1].flatMap((n) => RULES[key]?.(yearOf(day) + n) ?? []);

/** The first days of a festival in a year, as day numbers: none, one or two. */
export const startsOf = (key, year) => (RULES[key]?.(year) ?? []).map(([day]) => day);

const SOUTH = /^(Australia\/|America\/Argentina\/|Pacific\/(Auckland|Chatham|Fiji|Noumea|Port_Moresby)|America\/(Buenos_Aires|Sao_Paulo|Montevideo|Santiago|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Maseru|Mbabane|Lusaka)|Indian\/(Antananarivo|Mauritius|Reunion))/;
/** Guessed from the time zone; nothing else about where anyone is gets looked at. */
export function southern(zone) {
  try { return SOUTH.test(zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { return false; }
}

const FLIPPED = { spring: 'autumn', summer: 'winter', autumn: 'spring', winter: 'summer' };
const seasonStart = (season, y) => at(y, 3 + 3 * SEASONS.indexOf(season), 1);
export function seasonOf(date = new Date(), { south = southern() } = {}) {
  const month = new Date(num(date) * DAY).getUTCMonth();
  const season = SEASONS[Math.floor((month + 10) / 3) % 4];
  return south ? FLIPPED[season] : season;
}

/** How many days away a key is: 0 while it is on. Of two equally far, the one coming is nearer. */
export function distance(key, date = new Date(), { south = southern() } = {}) {
  const today = num(date);
  if (SEASONS.includes(key)) {
    if (seasonOf(today, { south }) === key) return 0;
    const north = south ? FLIPPED[key] : key;
    return Math.min(...[-1, 0, 1].map((n) => {
      const off = today - seasonStart(north, yearOf(today) + n);
      return off < 0 ? -off : off - 90.5;
    }).filter((d) => d > 0));
  }
  return Math.min(Infinity, ...spellsAround(key, today).map(([day, , , length]) => {
    const off = today - day;
    return off < 0 ? -off : off < length ? 0 : off - length + 1.5;
  }));
}

/** The keys that belong to today: festivals close by, nearest first, then the season. */
export function nearby(date = new Date(), { spooky = true, south = southern() } = {}) {
  const today = num(date);
  const on = (key) => spellsAround(key, today)
    .some(([day, before, after, length]) => today >= day - before && today <= day + length - 1 + after);
  const festivals = KEYS.filter((k) => !SEASONS.includes(k) && (spooky || k !== 'halloween') && on(k))
    .map((k) => [k, distance(k, today)]).sort((a, b) => a[1] - b[1]).map(([k]) => k);
  return [...festivals, seasonOf(today, { south })];
}
