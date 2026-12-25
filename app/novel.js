'use strict';
/* 我在汉字国: a novel written in the characters you know. What you haven't learned is mist, on the page and in your ears. */
const CH = STORY.ch, CAST = STORY.cast, PART1 = 25, HANZI = /[\u4e00-\u9fff]/, FREE = '斯里兰卡';
const DAYOF = Object.fromEntries(DATA.map((x, i) => [x.c, Math.floor(i / 10) + 1]));
const knows = c => !!S.st[c] || !HANZI.test(c);
const clear = (w, L) => { const n = CAST[L[0]].need; return n && !S.st[n] ? () => false : c => w === FREE || knows(c); };
const chars = L => L[1].filter(t => t[1]).flatMap(([a]) => [...a].map(c => clear(a, L)(c)));      // true = clear, one per spoken character
const isClear = L => chars(L).every(Boolean);
const MSG = CH[0].b.filter(Array.isArray), MSGC = MSG.flatMap(L => L[1].filter(t => t[1]).flatMap(t => [...t[0]]));
const lines = ch => ch.b.map(b => Array.isArray(b) ? b : b.r ? MSG[b.r - 1] : null).filter(Boolean);
const clarity = ch => { const a = lines(ch).flatMap(chars); return a.filter(Boolean).length / a.length; };
const need = k => { const d = DATA.slice((k - 1) * 10, k * 10), on = new Set(list().map(x => x.c)), mine = d.filter(x => on.has(x.c)); return k > PART1 || !mine.length ? d : mine; };
const isOpen = k => k === 0 || need(k).every(x => S.st[x.c]);
const wasRead = k => k in S.novel.read;
const nextChapter = () => CH.find(c => !wasRead(c.k) && isOpen(c.k));
const TITLE = 'My Tuk-Tuk Took a Wrong Turn Into a World Where Nothing Exists Until I Learn Its Character';

/* ---------- sound: a line plays as if under water wherever you don't know the character ---------- */
let AC, now, clips = {}, queue = 0;
const audio = () => { AC ||= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; };
function hush() { queue++; if (now) { try { now.stop(); } catch (e) { } now = null; } if (N) N.hush(); else if (player) player.pause(); }
async function murmur(id, ms, ok) {
  const ac = audio(), mine = queue, buf = clips[id] ||= await fetch('audio/' + id + '.mp3').then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a));
  const old = Object.keys(clips); if (old.length > 8) delete clips[old[0]];
  if (mine !== queue) return;
  const src = ac.createBufferSource(), f = [ac.createBiquadFilter(), ac.createBiquadFilter()], g = ac.createGain(), t0 = ac.currentTime + .04;
  src.buffer = buf; f.forEach(x => { x.type = 'lowpass'; x.Q.value = .4; x.frequency.value = ok[0] ? 11000 : 340; }); g.gain.value = ok[0] ? 1 : .8;
  const at = i => (ms.length > ok.length ? ms[i] / 1000 : buf.duration * i / ok.length) - .03;
  ok.forEach((o, i) => { if (!i || o === ok[i - 1]) return; const t = t0 + Math.max(0, at(i)); f.forEach(x => x.frequency.setTargetAtTime(o ? 11000 : 340, t, .016)); g.gain.setTargetAtTime(o ? 1 : .8, t, .02); });
  src.connect(f[0]).connect(f[1]).connect(g).connect(ac.destination); src.start(t0); now = src; console.log('murmur ok');
}
function speak(L) {
  if (!L[3]) return 0;
  hush(); const ok = chars(L), len = L[4].length ? L[4][L[4].length - 1] : 1500;
  if (ok.every(Boolean)) { play(L[3]); return len / S.set.rate; }
  murmur(L[3], L[4], ok).catch(e => { console.log('murmur failed: ' + e); }); return len;
}
function speakAll(Ls) { hush(); const mine = queue + 1; let i = 0; (function go() { if (i && mine + i - 1 !== queue) return; if (i < Ls.length) { const d = speak(Ls[i++]); setTimeout(go, d + 450); } })(); }
function chime() { // something became real
  if (!S.set.auto) return; try {
    const ac = audio(), t = ac.currentTime; [[587.3, .1, 1.4], [1174.7, .035, .8], [1760, .015, .5]].forEach(([f, v, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); });
  } catch (e) { }
}

/* ---------- text ---------- */
function reveal(root) { const es = [...root.querySelectorAll('.m.go')]; if (!es.length) return; setTimeout(() => { es.forEach((e, i) => setTimeout(() => e.classList.remove('m', 'go'), i * 90)); chime(); }, 380); }
function zline(L, fresh = '') { // fresh = characters that have only just come clear: drawn as mist first, then released
  const out = []; let pre = '';
  for (const [a, p] of L[1]) { if (p) { out.push([pre, a, p, '']); pre = ''; } else if (a === '“' || !out.length) pre += a; else out[out.length - 1][3] += a; }
  if (!out.length) return `<div class="zl"><span class="tk"><i></i><b lang="zh">${pre}</b></span></div>`;
  const some = out.some(t => [...t[1]].every(clear(t[1], L)));
  return `<div class="zl${some ? '' : ' nop'}">${out.map(([q, a, p, z]) => {
    const ok = clear(a, L), all = [...a].every(ok);
    return `<button class="tk${all ? '' : ' un'}" data-word="${a}" ${all ? '' : 'aria-label="unclear"'}><i>${all ? esc(p) : ''}</i><b lang="zh">${q}${[...a].map(c => ok(c) ? fresh.includes(c) ? `<s class="m go">${c}</s>` : c : `<s class="m">${c}</s>`).join('')}${z}</b></button>`;
  }).join('')}</div>`;
}
const nameOf = id => CAST[id].zh.find(z => [...z].every(knows));
function stamp(id, cls = '') {
  const k = CAST[id], nm = nameOf(id), c = k.c && knows(k.c) ? k.c : nm && nm[0], g = c || k.c;
  return `<span class="stamp ${cls}" style="--c:${c ? k.col : 'var(--soft)'}">${g ? `<span class="${c ? '' : 'm'}">${glyph(g)}</span>` : ''}</span>`;
}
function lineHtml(L, o = {}) {
  const nm = nameOf(L[0]), k = CAST[L[0]], ok = isClear(L), sign = L[0] === 'sign';
  return `<div class="ln${sign ? ' sign' : ''}${L[0] === 'wo' ? ' me' : ''}">${sign ? '' : `<button class="sb" data-say aria-label="Hear it again">${stamp(L[0])}</button>`}<div class="bd">${sign ? '' : `<p class="who">${nm ? `<b lang="zh">${nm}</b>` : k.en}</p>`}${zline(L, o.fresh)}${ok ? `<p class="en" ${S.set.en || o.en ? '' : 'hidden'}>${esc(L[2])}</p>${S.set.en || o.en ? '' : '<button class="tr" data-en>English</button>'}` : ''}</div>${sign ? '<button class="tr" data-say>Read it out</button>' : ''}</div>`;
}
const WORDCLIP = {}; DATA.forEach(x => { WORDCLIP[x.c] = x.a; x.w.forEach(w => WORDCLIP[w[0]] ||= w[3]); });
let tipT;
function tip(html) { let t = $('#tip'); if (!t) { t = document.createElement('div'); t.id = 'tip'; t.setAttribute('role', 'status'); document.body.append(t); } t.innerHTML = html; t.className = 'on'; clearTimeout(tipT); tipT = setTimeout(() => t.className = '', 3600); }
document.addEventListener('click', e => {
  const w = e.target.closest('[data-word]'); if (!w) return;
  const a = w.dataset.word, d = STORY.dict[a], un = w.classList.contains('un') ? [...a].filter(c => !knows(c)) : [];
  if (w.classList.contains('un')) return tip(un.length ? `Comes clear on day ${Math.max(...un.map(c => DAYOF[c]))}` : 'You can’t make out who is talking');
  tip(`<b lang="zh">${a}</b> <b>${esc(d[0])}</b> ${esc(d[1])}`); if (WORDCLIP[a]) { hush(); play(WORDCLIP[a]); }
});

/* ---------- her message ---------- */
const msgDone = () => MSGC.filter(knows).length;
function msgHtml(o = {}) {
  const n = msgDone(), all = n === MSGC.length;
  return `<section class="msg" aria-label="What she said"><div class="row between"><h2>What she said</h2><span class="soft">${n} of ${MSGC.length} clear</span></div>
  <div class="mt" lang="zh">${MSG.map(L => `<p>${L[1].map(([a, p]) => p ? [...a].map(c => knows(c) ? (o.fresh || '').includes(c) ? `<s class="m go">${c}</s>` : c : `<s class="m">${c}</s>`).join('') : a).join('')}</p>`).join('')}</div>
  <button class="btn" data-msg>${icon('play')}${all ? 'Listen' : 'Listen through the mist'}</button></section>`;
}
document.addEventListener('click', e => { if (e.target.closest('[data-msg]')) speakAll(MSG); });

/* ---------- reading a chapter ---------- */
const reader = $('#read');
let R = null;
function openChapter(k) {
  hush(); const ch = CH[k], again = wasRead(k); R = { ch, i: again ? ch.b.length : Math.min(S.novel.pos[k] || 0, ch.b.length), seen: new Set(), again };
  if (S.st['猫'] && k > 1 && k < 24) { S.novel.cat = 1; save(); }
  reader.hidden = false; reader.className = S.set.py ? '' : 'nopy'; reader.innerHTML = `<div class="rs">${scene(ch, () => false, true)}<button class="ib x" id="rx" aria-label="Close the chapter">${icon('x')}</button></div><div class="rt" id="rt" tabindex="-1"><header><p>${k ? 'Chapter ' + k : 'Prologue'}</p><h1>${esc(ch.t)}</h1></header></div><div class="rb"><button class="btn go" id="rn">Next</button></div>`;
  $('#rx').onclick = closeReader; $('#rn').onclick = advance;
  if (again) { ch.b.forEach(b => beat(b, true)); ending(true); $('#rt').scrollTop = 0; }
  else { const at = R.i; R.i = 0; while (R.i < at) beat(ch.b[R.i++], true); if (at) { note('Picking up where you stopped.'); $('#rt').scrollTop = 1e6; } advance(); }
}
function closeReader() { hush(); reader.hidden = true; reader.innerHTML = ''; R = null; render(); }
const put = html => { const d = document.createElement('div'); d.className = 'bt'; d.innerHTML = html; $('#rt').append(d); return d; };
const note = t => put(`<p class="nt">${esc(t)}</p>`);
function appear(s, how) { // characters step out of the mist in the picture as the story reaches them, except the ones you are about to write
  const wait = R.ch.b.slice(R.i).map(b => b.w).filter(Boolean);
  for (const c of s) if (!wait.includes(c) && R.ch.o.includes(c) && !R.seen.has(c) && S.st[c]) { R.seen.add(c); const g = $(`.gl[data-c="${c}"]`, reader); if (g) g.classList.add('on', ...(how ? [how] : [])); }
  $('.veil', reader).style.opacity = 1 - .85 * R.seen.size / Math.max(1, R.ch.o.length);
}
function advance() {
  const { ch } = R; hush();
  if (R.i >= ch.b.length) return ending();
  const b = ch.b[R.i++]; S.novel.pos[ch.k] = R.i - 1; save();
  const el = beat(b); if (el) { el.classList.add('in'); const t = $('#rt'); t.scrollTo({ top: t.scrollHeight, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
}
function beat(b, quiet) {
  if (typeof b === 'string') return put(`<p class="na">${esc(b)}</p>`);
  if (b.n) return note(b.n);
  if (b.w) return quiet ? (appear(b.w), put(`<div class="wrote"><span class="sq done">${glyph(b.w)}</span><p class="soft">${esc(b.p)}</p></div>`)) : castBeat(b);
  const L = b.r ? MSG[b.r - 1] : b, k = R.ch.k, today = b.r ? CH[k].o : '';
  const d = put(lineHtml(L, { fresh: quiet ? '' : today, en: b.r && k === PART1 })); d.classList.toggle('her', !!b.r); if (!quiet && today) reveal(d);
  appear(L[1].map(t => t[0]).join(''));
  $$('[data-say]', d).forEach(x => x.onclick = () => speak(L)); const t = $('[data-en]', d); if (t) t.onclick = () => { $('.en', d).hidden = false; t.remove(); };
  if (!quiet && S.set.auto) speak(L); return d;
}
const $$ = (s, r) => [...r.querySelectorAll(s)];
function castBeat(b) { // writing the character is the magic
  const x = BY[b.w], d = put(`<div class="cast"><p>${esc(b.p)}</p><div class="sq write"></div><button class="tr" id="auto">Let it write itself</button></div>`), rb = $('.rb', reader); rb.hidden = true;
  let w, done = false; const box = $('.write', d);
  const finish = () => { if (done) return; done = true; const a = $('#auto', d); if (a) a.remove(); box.classList.add('done'); appear(b.w, 'big'); chime(); setTimeout(() => { hush(); play(x.a); }, 260); setTimeout(() => { if (R) { rb.hidden = false; $('#rt').scrollTo({ top: 1e6, behavior: 'smooth' }); } }, 900); };
  w = writer(box, b.w, { showCharacter: false, showOutline: !b.m }); w.quiz({ showHintAfterMisses: b.m ? 3 : 1, onComplete: finish });
  $('#auto', d).onclick = () => { w.cancelQuiz(); w.animateCharacter({ onComplete: finish }); $('#auto', d).remove(); };
  return d;
}
function ending(again) {
  const k = R.ch.k, last = k === PART1 || k === CH.length - 1; appear(R.ch.o); if (!again) { S.novel.read[k] = day(); delete S.novel.pos[k]; save(); }
  const nx = nextChapter(), left = todaySet().filter(x => !S.st[x.c]).length;
  put(`<p class="fin">${k === PART1 ? 'End of part one' : last ? 'The end' : k ? `End of chapter ${k}` : left ? 'Your ten characters are waiting' : 'End of the prologue'}</p>${k === PART1 ? `<p class="nt">One word in this story is still in the mist. ${S.set.list === 'exam' ? 'Part two uses the 79 extra characters. Switch to both lists in Settings to find it.' : 'Keep going.'}</p>` : ''}${k && k < PART1 ? msgHtml() : ''}`).classList.add('in');
  $('.rb', reader).hidden = false; const b = $('#rn');
  if (!k && left) { b.textContent = `Learn ${left} characters`; b.onclick = () => { closeReader(); startLearn(todaySet().filter(x => !S.st[x.c])); }; }
  else if (nx && !again) { b.textContent = nx.k ? `Read chapter ${nx.k}` : 'Read the prologue'; b.onclick = () => openChapter(nx.k); }
  else { b.textContent = again ? 'Close' : last && k > PART1 ? 'Close the book' : [...'明天见'].every(knows) ? '明天见' : 'See you tomorrow'; b.onclick = closeReader; }
  if (!again) $('#rt').scrollTo({ top: 1e6, behavior: 'smooth' });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
document.addEventListener('keydown', e => { if (R && !stack.length && (e.key === 'ArrowDown' || e.key === 'ArrowRight') && !$('.rb', reader).hidden) { e.preventDefault(); $('#rn').click(); } });

/* ---------- the book tab ---------- */
const titleGlyphs = () => `<div class="tg" aria-label="我在汉字国">${[...'我在汉字国'].map(c => `<span class="${knows(c) ? '' : 'm'}">${glyph(c)}</span>`).join('')}</div>`;
function drawBook() {
  const nx = nextChapter(), cat = S.st['猫'] && !S.novel.cat && wasRead(2);
  view.innerHTML = `<div class="bk">${titleGlyphs()}<p>${TITLE}</p></div>${cat ? '<p class="nt">You can hear the cat now. It has been talking since chapter 2.</p>' : ''}
  ${S.set.list === '2021' ? '<p class="nt">Your character list leaves out 25 characters this story uses, so some of it will stay in the mist. Both lists together clear all of it.</p>' : ''}
  <div class="chs">${CH.map(c => {
    const o = isOpen(c.k), p = Math.floor(clarity(c) * 100), hd = c.k === PART1 + 1 ? '<h2>Part two</h2>' : '';
    if (!o) return hd + `<div class="cl"><b>Chapter ${c.k}</b><span>${c.k > PART1 && S.set.list === 'exam' ? 'Uses the 79 extra characters' : `Opens after day ${c.k}`}</span></div>`;
    return hd + `<button class="cc" data-ch="${c.k}"><span class="ci">${scene(c, x => !!S.st[x])}</span><span class="ct"><b>${c.k ? c.k + '. ' : ''}${esc(c.t)}</b><span>${wasRead(c.k) ? p === 100 ? 'All clear' : p + '% clear' : S.novel.pos[c.k] ? 'Keep reading' : c === nx ? 'New' : 'Not read yet'}</span></span></button>`;
  }).join('')}</div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b) openChapter(+b.dataset.ch); });

if (!N && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
render();
