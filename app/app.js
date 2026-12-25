'use strict';
const DATA = HSK.chars, BY = Object.fromEntries(DATA.map((x, i) => (x.i = i, [x.c, x])));
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view'), tabs = $('#tabs'), sheet = $('#sheet');
const N = window.Native || null;               // set by the Android app
const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- saved state ---------- */
const KEY = 'hsk1char.v1';
const fresh = () => ({ st: {}, log: {}, today: null, novel: { read: {}, pos: {} }, set: { per: 10, list: 'all', py: true, en: false, auto: true, rate: 1, remind: '' } });
let S = fresh();
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.st) S = { ...S, ...o, set: { ...S.set, ...o.set } }; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
// st[char] = {b: box, d: day it is due}.  log[day] = {n: new learned, r: reviewed}
const day = () => { const t = new Date(); return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5); };
const GAPS = [1, 2, 4, 8, 16, 35, 70];
const list = () => S.set.list === 'exam' ? DATA.filter(x => x.l === 2026) : S.set.list === '2021' ? DATA.filter(x => !NEW25.includes(x.c)) : DATA;
const NEW25 = '亮以件便公千卖只可司喂士它宜市椅漂狗猫租苹超钟雪题'; // on the exam list but not in the 2021 standard
const learned = () => list().filter(x => S.st[x.c]);
const due = () => DATA.filter(x => S.st[x.c] && S.st[x.c].d <= day()).sort((a, b) => S.st[a.c].d - S.st[b.c].d);
const bump = (k, v = 1) => { const l = S.log[day()] ||= { n: 0, r: 0 }; l[k] += v; };
function todaySet() {
  const d = day(), T = S.today;
  if (!T || T.d !== d || T.list !== S.set.list || T.per !== S.set.per) {
    const kept = T && T.d === d ? T.cs.filter(c => S.st[c]) : [];
    const next = list().filter(x => !S.st[x.c]).slice(0, Math.max(0, S.set.per - kept.length)).map(x => x.c);
    S.today = { d, list: S.set.list, per: S.set.per, cs: [...kept, ...next] }; save();
  }
  return S.today.cs.map(c => BY[c]);
}
function streak() { let d = day(), n = 0; if (!S.log[d]) d--; while (S.log[d]) { n++; d--; } return n; }

/* ---------- sound ---------- */
let player;
function play(id) {
  if (N) return N.play(id, +S.set.rate);
  if (player) player.pause();
  player = new Audio('audio/' + id + '.mp3'); player.playbackRate = +S.set.rate; player.play().catch(() => { });
}

/* ---------- pieces ---------- */
const I = {
  play: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', pen: '<path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/>',
  today: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  all: '<rect x="4" y="4" width="16" height="16"/><path d="M12 4v16M4 12h16"/>',
  book: '<path d="M12 6.5C10 5 7 4.500 4 4.800V18c3-.3 6 .2 8 1.700 2-1.500 5-2 8-1.700V4.800c-3-.3-6 .2-8 1.700zM12 6.500V19.700"/>',
  set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
};
const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const glyph = c => `<svg viewBox="-70 -30 1164 1084" aria-hidden="true"><g transform="translate(0,900) scale(1,-1)">${STROKES[c].strokes.map(d => `<path class="g" d="${d}"/>`).join('')}</g></svg>`;
const tone = p => { const n = [/[āēīōūǖ]/, /[áéíóúǘ]/, /[ǎěǐǒǔǚ]/, /[àèìòùǜ]/].findIndex(r => r.test(p)); return n < 0 ? 5 : n + 1; };
const TONES = ['', '1st tone: high and level', '2nd tone: rising', '3rd tone: low, dipping', '4th tone: falling', 'neutral tone: short and light'];
const mark = (t, c) => esc(t).replaceAll(c, `<em>${c}</em>`);
const ruby = (toks, c, blank) => toks.map(([a, p]) => p
  ? `<span><i>${blank && a.includes(c) ? '&nbsp;' : esc(p)}</i><b lang="zh">${blank ? esc(a).replaceAll(c, '<u class="blank" style="text-decoration:none">&nbsp;</u>') : mark(a, c)}</b></span>`
  : `<span class="pn"><i></i><b lang="zh">${a}</b></span>`).join('');

function card(x, extra = '') {
  return `<div class="hero"><button class="sq pop" data-anim="${x.c}" aria-label="${x.c}, play stroke order"></button>
  <div><div class="py t${tone(x.p)}">${x.p}</div><p class="soft" style="font-size:13px">${TONES[tone(x.p)]}</p><p class="mean">${esc(x.m)}</p>
  <div class="row"><button class="ib play" data-play="${x.a}" aria-label="Hear ${x.c}">${icon('play')}</button><button class="ib play" data-write="${x.c}" aria-label="Practise writing ${x.c}">${icon('pen')}</button></div></div></div>
  <p class="hook"><b>Picture it.</b> ${esc(x.h)}</p>
  <h2>In words</h2>${x.w.map(w => `<button class="wordrow" data-play="${w[3]}"><span class="zh" lang="zh">${w[0]}</span><span class="d"><b>${esc(w[1])}</b><span>${esc(w[2])}</span></span>${icon('play')}</button>`).join('')}
  <h2>In use</h2><div class="${S.set.py ? '' : 'hidepy'}">${x.s.map(s => `<button class="sent" data-play="${s[2]}"><span class="ruby">${ruby(s[0], x.c)}<p>${esc(s[1])}</p></span>${icon('play')}</button>`).join('')}</div>${extra}`;
}
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function writer(el, c, o = {}) {
  el.innerHTML = ''; const size = el.clientWidth;
  return HanziWriter.create(el, c, { width: size, height: size, padding: size * .07, charDataLoader: k => STROKES[k], strokeColor: css('--ink'), outlineColor: css('--line'), highlightColor: css('--green'), drawingColor: css('--green'), drawingWidth: 26, strokeAnimationSpeed: 1.6, delayBetweenStrokes: 120, ...o });
}
function wire(root) {   // start stroke animation in cards
  root.querySelectorAll('[data-anim]').forEach(el => { const w = writer(el, el.dataset.anim); el.onclick = () => w.animateCharacter(); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) w.animateCharacter(); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play],[data-write],[data-open],[data-tab]'); if (!b) return;
  if (b.dataset.play) play(b.dataset.play);
  else if (b.dataset.write) openWrite(b.dataset.write);
  else if (b.dataset.open) openChar(b.dataset.open);
  else { tab = b.dataset.tab; render(); }
});

/* ---------- sheets on top of the page ---------- */
const stack = [];
function openSheet(draw) { stack.push(draw); sheet.hidden = false; draw(); sheet.scrollTop = 0; }
function closeSheet() { stack.pop(); if (stack.length) stack[stack.length - 1](); else { sheet.hidden = true; sheet.innerHTML = ''; } }
const head = t => `<div class="top"><button class="ib x" data-close aria-label="Close">${icon('x')}</button><b>${t}</b></div>`;
function fill(html) { sheet.innerHTML = `<div>${html}</div>`; $('[data-close]', sheet).onclick = closeSheet; }
function openChar(c) {
  const x = BY[c]; openSheet(() => { fill(head(`Character ${x.i + 1} of ${DATA.length}`) + card(x)); wire(sheet); });
  if (S.set.auto) play(x.a);
}
function openWrite(c) {
  const x = BY[c];
  openSheet(() => {
    fill(head(`Write ${x.p}, ${esc(x.m)}`) + `<div class="sq write"></div><p class="fb" id="wmsg" role="status">Trace the strokes in order.</p><div class="stack"><button class="btn go" id="again">Trace again</button><button class="btn" id="blind">Write from memory</button><button class="btn" id="show">Show stroke order</button></div>`);
    const box = $('.write', sheet), msg = $('#wmsg', sheet); let w;
    const start = blind => {
      msg.textContent = blind ? 'No outline this time. Write it from memory.' : 'Trace the strokes in order.';
      w = writer(box, c, { showCharacter: false, showOutline: !blind });
      w.quiz({ showHintAfterMisses: blind ? 2 : 1, onComplete: r => { play(x.a); msg.textContent = r.totalMistakes ? `Done, with ${r.totalMistakes} slip${r.totalMistakes > 1 ? 's' : ''}. Try once more.` : 'Every stroke right.'; } });
    };
    $('#again', sheet).onclick = () => start(false); $('#blind', sheet).onclick = () => start(true);
    $('#show', sheet).onclick = () => { w = writer(box, c); w.animateCharacter(); msg.textContent = `${STROKES[c].strokes.length} strokes.`; };
    start(false);
  });
}

/* ---------- tabs ---------- */
let tab = 'today', session = null;
function render() {
  if (session) return session.draw();
  tabs.hidden = false;
  tabs.innerHTML = [['today', 'Today'], ['book', 'Story'], ['all', 'Characters'], ['set', 'Settings']].map(([k, t]) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${icon(k)}${t}</button>`).join('');
  ({ today: drawToday, book: drawBook, all: drawAll, set: drawSet })[tab](); view.scrollTop = 0;
}
function drawToday() {
  const cs = todaySet(), left = cs.filter(x => !S.st[x.c]), rev = due(), L = list(), k = learned().length, per = S.set.per;
  const before = k - cs.filter(x => S.st[x.c]).length, n = Math.floor(before / per) + 1, total = Math.ceil(L.length / per);
  const nx = nextChapter(), begun = wasRead(0), pic = nx || CH[cs.length ? DAYOF[(left[0] || cs[cs.length - 1]).c] : CH.length - 1];
  const do_ = [];
  if (nx) do_.push([S.novel.pos[nx.k] ? `Keep reading: ${esc(nx.t)}` : nx.k ? `Read chapter ${nx.k}: ${esc(nx.t)}` : 'Start the story', () => openChapter(nx.k)]);
  if (rev.length) do_.push([`Review ${rev.length} character${rev.length > 1 ? 's' : ''}`, () => startReview(rev)]);
  if (left.length) do_.push([`${left.length < cs.length ? 'Continue: ' : 'Learn '}${left.length} new character${left.length > 1 ? 's' : ''}`, () => startLearn(left)]);
  else if (cs.length && k < L.length) do_.push([`Learn ${Math.min(per, L.length - k)} more today`, () => { S.today = { ...S.today, cs: L.filter(x => !S.st[x.c]).slice(0, per).map(x => x.c) }; save(); render(); }]);
  const h1 = !begun && !k ? 'Hanzi Country' : !cs.length ? `All ${L.length} characters learned` : left.length ? esc(HSK.themes[Math.floor(cs[0].i / 10)]) : 'Done for today';
  view.innerHTML = `<div class="ban">${scene(pic, x => !!S.st[x])}</div><p class="soft">${!begun && !k ? 'A novel you unlock by memorising characters' : cs.length ? `Day ${n} of ${total}` : 'Keep reviewing and they will stay with you'}</p><h1 class="ttl">${h1}</h1>
    ${!begun ? `<p class="blurb">${TITLE}</p>` : ''}<div class="stack">${do_.map(([t], i) => `<button class="btn ${i ? '' : 'go'}" data-do="${i}">${t}</button>`).join('')}</div>
    ${begun ? msgHtml() : ''}
    ${cs.length ? `<h2>${left.length ? 'Today’s characters' : 'Learned today'}</h2><div class="sheet10">${cs.map(x => `<button class="sq ${S.st[x.c] ? 'done' : ''}" data-open="${x.c}" aria-label="${x.c} ${x.p}">${glyph(x.c)}</button>`).join('')}</div>` : ''}
    <h2>Progress</h2><div class="bar" role="img" aria-label="${k} of ${L.length} learned"><i style="width:${k / L.length * 100}%"></i></div>
    <div class="stats"><div><b>${k}</b><span>of ${L.length} learned</span></div><div><b>${L.filter(x => S.st[x.c] && S.st[x.c].b >= 4).length}</b><span>well known</span></div><div><b>${streak()}</b><span>day${streak() === 1 ? '' : 's'} in a row</span></div></div>`;
  view.querySelectorAll('[data-do]').forEach(b => b.onclick = do_[+b.dataset.do][1]);
}
let find = '';
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function drawAll() {
  view.innerHTML = `<h1>Characters</h1><p class="soft" style="margin:4px 0 12px">Green squares are learned. Tap any character to open it.</p><input class="find" type="search" placeholder="Search pinyin, meaning or 汉字" aria-label="Search characters" value="${esc(find)}"><div id="res"></div>`;
  const inp = $('.find'), go = () => {
    find = inp.value; const q = plain(find.trim()), L = list();
    const hit = q ? L.filter(x => q.includes(x.c) || plain(x.p).startsWith(q) || plain(x.m).includes(q)) : L;
    const g = {}; hit.forEach(x => (g[Math.floor(x.i / 10)] ||= []).push(x));
    const cells = a => `<div class="grid">${a.map(x => `<button class="cell" data-open="${x.c}" aria-label="${x.c} ${x.p} ${esc(x.m)}"><span class="sq ${S.st[x.c] ? 'done' : ''}" style="display:block">${glyph(x.c)}</span><small>${x.p}</small></button>`).join('')}</div>`;
    $('#res').innerHTML = !hit.length ? '<p style="margin-top:20px">No match. Try pinyin without tone marks, like “hao”.</p>' : q ? '<div style="height:14px"></div>' + cells(hit) : Object.keys(g).map(k => `<h2>${esc(HSK.themes[k])}</h2>${cells(g[k])}`).join('');
  };
  inp.oninput = go; go();
}
function drawSet() {
  const s = S.set, opt = (v, cur, t) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`;
  view.innerHTML = `<h1>Settings</h1>
  <label class="field">New characters a day<select id="per">${[5, 10, 15, 20].map(n => opt(n, s.per, n)).join('')}</select></label>
  <label class="field">Character list<select id="list">${opt('all', s.list, 'Both lists (325)')}${opt('exam', s.list, '2026 exam syllabus (246)')}${opt('2021', s.list, '2021 standard (300)')}</select></label>
  <label class="field">Show pinyin<input type="checkbox" id="py" ${s.py ? 'checked' : ''}></label>
  <label class="field">Show English under the story<input type="checkbox" id="en" ${s.en ? 'checked' : ''}></label>
  <label class="field">Play sound automatically<input type="checkbox" id="auto" ${s.auto ? 'checked' : ''}></label>
  <label class="field">Audio speed<select id="rate">${opt(.75, s.rate, 'Slow')}${opt(1, s.rate, 'Normal')}</select></label>
  ${N ? `<label class="field">Daily reminder<input type="checkbox" id="rem" ${s.remind ? 'checked' : ''}></label>${s.remind ? `<label class="field">Remind me at<input type="time" id="rtime" value="${s.remind}"></label>` : ''}` : ''}
  <h2>Move your progress</h2><p class="soft">Copy this text to another phone and paste it into the same box there.</p>
  <textarea id="bk" rows="3" aria-label="Progress text" style="margin:10px 0" spellcheck="false">${esc(JSON.stringify(S))}</textarea>
  <div class="row"><button class="btn" id="copy">Copy</button><button class="btn" id="load">Load pasted text</button></div><p class="fb" id="bmsg" role="status"></p>
  <h2>Start over</h2><button class="btn" id="reset">Erase all progress</button>
  <h2>Good to know</h2><div class="credits"><p>The first 246 characters are the recognition list for HSK 1 in the 2026 exam syllabus. The other 79 are in Level 1 of the 2021 HSK 3.0 standard only.</p>
  <p>一 and 不 change tone before other words. The pinyin in words and sentences shows the tone you actually say.</p>
  <p>The “Picture it” lines are memory tricks, not the real history of the characters.</p>
  <p>The story and its pictures were made for this app with Claude. No native speaker has checked the Chinese yet.</p>
  <p>Single characters and many words are human recordings: Audio-CMN (CC BY-SA 4.0), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez. The other words, all sentences and everyone in the story use computer voices: Kokoro v1.1-zh (Apache 2.0).</p>
  <p>Stroke order: Make Me a Hanzi and Hanzi Writer, from fonts by Arphic Technology (Arphic Public License).</p></div>`;
  const set = (id, k, f) => { const el = $('#' + id); if (el) el.onchange = () => { s[k] = f(el); save(); if (k === 'remind') { remind(); render(); } }; };
  set('per', 'per', e => +e.value); set('list', 'list', e => e.value); set('py', 'py', e => e.checked); set('en', 'en', e => e.checked); set('auto', 'auto', e => e.checked); set('rate', 'rate', e => +e.value);
  set('rem', 'remind', e => e.checked ? '19:00' : ''); set('rtime', 'remind', e => e.value || '19:00');
  const bk = $('#bk'), msg = t => $('#bmsg').textContent = t;
  $('#copy').onclick = async () => { bk.value = JSON.stringify(S); if (N) N.copy(bk.value); else { bk.select(); try { await navigator.clipboard.writeText(bk.value); } catch (e) { document.execCommand('copy'); } } msg('Copied.'); };
  $('#load').onclick = () => {
    try { const o = JSON.parse(bk.value); if (!o.st || typeof o.st !== 'object') throw 0; const f = fresh(); S = { ...f, ...o, set: { ...f.set, ...o.set } }; for (const c in S.st) if (!BY[c]) delete S.st[c]; save(); remind(); msg(`Loaded. ${Object.keys(S.st).length} characters learned.`); }
    catch (e) { msg('That text is not a saved progress. Copy it again from the other phone.'); }
  };
  let sure = false; $('#reset').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Tap again to erase everything'; return; } const keep = S.set; S = { ...fresh(), set: keep }; save(); tab = 'today'; render(); };
}
function remind() { if (N) { const [h, m] = (S.set.remind || '0:0').split(':'); N.reminder(!!S.set.remind, +h, +m); } }

/* ---------- learning: 5 cards, a short quiz, 5 more, another quiz ---------- */
function begin(draw) { session = { draw }; tabs.hidden = true; draw(); }
function end() { session = null; render(); }
const top_ = f => `<div class="top"><button class="ib x" id="quit" aria-label="Stop and go back">${icon('x')}</button><div class="bar"><i style="width:${f * 100}%"></i></div></div>`;
function startLearn(cs) {
  const steps = []; for (let i = 0; i < cs.length; i += 5) { const g = cs.slice(i, i + 5); g.forEach(x => steps.push({ x })); steps.push({ quiz: g }); }
  let k = 0;
  const next = () => { k++; k >= steps.length ? finish() : go(); };
  const go = () => {
    const s = steps[k], f = k / steps.length;
    if (s.quiz) return quiz(s.quiz, f, 1 / steps.length, () => { s.quiz.forEach(x => { if (!S.st[x.c]) { S.st[x.c] = { b: 0, d: day() + 1 }; bump('n'); } }); save(); next(); });
    session.draw = () => {
      view.innerHTML = top_(f) + card(s.x) + `<div style="height:20px"></div><div class="foot">${k && !steps[k - 1].quiz ? '<button class="btn" id="back">Back</button>' : ''}<button class="btn go" id="next">${steps[k + 1].quiz ? 'Quick quiz' : 'Next'}</button></div>`;
      wire(view); view.scrollTop = 0; $('#quit').onclick = end; $('#next').onclick = next; if ($('#back')) $('#back').onclick = () => { k--; go(); };
    };
    session.draw(); if (S.set.auto) play(s.x.a);
  };
  const finish = () => {
    session.draw = () => {
      const nx = nextChapter(), got = cs.map(x => x.c).join('');
      view.innerHTML = `<div class="q"><h1>${cs.length} new characters learned</h1><p class="soft" style="margin-top:8px">You will see them again tomorrow, then at longer and longer gaps.</p></div>${wasRead(0) ? msgHtml({ fresh: got }) : `<div class="sheet10">${cs.map(x => `<div class="sq done">${glyph(x.c)}</div>`).join('')}</div>`}<div class="stack">${nx ? `<button class="btn go" id="readit">${nx.k ? `Read chapter ${nx.k}` : 'Start the story'}</button>` : ''}<button class="btn ${nx ? '' : 'go'}" id="done">${nx ? 'Later' : 'Finish'}</button></div>`;
      reveal(view); $('#done').onclick = end; if (nx) $('#readit').onclick = () => { end(); openChapter(nx.k); };
    }; session.draw();
  };
  begin(() => { }); go();
}
const glosses = x => x.m.toLowerCase().split(/[;,(]/).map(s => s.replace(/^\s*to /, '').trim()).filter(Boolean);
const TWINS = ['你您', '他她它', '二两', '块元', '看见', '会能可以', '里内', '不没', '是在有', '读看写', '吗吧呢'];
const alike = (a, b) => glosses(a).some(g => glosses(b).includes(g)) || TWINS.some(t => t.includes(a.c) && t.includes(b.c));
function options(x, pool, ok) { // three wrong answers, from today's set first
  const near = shuffle(pool.filter(y => y !== x && ok(y))), far = shuffle(DATA.slice(0, Math.max(40, x.i + 20)).filter(y => y !== x && !pool.includes(y) && ok(y)));
  return shuffle([x, ...[...near, ...far].slice(0, 3)]);
}
function quiz(cs, f0, span, done) {
  let q = [...shuffle(cs).map(x => ({ x, t: 'mean' })), ...shuffle(cs).map((x, i) => ({ x, t: i % 2 ? 'hear' : 'use' }))], total = q.length, right = 0;
  const ask = () => {
    if (!q.length) return done();
    const { x, t } = q[0], sent = x.s[Math.random() * 2 | 0]; let picked = null;
    const opts = options(x, cs, t === 'hear' ? y => plain(y.p) !== plain(x.p) || tone(y.p) !== tone(x.p) : t === 'use' ? y => !alike(x, y) && !sent[0].some(w => w[0].includes(y.c)) : y => !alike(x, y));
    const body = t === 'mean' ? `<p class="ask">What does this mean?</p><div class="sq">${glyph(x.c)}</div>`
      : t === 'hear' ? `<p class="ask">Which character do you hear?</p><button class="ib play" data-play="${x.a}" aria-label="Play again">${icon('play')}</button>`
        : `<p class="ask">Fill the gap</p><div class="ruby">${ruby(sent[0], x.c, true)}</div><p style="margin-top:10px">${esc(sent[1])}</p>`;
    session.draw = () => {
      view.innerHTML = top_(f0 + span * right / total) + `<div class="q">${body}</div><div class="opts ${t === 'mean' ? '' : 'han'}">${opts.map((o, i) => `<button class="btn" data-i="${i}" ${t === 'mean' ? '' : 'lang="zh"'}>${t === 'mean' ? esc(o.m) : o.c}</button>`).join('')}</div><p class="fb" role="status"></p>`;
      $('#quit').onclick = end; view.scrollTop = 0;
      const bs = [...view.querySelectorAll('.opts .btn')];
      bs.forEach(b => b.onclick = () => {
        if (picked) return; picked = opts[+b.dataset.i]; const ok = picked === x;
        bs[opts.indexOf(x)].classList.add('ok'); if (!ok) b.classList.add('no');
        play(t === 'use' ? sent[2] : x.a);
        $('.fb').innerHTML = `<b lang="zh">${x.c}</b> <b class="t${tone(x.p)}">${x.p}</b>, ${esc(x.m)}`;
        q.shift(); if (ok) right++; else q.splice(Math.min(2, q.length), 0, { x, t });
        view.insertAdjacentHTML('beforeend', `<div class="foot"><button class="btn go" id="next">${ok ? 'Next' : 'Got it, ask me again soon'}</button></div>`);
        $('#next').onclick = ask; $('#next').scrollIntoView({ block: 'end' });
      });
    };
    session.draw(); if (t === 'hear') play(x.a);
  };
  ask();
}

/* ---------- review: recall, reveal, grade ---------- */
function startReview(cs) {
  let q = shuffle(cs.slice(0, 60)), total = q.length, seen = 0; const missed = new Set();
  const ask = () => {
    if (!q.length) { save(); return end(); }
    const x = q[0], s = S.st[x.c]; let open = false;
    const grade = g => {
      q.shift();
      if (g === 0) { s.b = 0; s.d = day(); missed.add(x.c); q.splice(Math.min(4, q.length), 0, x); }
      else { if (g === 2 && !missed.has(x.c)) s.b = Math.min(s.b + 1, GAPS.length - 1); s.d = day() + GAPS[s.b]; seen++; bump('r'); }
      save(); ask();
    };
    session.draw = () => {
      if (!open) {
        view.innerHTML = top_(seen / total) + `<div class="q"><p class="ask">Say it aloud. What does it mean?</p><div class="sq" style="width:min(70vw,280px)">${glyph(x.c)}</div></div><div class="foot"><button class="btn go" id="show">Show answer</button></div>`;
        $('#show').onclick = () => { open = true; session.draw(); play(x.a); };
      } else {
        const up = GAPS[missed.has(x.c) ? s.b : Math.min(s.b + 1, GAPS.length - 1)], d = n => n === 1 ? 'tomorrow' : `in ${n} days`;
        view.innerHTML = top_(seen / total) + card(x) + `<div style="height:20px"></div><div class="foot"><button class="btn col" id="g0">Forgot<small>again now</small></button><button class="btn col" id="g1">Hard<small>${d(GAPS[s.b])}</small></button><button class="btn go col" id="g2">Knew it<small>${d(up)}</small></button></div>`;
        wire(view);[0, 1, 2].forEach(g => $('#g' + g).onclick = () => grade(g));
      }
      $('#quit').onclick = end; view.scrollTop = 0;
    }; session.draw();
  };
  begin(() => { }); ask();
}

/* ---------- called by Android ---------- */
window.appBack = () => { if (stack.length) closeSheet(); else if (R) closeReader(); else if (session) end(); else if (tab !== 'today') { tab = 'today'; render(); } else return false; return true; };
window.reminderDenied = () => { S.set.remind = ''; save(); if (tab === 'set' && !session) { render(); $('#bmsg').textContent = 'Reminders need permission to send notifications. You can allow it in your phone settings.'; } };
let shown = day();
document.addEventListener('visibilitychange', () => { if (!document.hidden && day() !== shown) { shown = day(); if (!session && !stack.length && !R) render(); } });
