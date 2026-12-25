'use strict';
/* The pictures of Hanzi Country: ink silhouettes in mist, with the day's characters standing in for the things they name. */
const MOOD = { // sky top, middle, bottom, ink, the characters, mist, small lights
  rain: ['#0d1715', '#2b3e38', '#8ba297', '#08100d', '#f1e6c4', '#b9c8bf', '#f2c46b'],
  dim: ['#56655d', '#95a39b', '#cdd6cf', '#27352e', '#121c17', '#dde4de', '#f2c46b'],
  store: ['#121a17', '#2b3a34', '#5a6e65', '#070d0a', '#f6ecd2', '#8da397', '#f2c46b'],
  dawn: ['#bcd3c4', '#e4ece2', '#f8efdd', '#31463b', '#16211b', '#fbfaf4', '#d98a3d'],
  day: ['#bcd8c8', '#e2eee5', '#f6f8f5', '#2f463b', '#16211b', '#ffffff', '#c5352c'],
  mist: ['#cfdad2', '#e6ece7', '#f6f8f5', '#50645a', '#16211b', '#ffffff', '#c5352c'],
  dusk: ['#262c49', '#74627f', '#e6b999', '#1a1b2b', '#fff0cf', '#e9d3cb', '#ffcf7a'],
  night: ['#081019', '#152739', '#436170', '#050a10', '#ffeec4', '#8ea7b1', '#ffcf7a'],
  snow: ['#a8bac6', '#d5e0e6', '#f8fbfc', '#3a4c57', '#1b262d', '#ffffff', '#ffcf7a'],
  clear: ['#6fb1c4', '#bfe0e4', '#f3f8f3', '#2b4b4a', '#12221f', '#ffffff', '#c5352c'],
  lantern: ['#150d1d', '#41253a', '#a9573f', '#0e0813', '#ffe6b0', '#d79a78', '#ffb347'],
  clock: ['#a9d0c4', '#dcece2', '#f8f5e6', '#2c463c', '#14211b', '#ffffff', '#c5352c'],
  wind: ['#94bcb2', '#d3e4da', '#f2f5ec', '#2c473e', '#14211b', '#ffffff', '#c5352c'],
  sunset: ['#4a3557', '#c0685c', '#f8cf95', '#2a1a2b', '#27121b', '#fbe3c3', '#ffe2a0']
};
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const house = (x, y, w, h, o = 1, lit = '') => `<g opacity="${o}"><path d="M${x} ${y}v${-h * .56}h${w}v${h * .56}zM${x - w * .15} ${y - h * .5}q${w * .2} ${-h * .1} ${w * .27} ${-h * .5}h${w * .76}q${w * .07} ${h * .4} ${w * .27} ${h * .5}l${-w * .04} ${h * .06}h${-w * 1.22}z"/>${lit ? `<path fill="${lit}" d="M${x + w * .16} ${y - h * .36}h${w * .17}v${h * .2}h${-w * .17}zM${x + w * .62} ${y - h * .36}h${w * .17}v${h * .2}h${-w * .17}z"/>` : ''}</g>`;
const hill = (y, a, b, c, o) => `<path opacity="${o}" d="M-5 235V${y}Q60 ${y - a} 120 ${y - a * .3}T240 ${y - b * .5}T365 ${y - c}V235z"/>`;
const tuk = (x, y, s, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})"><path fill="#b3372c" d="M8 -14Q0 -14 -5 -24Q-6 -31 4 -33L12 -34L18 -52Q19 -57 26 -57H72Q80 -57 81 -50L84 -20Q84 -13 77 -13z"/><path fill="#0d1512" d="M21 -36L26 -51H44V-22H20Q17 -29 21 -36zM49 -51H74L76 -32H49z"/><path fill="#7d231b" d="M16 -54Q20 -61 28 -61H74Q83 -61 85 -53L85 -50H17z"/><circle cx="9" cy="-9" r="9" fill="#111"/><circle cx="9" cy="-9" r="3.500" fill="#8b9690"/><circle cx="67" cy="-9" r="9" fill="#111"/><circle cx="67" cy="-9" r="3.500" fill="#8b9690"/><circle cx="-3" cy="-27" r="3.600" fill="#ffe9a8"/></g>`;
const BG = {
  street: (m, r) => hill(178, 60, 34, 58, .16) + `<g opacity=".34">${[0, 1, 2, 3, 4, 5].map(i => house(6 + i * 60 + r() * 10, 188, 40 + r() * 10, 48 + r() * 24)).join('')}</g><g opacity=".78">${house(-24, 206, 62, 74, 1, m[6])}${house(316, 206, 70, 84, 1, m[6])}</g>`,
  road: m => hill(176, 44, 60, 26, .18) + `<g opacity=".4">${house(250, 184, 74, 50)}${house(20, 184, 40, 34)}</g><path opacity=".5" d="M150 184h40l110 51H20z"/><path fill="${m[5]}" opacity=".5" d="M168 190h4l4 9h-10zM163 206h14l8 16h-28z"/>`,
  room: m => `<path opacity=".2" d="M0 0h360v178H0z"/><path opacity=".45" d="M0 178h360v57H0z"/><path fill="${m[2]}" opacity=".85" d="M236 34h78v74h-78z"/><path fill="none" stroke="${m[3]}" stroke-width="4" d="M236 34h78v74h-78zM275 34v74M236 71h78"/><path opacity=".35" d="M0 170h360v8H0z"/>`,
  table: m => `<path opacity=".14" d="M0 0h360v235H0z"/><path fill="${m[2]}" opacity=".7" d="M128 18h104v64H128z"/><path fill="none" stroke="${m[3]}" stroke-width="3.500" d="M128 18h104v64H128zM163 18v64M197 18v64M128 50h104"/><path opacity=".85" d="M14 176h332l10 12H4z"/><path opacity=".6" d="M34 188h14v47H34zM312 188h14v47h-14z"/>`,
  steps: () => `<g opacity=".28">${house(8, 80, 70, 64)}${house(262, 226, 60, 66)}</g>` + [...Array(10)].map((_, i) => `<path opacity="${.36 + i * .05}" d="M${8 + i * 34} ${84 + i * 14}h40v160h-40z"/>`).join(''),
  sky: (m, r) => [...Array(26)].map(() => `<circle cx="${r() * 360}" cy="${r() * 120}" r="${.6 + r() * 1.3}" fill="${m === MOOD.snow ? '#fff' : m[6]}" opacity="${.25 + r() * .6}"/>`).join('') + hill(206, 30, 22, 34, .3) + `<g opacity=".8">${[0, 1, 2, 3, 4].map(i => house(4 + i * 76, 232, 46 + r() * 14, 34 + r() * 16, 1, m[6])).join('')}</g>`,
  clock: m => BG.street(m, rnd(5)) + `<g opacity=".9"><path d="M152 206V84h56v122zM142 88q14 -5 18 -32h40q4 27 18 32l-3 5h-70z"/></g><circle cx="180" cy="118" r="21" fill="${m[2]}"/><circle cx="180" cy="118" r="21" fill="none" stroke="${m[3]}" stroke-width="3"/>`,
  shelf: (m, r) => `<path opacity=".3" d="M0 0h360v235H0z"/>` + [70, 146, 222].map(y => `<path opacity=".9" d="M0 ${y}h360v7H0z"/>` + [...Array(13)].map((_, i) => `<path opacity="${.12 + r() * .16}" d="M${i * 28 + r() * 8} ${y}v${-26 - r() * 26}h${10 + r() * 10}V${y}z"/>`).join('')).join(''),
  hill: (m, r) => hill(140, 70, 20, 10, .14) + hill(196, 20, 70, 120, .34) + `<g opacity=".85">${house(268, 96, 62, 52, 1, m[6])}</g><path fill="none" stroke="${m[5]}" stroke-width="5" opacity=".5" stroke-linecap="round" d="M30 226Q130 214 170 186T292 100"/><g opacity=".5">${house(12, 214, 26, 24)}${house(48, 220, 22, 20)}${house(80, 212, 24, 22)}</g>`,
  tower: (m, r) => BG.street(m, rnd(9)) + `<path opacity=".92" d="M116 206V22h128v184z"/>` + [...Array(28)].map((_, i) => `<path fill="#f2c46b" opacity="${r() < .3 ? .7 : .1}" d="M${128 + (i % 7) * 16} ${36 + (i / 7 | 0) * 22}h9v11h-9z"/>`).join('')
};
const SLOT = { // x, bottom y, size
  street: [[62, 212, 74], [180, 214, 92], [298, 212, 74], [120, 150, 38], [240, 152, 38], [22, 128, 32], [338, 128, 32], [84, 82, 34], [180, 70, 38], [276, 84, 34]],
  road: [[72, 216, 84], [290, 216, 84], [180, 146, 42], [122, 162, 36], [238, 162, 36], [36, 126, 30], [326, 126, 30], [108, 88, 32], [252, 88, 32], [180, 74, 38]],
  room: [[52, 212, 76], [138, 214, 70], [222, 214, 70], [310, 212, 76], [40, 118, 40], [102, 100, 40], [166, 116, 40], [36, 58, 30], [116, 48, 30], [196, 56, 30]],
  table: [[40, 176, 58], [98, 176, 50], [152, 176, 50], [206, 176, 50], [260, 176, 50], [318, 176, 58], [46, 92, 42], [98, 66, 36], [264, 66, 36], [314, 92, 42]],
  steps: [...Array(10)].map((_, i) => [28 + i * 34, 86 + i * 14, 38]),
  sky: [[64, 92, 72], [294, 96, 72], [180, 82, 64], [122, 46, 30], [238, 48, 30], [28, 128, 30], [334, 132, 30], [104, 190, 48], [180, 196, 48], [256, 190, 48]],
  clock: [[52, 208, 72], [306, 208, 72], [262, 146, 40], [98, 146, 40], [24, 112, 34], [336, 112, 34], [180, 134, 32], [64, 72, 36], [180, 56, 36], [296, 72, 36]],
  shelf: [0, 1, 2, 3, 4].map(i => [40 + i * 70, 146, 58]).concat([0, 1, 2, 3, 4].map(i => [40 + i * 70, 222, 58])),
  hill: [[210, 176, 78], [120, 206, 62], [316, 216, 70], [52, 186, 40], [168, 116, 40], [250, 220, 38], [92, 130, 36], [48, 84, 36], [130, 66, 36], [222, 62, 36]],
  tower: [[56, 212, 72], [304, 212, 72], [180, 196, 60], [90, 146, 38], [270, 146, 38], [30, 112, 34], [330, 112, 34], [84, 74, 34], [276, 74, 34], [180, 92, 46]]
};
const inkPath = c => STROKES[c].strokes.map(d => `<path d="${d}"/>`).join('');
let sceneN = 0;
/* on(c) says whether a character has come out of the mist; all = draw hidden ones too so they can appear later */
function scene(ch, on, all) {
  const [kind, mood] = ch.s.split(' '), m = MOOD[mood], r = rnd(ch.k * 97 + 11), id = 'sc' + sceneN++, slots = SLOT[kind], n = Math.max(1, ch.o.length);
  const shown = [...ch.o].filter(on).length / n, fog = (x, y, rx, ry, o, k) => `<ellipse class="fog f${k}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id}f)" opacity="${o}"/>`;
  const rain = mood === 'rain' ? `<g stroke="${m[5]}" stroke-width="1" opacity=".35">${[...Array(46)].map(() => { const x = r() * 380, y = r() * 220; return `<path d="M${x} ${y}l-4 ${12 + r() * 8}"/>`; }).join('')}</g>` : '';
  const snow = mood === 'snow' ? [...Array(60)].map(() => `<circle cx="${r() * 360}" cy="${r() * 225}" r="${1 + r() * 2}" fill="#fff" opacity="${.5 + r() * .5}"/>`).join('') : '';
  const lamps = mood === 'lantern' ? `<path fill="none" stroke="${m[3]}" stroke-width="1.500" d="M0 26Q90 62 180 34T360 30"/>` + [30, 82, 136, 190, 244, 300, 346].map((x, i) => `<g transform="translate(${x} ${[40, 50, 48, 38, 36, 42, 38][i]})"><circle r="26" fill="url(#${id}l)"/><path fill="#d8432f" d="M-7 -6Q-10 0 -7 6H7Q10 0 7 -6z"/><path fill="${m[6]}" d="M-4 -8h8v2h-8zM-4 6h8v2h-8z"/></g>`).join('') : '';
  const car = { 0: tuk(196, 206, 1.05), 14: tuk(150, 214, .9), 25: tuk(146, 216, .82), 26: tuk(150, 218, .82), 33: tuk(142, 218, .95) }[ch.k] || '';
  const g = [...ch.o].map((c, i) => {
    const [x, y, z] = slots[i], k = on(c); if (!k && !all) return `<ellipse class="blob" cx="${x}" cy="${y - z * .46}" rx="${z * .52}" ry="${z * .46}" fill="url(#${id}b)"/>`;
    return `<g class="gl${k ? ' on' : ''}" data-c="${c}"><ellipse class="blob" cx="${x}" cy="${y - z * .46}" rx="${z * .52}" ry="${z * .46}" fill="url(#${id}b)"/><g class="ink"><g transform="translate(${x - z / 2} ${y - z * .121}) scale(${z / 1024} ${-z / 1024})" fill="${kind === 'tower' && (i === 2 || i === 9) ? '#f6ecd2' : m[4]}">${inkPath(c)}</g></g></g>`;
  }).join('');
  return `<svg class="scene" viewBox="0 0 360 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${m[0]}"/><stop offset=".55" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[2]}"/></linearGradient><radialGradient id="${id}f"><stop stop-color="${m[5]}" stop-opacity=".95"/><stop offset=".5" stop-color="${m[5]}" stop-opacity=".5"/><stop offset="1" stop-color="${m[5]}" stop-opacity="0"/></radialGradient><radialGradient id="${id}b"><stop stop-color="${m[5]}" stop-opacity=".9"/><stop offset="1" stop-color="${m[5]}" stop-opacity="0"/></radialGradient><radialGradient id="${id}l"><stop stop-color="${m[6]}" stop-opacity=".55"/><stop offset="1" stop-color="${m[6]}" stop-opacity="0"/></radialGradient></defs>
  <rect width="360" height="235" fill="url(#${id}s)"/><g fill="${m[3]}">${BG[kind](m, r)}</g>${lamps}${fog(70, 176, 170, 34, .9, 1)}${fog(300, 160, 170, 30, .8, 2)}${car}${g}${rain}${snow}<g class="veil" style="opacity:${1 - shown * .8}">${fog(180, 120, 260, 70, .8, 2)}${fog(40, 60, 190, 60, .6, 1)}${fog(330, 200, 190, 60, .9, 1)}</g></svg>`;
}
