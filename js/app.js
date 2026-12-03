import { STROKES, PATHS, ADV, MODELS, SETS, VERB, WORDS, NAMES, NUMBER_LINES } from './data.js';
import * as store from './store.js';
import { WritingPad } from './pad.js';

export const APP_VERSION = '1.5.0'; // keep in step with VERSION in sw.js
const SOURCE_URL = 'https://arc.educationapps.vic.gov.au/learning/resource/80715/handwriting-fonts';
const app = document.getElementById('app');
const S = store.state;
let cleanup = [];
let deferredInstall = null;

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = app) => root.querySelector(sel);
const $$ = (sel, root = app) => Array.from(root.querySelectorAll(sel));
const model = () => MODELS[S.model] || MODELS.A;
const setOf = (ch) => (/[0-9]/.test(ch) ? 'num' : /[A-Z]/.test(ch) ? 'upper' : 'lower');
const allIn = (set) => SETS[set].groups.map((g) => g.letters).join('');
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const go = (hash) => { location.hash = hash; };
const letterHash = (ch) => '#/trace/' + encodeURIComponent(ch);

const I = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="#8A5A00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 010 7"/><path d="M18.5 5.5a9 9 0 010 13"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3l4 4L8 20l-5 1 1-5z"/><path d="M14 6l4 4"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  star: (fill) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="${fill}"/></svg>`,
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="#239B56" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z"/><path d="M4 19.5A2.5 2.5 0 006.5 22H20v-5"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>'
};

function toast(html, ms = 2600) {
  const old = document.querySelector('.toast'); if (old) old.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.innerHTML = html;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}

let voice = null;
// Text to speech in Australian English. Every utterance is tagged en-AU. A specific voice is only chosen
// when it is Australian (tablets write this as en-AU, en_AU or en-au); otherwise the voice is left to the
// tablet, so it picks its own Australian voice for the en-AU tag rather than being forced to another accent.
const isAU = (v) => /^en[-_]au$/i.test(v.lang);
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const au = speechSynthesis.getVoices().filter(isAU);
  voice = au.find((v) => v.localService) || au[0] || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pickVoice);
  else speechSynthesis.onvoiceschanged = pickVoice;
}
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-AU';
  if (voice) u.voice = voice;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

// Is an Australian voice installed? Voices load late on some tablets, so wait briefly for the list.
function voicesReady(ms = 1500) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve([]);
    const now = speechSynthesis.getVoices();
    if (now.length) return resolve(now);
    const t = setTimeout(() => resolve(speechSynthesis.getVoices()), ms);
    speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => { clearTimeout(t); resolve(speechSynthesis.getVoices()); }, { once: true });
  });
}
async function voiceStatus() {
  if (!('speechSynthesis' in window)) return { supported: false, found: false };
  const au = (await voicesReady()).filter(isAU);
  pickVoice();
  const v = au.find((x) => x.localService) || au[0];
  return { supported: true, found: !!v, name: v ? v.name.replace(/\s*\(.*\)$/, '') : '' };
}
function voiceSteps() {
  if (isIOS()) return `<ol class="steps"><li>Open the <b>Settings</b> app.</li><li>Go to <b>Accessibility → Spoken Content → Voices → English</b>.</li>
    <li>Choose an <b>English (Australia)</b> voice, such as <b>Karen</b> or <b>Lee</b>, and tap the download button.</li><li>Come back to VicWrite. It will use the new voice.</li></ol>`;
  if (/Android/i.test(navigator.userAgent)) return `<ol class="steps"><li>Open the <b>Settings</b> app and search for <b>Text-to-speech</b>.</li>
    <li>Choose <b>Google Speech Services</b> (or Speech Recognition and Synthesis) as the engine, then tap its settings.</li>
    <li>Tap <b>Install voice data</b> (or Languages), choose <b>English (Australia)</b> and download it.</li><li>Come back to VicWrite. It will use the new voice.</li></ol>`;
  return `<ol class="steps"><li>Open your device's speech or text-to-speech settings.</li><li>Add an <b>English (Australia)</b> voice.</li><li>Come back to VicWrite.</li></ol>`;
}
// Re-check after the grown-up returns from the Settings app.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  pickVoice();
  const v = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (v === '' || v === 'settings') voiceStatus().then((st) => { if (st.found && document.querySelector('[data-voice-tip]')) render(); });
});

let persistAsked = false;
function askPersistOnce() { if (!persistAsked) { persistAsked = true; store.requestPersist(); } }

function topbar({ back = '#/', title = '', sub = '', right = '' } = {}) {
  return `<header class="top">
    <a class="icon-btn" href="${back}" aria-label="Back">${I.back}</a>
    <img class="logo" src="img/logo-mark.png" alt="">
    <div class="titles"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>
    <div class="spacer"></div>${right}</header>`;
}

function stylusToggle() {
  return `<button type="button" class="btn" id="stylus" aria-pressed="${S.stylusOnly}">${I.pen} Stylus only <span class="switch"><span class="track"></span></span></button>`;
}
function bindStylusToggle() {
  const b = $('#stylus'); if (!b) return;
  b.addEventListener('click', () => {
    store.set('stylusOnly', !S.stylusOnly); b.setAttribute('aria-pressed', S.stylusOnly);
    toast(S.stylusOnly ? 'Only the stylus will write. Fingers and palms are ignored.' : 'Fingers can write too.');
  });
}

function toolbarPens() {
  return `<div class="swatches" role="group" aria-label="Pencil colour">
      ${[['Navy', '#1B2A5C'], ['Blue', '#2F55C6'], ['Red', '#D3263A']].map(([n, c], i) => `<button type="button" data-color="${c}" aria-label="${n}" aria-pressed="${i === 0}" style="background:${c}"></button>`).join('')}
    </div>
    <div class="swatches sizes" role="group" aria-label="Pencil size">
      ${[['Thin', 5, 8], ['Medium', 9, 12], ['Thick', 14, 17]].map(([n, w, d], i) => `<button type="button" data-size="${w}" aria-label="${n} pencil" aria-pressed="${i === 1}" style="width:46px;height:42px"><span style="width:${d}px;height:${d}px"></span></button>`).join('')}
    </div>
    <button type="button" class="btn" id="undo">${I.undo} Undo</button>
    <button type="button" class="btn" id="clear">Clear</button>`;
}
function bindPens(pen) {
  $$('[data-color]').forEach((b) => b.addEventListener('click', () => {
    pen.color = b.dataset.color; $$('[data-color]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));
  $$('[data-size]').forEach((b) => b.addEventListener('click', () => {
    pen.width = +b.dataset.size; $$('[data-size]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));
}

// ---------------------------------------------------------------- home
function viewHome() {
  const name = S.name ? esc(S.name) : '';
  const last = STROKES[S.last] ? S.last : 'a';
  const showInstall = !isStandalone();
  const families = [...SETS.lower.groups, ...SETS.upper.groups, ...SETS.num.groups];
  app.innerHTML = `
  <header class="top">
    <img class="logo" src="img/logo-mark.png" alt="" style="width:56px;height:51px">
    <span class="brand">VicWrite</span>
    <div class="spacer"></div>
    <span class="pill">${I.star('#F5B82E')} ${store.totalStars()} stars</span>
    <span class="pill">${I.cal} ${store.streak()} ${store.streak() === 1 ? 'day' : 'days'}</span>
    <button type="button" class="icon-btn" id="gear" aria-label="Settings for grown-ups">${I.gear}</button>
  </header>
  <main class="home">
    ${showInstall ? `<div class="banner" role="note"><div style="flex:1 1 380px"><b>Keep your progress safe:</b> add VicWrite to your Home Screen. ${isIOS() ? 'Tap the Share button, then <b>Add to Home Screen</b>.' : 'Use the browser menu, then <b>Install app</b> or <b>Add to Home screen</b>.'} Progress is saved only on this tablet.</div>${deferredInstall ? '<button type="button" class="btn primary" id="install">Install</button>' : ''}</div>` : ''}
    <div id="voicetip"></div>
    <section class="hero" aria-label="Keep practising">
      <div class="copy">
        <span class="eyebrow">Pick up where you left off</span>
        <h1>${name ? `Hello, <span class="vic">${name}</span>` : 'Hello!'}</h1>
        <p>Watch the letter, trace it, then write it on your own.</p>
        <div class="actions">
          <a class="btn primary" href="${letterHash(last)}">${I.play} Trace <span class="vic" style="font-size:30px;margin:-6px 0 0 2px">${esc(last)}</span></a>
          <a class="btn outline" href="#/write">Write words</a>
          <a class="btn outline" href="#/book">${I.book} My book</a>
        </div>
      </div>
      <a class="tile vic" href="${letterHash(last)}" aria-label="Trace ${esc(last)}">${esc(last)}</a>
    </section>
    <div class="section-title"><h2>Letters and numbers</h2><span>Tap any group to start. You can jump to any letter.</span></div>
    <div class="families">
      ${families.map((g) => {
        const L = g.letters.split(''); const done = L.filter(store.isDone).length;
        const next = L.find((c) => !store.isDone(c)) || L[0];
        return `<a class="family" href="${letterHash(next)}">
          <div class="row"><b>${g.name}</b><span>${done} of ${L.length}</span></div>
          <span class="letters vic">${L.join(' ')}</span>
          <div class="bar ${done === L.length ? 'done' : ''}"><i style="width:${Math.round(100 * done / L.length)}%"></i></div></a>`;
      }).join('')}
    </div>
  </main>`;
  if (S.readAloud && !S.voiceTipHidden) voiceStatus().then((st) => {
    const box = $('#voicetip'); if (!box || !st.supported || st.found) return;
    box.innerHTML = `<div class="banner" role="note" data-voice-tip><div style="flex:1 1 380px"><b>For grown-ups:</b> VicWrite reads instructions aloud, but this tablet has no Australian voice yet, so it may sound American or British.
      <details><summary>Show me how to add an Australian voice</summary>${voiceSteps()}</details></div>
      <button type="button" class="btn" id="voicetip-hide">Hide this</button></div>`;
    $('#voicetip-hide').addEventListener('click', () => { store.set('voiceTipHidden', true); box.innerHTML = ''; });
  });
  const inst = $('#install');
  if (inst) inst.addEventListener('click', async () => { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; render(); });
  $('#gear').addEventListener('click', async () => {
    if (await adultGate({ action: 'open settings' })) { sessionStorage.setItem('vicwrite.adult', '1'); go('#/settings'); }
  });
}

// Grown-up check (a "parental gate"): a times-table sum typed on a number pad.
// Works with a quick tap, so there is no long press for the tablet to turn into a text-selection menu.
function adultGate({ action = 'continue', lead = '' } = {}) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    const pick = () => { const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7); return { a, b, ans: String(a * b) }; };
    let q = pick(), typed = '';
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = `<div class="sheet gate-sheet" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div class="sheet-head"><div class="titles"><b id="gate-title">For grown-ups</b><span>Answer the sum to ${esc(action)}</span></div>
        <div class="spacer"></div><button type="button" class="btn" data-act="cancel">Cancel</button></div>
      ${lead ? `<p class="gate-lead">${lead}</p>` : ''}
      <p class="gate-q"><span class="sr" id="gate-say"></span><span aria-hidden="true" id="gate-sum"></span> = <span class="gate-ans" id="gate-ans" aria-live="polite">?</span></p>
      <p class="gate-msg" id="gate-msg" aria-live="assertive"></p>
      <div class="keypad" role="group" aria-label="Number pad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-d="${n}">${n}</button>`).join('')}
        <button type="button" data-act="del" aria-label="Delete">⌫</button><button type="button" data-d="0">0</button><span></span>
      </div></div>`;
    document.body.appendChild(wrap);
    const $g = (sel) => wrap.querySelector(sel);
    const showQ = () => { $g('#gate-sum').textContent = `${q.a} × ${q.b}`; $g('#gate-say').textContent = `What is ${q.a} times ${q.b}?`; };
    const showA = () => { $g('#gate-ans').textContent = typed || '?'; };
    const done = (ok) => { wrap.remove(); document.removeEventListener('keydown', onKey); if (prevFocus && prevFocus.focus) prevFocus.focus(); resolve(ok); };
    const type = (d) => {
      if (typed.length >= q.ans.length) return;
      typed += d; showA();
      if (typed.length < q.ans.length) return;
      if (typed === q.ans) { done(true); return; }
      const sheet = $g('.sheet'); sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake');
      $g('#gate-msg').textContent = 'Not quite. Try this one.';
      setTimeout(() => { if (!wrap.isConnected) return; q = pick(); typed = ''; showQ(); showA(); }, 700);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') done(false);
      else if (/^[0-9]$/.test(e.key)) type(e.key);
      else if (e.key === 'Backspace') { typed = typed.slice(0, -1); showA(); }
    };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('contextmenu', (e) => e.preventDefault());
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.act === 'cancel') done(false);
      else if (b.dataset.act === 'del') { typed = typed.slice(0, -1); showA(); }
      else if (b.dataset.d) type(b.dataset.d);
    });
    showQ(); showA();
    $g('[data-d="1"]').focus();
  });
}

// ---------------------------------------------------------------- trace
const W = 900, H = 420, K = 0.3, BASE = 270;
const VEC = { down: [0, 1], right: [1, 0], left: [-1, 0], dl: [-0.707, 0.707], dr: [0.707, 0.707], ur: [0.707, -0.707] };
const NUMOFF = [[-26, -10], [12, -14], [12, 24], [-26, 24]];

function strokesFor(ch, left) {
  return STROKES[ch].map((s) => (left && s[5] ? [s[2], s[3], s[0], s[1], s[4] === 'right' ? 'left' : 'right'] : s));
}
function layout(ch) {
  const gw = ADV[ch] * K, box = Math.max(220, gw + 50), n = Math.max(2, Math.floor(880 / box));
  const ghosts = Math.min(2, n - 1), centers = [];
  for (let i = 0; i <= ghosts; i++) centers.push(10 + box / 2 + i * box);
  const used = 10 + box * (ghosts + 1);
  return { centers, box, seps: centers.map((c) => c + box / 2).filter((x) => x < 880), turn: W - used >= 150 ? (used + W) / 2 : null };
}
function arrowPath(x, y, dir) {
  if (dir === 'dot') return '';
  if (dir === 'ccw') return `M${x - 12} ${y - 22} q -24 -10 -46 4 m 0 0 l 4 -13 m -4 13 l 13 1`;
  if (dir === 'cw') return `M${x + 12} ${y - 22} q 24 -10 46 4 m 0 0 l -4 -13 m 4 13 l -13 1`;
  const v = VEC[dir]; let px = -v[1], py = v[0];
  if (py > 0.1 || (Math.abs(py) < 0.1 && px > 0)) { px = -px; py = -py; }
  const bx = x + px * 20, by = y + py * 20, x1 = bx + v[0] * 6, y1 = by + v[1] * 6, x2 = bx + v[0] * 44, y2 = by + v[1] * 44;
  const c = Math.cos(2.6), s = Math.sin(2.6);
  return `M${x1} ${y1} L${x2} ${y2} l ${(v[0] * c - v[1] * s) * 10} ${(v[0] * s + v[1] * c) * 10} M${x2} ${y2} l ${(v[0] * c + v[1] * s) * 10} ${(-v[0] * s + v[1] * c) * 10}`;
}
function instruction(st) {
  const first = 'Start at green dot 1 and ' + VERB[st[0][4]] + (st[0][4] === 'dot' ? '.' : ' to the red dot.');
  if (st.length === 1) return first;
  const rest = st.slice(1).map((s) => s[4]);
  if (st.length === 2) return first + ' Then for stroke 2, ' + VERB[rest[0]] + '.';
  if (rest.every((d) => d === rest[0])) return first + ' Then for strokes 2 to ' + st.length + ', ' + VERB[rest[0]] + ' each time.';
  return first + ' Then ' + rest.map((d, i) => 'stroke ' + (i + 2) + ': ' + VERB[d]).join('; ') + '.';
}
function lines(w, rows) {
  const m = model();
  return rows.map(({ base, xh }) => {
    const solid = `<line x1="0" x2="${w}" y1="${base}" y2="${base}" stroke="#7FA2DC" stroke-width="3"/>`;
    if (!m.thirds) return solid;
    return [base - 2 * xh, base - xh, base + xh].map((y) => `<line x1="0" x2="${w}" y1="${y}" y2="${y}" stroke="#A9C1E8" stroke-width="2" stroke-dasharray="8 8"/>`).join('') + solid;
  }).join('');
}

function boardSVG(ch) {
  const m = model(), st = strokesFor(ch, m.left), lay = layout(ch), c0 = lay.centers[0];
  const X = (u, cx) => cx + (u - ADV[ch] / 2) * K, Y = (v) => BASE - v * K;
  const t = esc(ch);
  let g = lines(W, [{ base: BASE, xh: 120 }]);
  g += lay.seps.map((x) => `<line x1="${x}" x2="${x}" y1="20" y2="400" stroke="#F1EBDD" stroke-width="2"/>`).join('');
  g += `<text class="model" x="${c0}" y="${BASE}" text-anchor="middle" font-family="VIC Modern Cursive" font-size="300" fill="#1B2A5C">${t}</text><g class="watch-layer"></g>`;
  g += lay.centers.slice(1).map((x) => `<text x="${x}" y="${BASE}" text-anchor="middle" font-family="VIC Modern Cursive" font-size="300" fill="#D9D4C8">${t}</text>`).join('');
  if (S.guides) {
    lay.centers.slice(1).forEach((cx) => st.forEach((k) => { g += `<circle cx="${X(k[0], cx)}" cy="${Y(k[1])}" r="7" fill="#8ED1A8"/>`; }));
    const pts = st.map((k, i) => ({ k, i, sx: X(k[0], c0), sy: Y(k[1]), fx: X(k[2], c0), fy: Y(k[3]) }));
    g += pts.map((p) => `<path d="${arrowPath(p.sx, p.sy, p.k[4])}" fill="none" stroke="#1B2A5C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    g += pts.filter((p) => p.k[4] !== 'dot').map((p) => `<circle cx="${p.fx}" cy="${p.fy}" r="8" fill="#D3263A"/>`).join('');
    g += pts.map((p) => { const o = NUMOFF[p.i % 4]; return `<circle ${p.i === 0 ? 'class="startdot"' : ''} cx="${p.sx}" cy="${p.sy}" r="${p.i === 0 ? 11 : 9}" fill="#239B56"/><text x="${p.sx + o[0]}" y="${p.sy + o[1]}" font-family="Lexend" font-weight="700" font-size="16" fill="#1B2A5C">${p.i + 1}</text>`; }).join('');
  }
  if (lay.turn) g += `<text x="${lay.turn}" y="340" text-anchor="middle" font-family="Lexend" font-size="15" fill="#6B7385">your turn</text>`;
  return { svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Writing lines with the model ${t}. Green dots show where each stroke starts and red dots where it finishes.">${g}</svg>`, lay, st };
}

function railHTML(ch, tab) {
  return `<div class="seg" role="tablist" aria-label="Letter set">${['lower', 'upper', 'num'].map((t) => `<button type="button" role="tab" data-tab="${t}" aria-selected="${t === tab}">${SETS[t].label}</button>`).join('')}</div>
    ${SETS[tab].groups.map((g) => `<span class="glabel">${g.name}</span><div class="grid">${g.letters.split('').map((c) =>
      `<a class="ltile${/[A-Z0-9]/.test(c) ? ' cap' : ''}" href="${letterHash(c)}" aria-label="${/[0-9]/.test(c) ? 'Number' : 'Letter'} ${c}${store.isDone(c) ? ', done' : ''}" aria-current="${c === ch}">${c}${store.isDone(c) ? '<span class="tick" aria-hidden="true"></span>' : ''}</a>`).join('')}</div>`).join('')}`;
}

function viewTrace(ch) {
  if (!STROKES[ch]) ch = STROKES[S.last] ? S.last : 'a';
  S.last = ch; store.save();
  const m = model();
  let tab = setOf(ch);
  const { svg, lay, st } = boardSVG(ch);
  const instr = instruction(st);
  app.innerHTML = `
  ${topbar({ title: 'Trace', sub: `Model ${m.code} · ${m.left ? 'left-handed' : 'right-handed'} · ${m.thirds ? 'dotted thirds' : 'single lines'}`,
    right: `<a class="btn" href="#/write/${writeKindFor(ch)}">Write ${writeKindFor(ch)} ${I.next}</a>${stylusToggle()}` })}
  <div class="trace">
    <nav class="rail" aria-label="Choose a letter">${railHTML(ch, tab)}</nav>
    <main class="work">
      <div class="instr">
        <button type="button" class="icon-btn speak" id="say" aria-label="Read the instructions aloud">${I.speaker}</button>
        <p id="instr">${esc(instr)}</p>
        <button type="button" class="btn blue" id="watch">${I.play} Watch</button>
      </div>
      <div class="board" id="board">${svg}<canvas aria-label="Writing area. Trace the grey letters with your stylus."></canvas></div>
      <div class="toolbar">${toolbarPens()}<span class="spacer"></span>
        <button type="button" class="btn primary" id="check">${I.check} Check my letters</button></div>
      <div id="result" aria-live="polite"></div>
    </main>
  </div>`;
  bindStylusToggle();
  const pen = { color: '#1B2A5C', width: 9 };
  const pad = new WritingPad($('canvas'), W, H, {
    stylusOnly: () => S.stylusOnly, color: () => pen.color, width: () => pen.width,
    onStart: () => { askPersistOnce(); $('#result').innerHTML = ''; }
  });
  cleanup.push(() => pad.destroy());
  bindPens(pen);
  $('#undo').addEventListener('click', () => { pad.undo(); $('#result').innerHTML = ''; });
  $('#clear').addEventListener('click', () => { pad.clear(); $('#result').innerHTML = ''; });
  $('#say').addEventListener('click', () => speak(instr));
  const stopWatch = playWatch.bind(null, ch, lay.centers[0]);
  let stop = null;
  $('#watch').addEventListener('click', () => { if (stop) stop(); stop = stopWatch($('#board svg')); });
  cleanup.push(() => { if (stop) stop(); });
  const rail = $('.rail');
  rail.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab; rail.innerHTML = railHTML(ch, tab);
  });
  $('#check').addEventListener('click', () => {
    const r = score(pad, ch, lay);
    const out = $('#result');
    if (!r) { out.innerHTML = `<div class="result"><div class="msg"><b>Trace the grey letters first</b><span>Start at the light green dots.</span></div></div>`; return; }
    const s = Math.min(r.p, r.r), n = s >= 80 ? 3 : s >= 60 ? 2 : 1;
    const [title, tip] = r.r < 65 ? ['Good start, keep going!', 'Some parts were missed. Trace every stroke all the way to its red dot.']
      : r.p < 70 ? ['Nearly there!', 'Try to stay on top of the grey letter. Go slowly.'] : ['Beautiful!', 'You are ready to write it on your own.'];
    store.recordStars(ch, n);
    const order = allIn(setOf(ch)); const nx = order[(order.indexOf(ch) + 1) % order.length];
    out.innerHTML = `<div class="result ${n === 3 ? 'great' : ''}">
      <div class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((k) => I.star(k <= n ? '#F5B82E' : '#E2DCCD')).join('')}</div>
      <div class="msg"><b>${title}</b><span>${tip}</span></div>
      <small>on the letter ${r.p}% · covered ${r.r}%</small>
      ${n >= 2 ? `<a class="btn primary" href="${letterHash(nx)}">Next <span class="vic" style="font-size:28px;margin-top:-6px">${esc(nx)}</span> ${I.next}</a>` : ''}</div>`;
    rail.innerHTML = railHTML(ch, tab);
    if (S.readAloud) speak(title + ' ' + tip);
  });
  if (S.readAloud && navigator.userActivation && navigator.userActivation.hasBeenActive) speak(instr);
}

// "Watch": draws each stroke along its centre line, in order, from the green dot to the red dot,
// with a pencil tip showing the direction. Left-handed models draw crossbars right to left.
function playWatch(ch, cx, svg) {
  const m = model(), layer = svg.querySelector('.watch-layer'), NS = 'http://www.w3.org/2000/svg';
  const X = (u) => cx + (u - ADV[ch] / 2) * K, Y = (v) => BASE - v * K;
  const SPEED = 300, GAP = 0.45; // px per second, pause between strokes
  let t0 = 0;
  const strokes = PATHS[ch].map((poly, i) => {
    let pts = poly.map(([u, v]) => [X(u), Y(v)]);
    if (m.left && STROKES[ch][i][5]) pts = pts.slice().reverse();
    const cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    const len = cum[cum.length - 1], dur = Math.max(0.3, len / SPEED), s = { pts, cum, len, start: t0, dur };
    t0 += dur + GAP;
    if (len > 0) {
      s.el = document.createElementNS(NS, 'path');
      s.el.setAttribute('d', 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L'));
      Object.entries({ fill: 'none', stroke: '#1B2A5C', 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'stroke-dasharray': len, 'stroke-dashoffset': len }).forEach(([k, v]) => s.el.setAttribute(k, v));
    } else {
      s.el = document.createElementNS(NS, 'circle');
      s.el.setAttribute('cx', pts[0][0]); s.el.setAttribute('cy', pts[0][1]); s.el.setAttribute('r', 0); s.el.setAttribute('fill', '#1B2A5C');
    }
    return s;
  });
  const pen = document.createElementNS(NS, 'circle');
  pen.setAttribute('r', 9); pen.setAttribute('fill', '#F5B82E'); pen.setAttribute('stroke', '#1B2A5C'); pen.setAttribute('stroke-width', 3);
  layer.replaceChildren(...strokes.map((s) => s.el), pen);
  svg.classList.add('watching');
  const at = (s, d) => {
    let k = 1; while (k < s.cum.length - 1 && s.cum[k] < d) k++;
    const a = s.pts[k - 1], b = s.pts[k] || a, seg = (s.cum[k] - s.cum[k - 1]) || 1, u = Math.min(1, Math.max(0, (d - s.cum[k - 1]) / seg));
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, begin = null;
  const total = t0 - GAP + 0.6;
  const frame = (now) => {
    if (begin === null) begin = now;
    const t = reduce ? total : (now - begin) / 1000;
    let penAt = null;
    strokes.forEach((s) => {
      const f = Math.min(1, Math.max(0, (t - s.start) / s.dur));
      if (s.len > 0) {
        s.el.setAttribute('stroke-dashoffset', s.len * (1 - f));
        if (t >= s.start && f < 1) penAt = at(s, s.len * f);
      } else {
        s.el.setAttribute('r', 9 * f);
        if (t >= s.start && f < 1) penAt = s.pts[0];
      }
    });
    if (penAt) { pen.setAttribute('cx', penAt[0]); pen.setAttribute('cy', penAt[1]); pen.style.opacity = 1; } else pen.style.opacity = 0;
    if (t < total) raf = requestAnimationFrame(frame); else finish();
  };
  const finish = () => { cancelAnimationFrame(raf); svg.classList.remove('watching'); layer.replaceChildren(); };
  raf = requestAnimationFrame(frame);
  return finish;
}

// Compare the child's ink with the grey letters: how much ink is on the letter, and how much of the letter is covered.
function score(pad, ch, lay) {
  const gx = lay.centers.slice(1);
  const x0 = Math.max(0, Math.round(gx[0] - lay.box / 2)), x1 = Math.min(W, Math.round(gx[gx.length - 1] + lay.box / 2));
  const layer = (fn) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); fn(c); return c.getImageData(x0, 0, x1 - x0, H).data; };
  const glyph = (band) => (c) => {
    c.font = '300px "VIC Modern Cursive"'; c.textAlign = 'center'; c.fillStyle = '#000'; c.strokeStyle = '#000';
    c.lineWidth = band ? 28 : 2; gx.forEach((x) => { c.fillText(ch, x, BASE); c.strokeText(ch, x, BASE); });
  };
  const gBand = layer(glyph(true)), gThin = layer(glyph(false));
  const uThin = layer((c) => pad.paint(c, 4)), uBand = layer((c) => pad.paint(c, 28));
  let ink = 0, onL = 0, gl = 0, cov = 0;
  for (let i = 3; i < gBand.length; i += 4) {
    if (uThin[i] > 40) { ink++; if (gBand[i] > 40) onL++; }
    if (gThin[i] > 40) { gl++; if (uBand[i] > 40) cov++; }
  }
  if (ink < 30) return null;
  return { p: Math.round(100 * onL / ink), r: Math.round(100 * cov / Math.max(gl, 1)) };
}

// ---------------------------------------------------------------- write
const WW = 912, WH = 440;
const ROWS = [{ base: 150, xh: 60 }, { base: 370, xh: 60 }];
const KINDS = [['words', 'Words'], ['names', 'Names'], ['numbers', 'Numbers']];
function wordChoices(kind, ch) {
  if (kind === 'numbers') return NUMBER_LINES.slice();
  if (kind === 'names') {
    const keys = Object.keys(NAMES), i = /[A-Z]/.test(ch) ? keys.indexOf(ch) : 0;
    return keys.slice(i).concat(keys.slice(0, i)).map((k) => NAMES[k]);
  }
  const c = (ch || '').toLowerCase();
  const own = /[a-z]/.test(c) ? WORDS.filter((w) => w.includes(c)) : [];
  return own.concat(WORDS.filter((w) => !own.includes(w)));
}
const writeKindFor = (ch) => (/[0-9]/.test(ch) ? 'numbers' : /[A-Z]/.test(ch) ? 'names' : 'words');
function fits(text, joined) {
  const c = document.createElement('canvas').getContext('2d');
  c.font = joined ? '181px "VicCursive Joined"' : '150px "VIC Modern Cursive"';
  return c.measureText(text).width <= WW - 48;
}

// What a grown-up marks. Each is Yes / Nearly / Not yet.
const MARKS = [
  { id: 'form', label: 'Letters are formed correctly', help: 'Start in the right place and go the right way' },
  { id: 'line', label: 'Letters sit on the line' },
  { id: 'size', label: 'Tall letters and tails are the right size' },
  { id: 'slope', label: 'Letters are evenly shaped and sloped' },
  { id: 'space', label: 'Even spaces between words' }
];
const LEVELS = [['yes', 'Yes'], ['nearly', 'Nearly'], ['notyet', 'Not yet']];

function praise(grade) {
  if (!grade) return '';
  const good = MARKS.filter((m) => grade.marks && grade.marks[m.id] === 'yes').map((m) => m.label.toLowerCase());
  const work = MARKS.filter((m) => grade.marks && grade.marks[m.id] === 'notyet').map((m) => m.label.toLowerCase());
  let t = grade.stars ? `Your grown-up gave you ${grade.stars} ${grade.stars === 1 ? 'star' : 'stars'}. ` : '';
  if (good.length) t += `Well done: ${good.join(', ')}. `;
  if (work.length) t += `Next time, work on: ${work.join(', ')}. `;
  if (grade.note) t += grade.note;
  return t.trim();
}

// Marking panel for a grown-up. Opens over the screen; returns a promise with the grade, or null if closed.
async function openMarking(opts) {
  const ok = await adultGate({ action: 'mark this writing', lead: 'Grown-up, please take the tablet.' });
  return ok ? showMarking(opts) : null;
}
function showMarking({ imgURL, words, grade = null }) {
  return new Promise((resolve) => {
    const g = { stars: 0, marks: {}, note: '', ...(grade || {}), marks: { ...((grade && grade.marks) || {}) } };
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mk-title">
      <div class="sheet-head"><div class="titles"><b id="mk-title">Mark this writing</b><span>For a teacher or parent</span></div>
        <div class="spacer"></div><button type="button" class="btn" data-act="close">Back</button></div>
      <div class="marking" id="marking">
        <div class="mk-work"><span class="label">Copying</span><b class="${/[A-Za-z]/.test(words) ? 'vic' : ''}" style="font-size:40px;line-height:1.2">${esc(words)}</b>
          <img src="${imgURL}" alt="The child's handwriting"></div>
        <div class="mk-form">
          ${MARKS.map((m) => `<div class="mk-row"><span class="mk-label">${m.label}${m.help ? `<small>${m.help}</small>` : ''}</span>
            <div class="seg" role="group" aria-label="${m.label}">${LEVELS.map(([v, l]) => `<button type="button" data-mark="${m.id}" data-val="${v}" aria-pressed="${g.marks[m.id] === v}">${l}</button>`).join('')}</div></div>`).join('')}
          <div class="mk-row"><span class="mk-label">Stars</span><div class="mk-stars" role="group" aria-label="Stars">${[1, 2, 3].map((n) =>
            `<button type="button" data-star="${n}" aria-label="${n} ${n === 1 ? 'star' : 'stars'}" aria-pressed="${g.stars === n}">${I.star(n <= g.stars ? '#F5B82E' : '#E2DCCD')}</button>`).join('')}</div></div>
          <label class="field">Note for the child (optional, read aloud in My book)<input id="mk-note" type="text" maxlength="140" value="${esc(g.note || '')}" placeholder="e.g. Lovely round a and d!"></label>
          <div class="mk-actions"><button type="button" class="btn primary" data-act="save">${I.check} Save marks</button></div>
        </div>
      </div></div>`;
    document.body.appendChild(wrap);
    const done = (val) => { wrap.remove(); document.removeEventListener('keydown', esc_); resolve(val); };
    const esc_ = (e) => { if (e.key === 'Escape') done(null); };
    document.addEventListener('keydown', esc_);
    const first = wrap.querySelector('[data-mark]'); if (first) first.focus();
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.act === 'close') return done(null);
      if (b.dataset.mark) {
        g.marks[b.dataset.mark] = g.marks[b.dataset.mark] === b.dataset.val ? undefined : b.dataset.val;
        wrap.querySelectorAll(`[data-mark="${b.dataset.mark}"]`).forEach((x) => x.setAttribute('aria-pressed', g.marks[b.dataset.mark] === x.dataset.val));
      }
      if (b.dataset.star) {
        const n = +b.dataset.star; g.stars = g.stars === n ? 0 : n;
        wrap.querySelectorAll('[data-star]').forEach((x) => { const k = +x.dataset.star; x.setAttribute('aria-pressed', g.stars === k); x.innerHTML = I.star(k <= g.stars ? '#F5B82E' : '#E2DCCD'); });
      }
      if (b.dataset.act === 'save') {
        g.note = wrap.querySelector('#mk-note').value.trim().slice(0, 140);
        Object.keys(g.marks).forEach((k) => { if (!g.marks[k]) delete g.marks[k]; });
        done({ ...g, at: Date.now() });
      }
    });
  });
}

function viewWrite(arg) {
  const m = model();
  let joined = m.joined;
  let kind = KINDS.some((k) => k[0] === arg) ? arg : 'words';
  const last = STROKES[S.last] ? S.last : 'a';
  let choices = wordChoices(kind, last);
  let idx = 0; let hint = false;
  const words = () => {
    for (let n = 0; n < choices.length; n++) { const w = choices[(idx + n) % choices.length]; if (fits(w, joined)) { idx = (idx + n) % choices.length; return w; } }
    return choices[0];
  };
  app.innerHTML = `
  ${topbar({ back: letterHash(S.last), title: 'Write it on your own', sub: `Model ${m.code} · ${m.name}`, right: stylusToggle() })}
  <div class="writepage ${m.left ? 'lefty' : ''}">
    <main class="work">
      <div class="model-card">
        <span class="label">Copy</span>
        <span class="words" id="words"></span>
        <div class="seg" role="group" aria-label="Writing style">
          <button type="button" id="unj" aria-pressed="${!joined}">Unjoined</button>
          <button type="button" id="joi" aria-pressed="${joined}">Joined</button>
        </div>
        <button type="button" class="btn" id="new">New words</button>
      </div>
      <div class="board write" id="board"><svg viewBox="0 0 ${WW} ${WH}" aria-hidden="true">${lines(WW, ROWS)}<text id="ghost" x="24" y="150" fill="#E3DDD0"></text></svg>
        <canvas aria-label="Writing area with two lines. Copy the words with your stylus."></canvas></div>
      <div class="toolbar">${toolbarPens()}
        <button type="button" class="btn toggleish" id="hint" aria-pressed="false">Show a hint</button></div>
    </main>
    <aside class="side" aria-label="What to write, and when you have finished">
      <h2>Practise</h2>
      <div class="seg" role="group" aria-label="What to write">${KINDS.map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${k === kind}" style="flex:1">${l}</button>`).join('')}</div>
      <h2 style="margin-top:10px">Finished?</h2>
      <p>Show your writing to your teacher or a grown-up. They will mark it and give you stars.</p>
      <button type="button" class="btn primary" id="show">Show a grown-up</button>
      <div class="spacer"></div>
      <p>No grown-up nearby? Save it now. They can mark it later in My book.</p>
      <button type="button" class="btn" id="save">${I.book} Save to my book</button>
    </aside>
  </div>`;
  bindStylusToggle();
  const pen = { color: '#1B2A5C', width: 6 };
  const pad = new WritingPad($('canvas'), WW, WH, { stylusOnly: () => S.stylusOnly, color: () => pen.color, width: () => pen.width, onStart: askPersistOnce });
  cleanup.push(() => pad.destroy());
  bindPens(pen);
  $$('[data-size]').forEach((b, i) => { b.dataset.size = [4, 6, 9][i]; });
  const show = () => {
    const w = words();
    const el = $('#words'); el.textContent = w; el.className = 'words ' + (joined ? 'joined' : 'vic');
    const g = $('#ghost'); g.textContent = hint ? w : '';
    g.setAttribute('font-family', joined ? 'VicCursive Joined' : 'VIC Modern Cursive'); g.setAttribute('font-size', joined ? 181 : 150);
    $('#unj').setAttribute('aria-pressed', !joined); $('#joi').setAttribute('aria-pressed', joined);
  };
  show();
  $('#unj').addEventListener('click', () => { joined = false; show(); });
  $('#joi').addEventListener('click', () => { joined = true; show(); });
  $('#new').addEventListener('click', () => { idx = (idx + 1) % choices.length; pad.clear(); show(); });
  $$('[data-kind]').forEach((b) => b.addEventListener('click', () => {
    kind = b.dataset.kind; choices = wordChoices(kind, last); idx = 0; pad.clear();
    $$('[data-kind]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    history.replaceState(null, '', '#/write/' + kind); show();
  }));
  $('#hint').addEventListener('click', (e) => { hint = !hint; e.currentTarget.setAttribute('aria-pressed', hint); show(); });
  $('#undo').addEventListener('click', () => pad.undo());
  $('#clear').addEventListener('click', () => pad.clear());
  const snapshot = async () => {
    const scale = 2, cv = document.createElement('canvas'); cv.width = WW * scale; cv.height = WH * scale;
    const c = cv.getContext('2d'); c.scale(scale, scale);
    c.fillStyle = '#fff'; c.fillRect(0, 0, WW, WH);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WW} ${WH}">${lines(WW, ROWS)}</svg>`);
    await img.decode().catch(() => {});
    c.drawImage(img, 0, 0, WW, WH);
    pad.paint(c);
    return new Promise((r) => cv.toBlob(r, 'image/png'));
  };
  const savePage = async (grade) => {
    const blob = await snapshot();
    try {
      await store.addPage(blob, $('#words').textContent, grade);
      return true;
    } catch (e) { toast('Sorry, this tablet could not save the page.'); return false; }
  };
  $('#save').addEventListener('click', async () => {
    if (pad.isEmpty()) { toast('Write the words first, then save.'); return; }
    if (await savePage(null)) toast('Saved to your book. <a href="#/book">Open my book</a>', 3500);
  });
  $('#show').addEventListener('click', async () => {
    if (pad.isEmpty()) { toast('Write the words first, then show a grown-up.'); return; }
    const blob = await snapshot(); const url = URL.createObjectURL(blob);
    const grade = await openMarking({ imgURL: url, words: $('#words').textContent });
    URL.revokeObjectURL(url);
    if (!grade || !$('#show')) return;
    if (await savePage(grade)) {
      const msg = praise(grade);
      toast(`${grade.stars ? I.star('#F5B82E').replace('<svg', '<svg width="22" height="22"') + ' ' : ''}Marked and saved to your book. <a href="#/book">Open my book</a>`, 4000);
      if (S.readAloud && msg) speak(msg);
      pad.clear(); idx = (idx + 1) % choices.length; show();
    }
  });
}

// ---------------------------------------------------------------- book
async function viewBook() {
  app.innerHTML = `${topbar({ title: 'My book', sub: 'Saved on this tablet only' })}<main class="page"><div id="pages" class="pages" aria-busy="true"></div></main>`;
  let pages = [];
  try { pages = await store.listPages(); } catch (e) { /* IndexedDB unavailable */ }
  const urls = [];
  cleanup.push(() => urls.forEach((u) => URL.revokeObjectURL(u)));
  const box = $('#pages'); if (!box) return;
  box.removeAttribute('aria-busy');
  if (!pages.length) {
    box.outerHTML = `<div class="empty">Nothing here yet.<br>Write some words and show a grown-up, or tap <b>Save to my book</b>.<br><br><a class="btn primary" href="#/write">Write words</a></div>`;
    return;
  }
  const byId = {};
  box.innerHTML = pages.map((p) => {
    const u = URL.createObjectURL(p.blob); urls.push(u); byId[p.id] = { ...p, url: u };
    const d = new Date(p.at), g = p.grade;
    const chips = g && g.marks ? MARKS.filter((m) => g.marks[m.id]).map((m) => `<span class="chip ${g.marks[m.id]}">${m.label}: ${LEVELS.find((l) => l[0] === g.marks[m.id])[1]}</span>`).join('') : '';
    return `<article class="pagecard" data-id="${p.id}">
      <img src="${u}" alt="Handwriting: ${esc(p.words || '')}">
      <div class="meta"><b class="vic">${esc(p.words || '')}</b>
        ${g && g.stars ? `<span class="stars-sm" role="img" aria-label="${g.stars} stars">${[1, 2, 3].map((k) => I.star(k <= g.stars ? '#F5B82E' : '#E2DCCD')).join('')}</span>` : ''}
        <span>${d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })}${g ? ' · marked by a grown-up' : ' · not marked yet'}</span></div>
      ${chips ? `<div class="chips">${chips}</div>` : ''}
      ${g && g.note ? `<p class="note">“${esc(g.note)}”</p>` : ''}
      <div class="meta">
        ${g ? `<button type="button" class="icon-btn speak" data-say="${p.id}" aria-label="Read my marks aloud">${I.speaker}</button>` : ''}
        <button type="button" class="btn" data-mark-page="${p.id}">${g ? 'Change marks' : 'Mark this'}</button>
        <span class="spacer"></span>
        <a class="btn" href="${u}" download="vicwrite-${d.toISOString().slice(0, 10)}.png" aria-label="Download this page">${I.save}</a>
        <button type="button" class="btn danger" data-del="${p.id}">Delete</button></div>
    </article>`;
  }).join('');
  box.addEventListener('click', async (e) => {
    const say = e.target.closest('[data-say]');
    if (say) { speak(praise(byId[say.dataset.say].grade) || 'Not marked yet.'); return; }
    const mk = e.target.closest('[data-mark-page]');
    if (mk) {
      const p = byId[mk.dataset.markPage];
      const grade = await openMarking({ imgURL: p.url, words: p.words || '', grade: p.grade });
      if (grade) { await store.gradePage(p.id, grade); render(); }
      return;
    }
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Tap again'; setTimeout(() => { if (b.isConnected) { b.dataset.armed = ''; b.textContent = 'Delete'; } }, 3000); return; }
    await store.deletePage(+b.dataset.del); render();
  });
}

// ---------------------------------------------------------------- settings (grown-ups)
async function viewSettings() {
  if (sessionStorage.getItem('vicwrite.adult') !== '1') { go('#/'); return; }
  const info = await store.storageInfo();
  const standalone = isStandalone();
  const sw = (id, on, label, help) => `<button type="button" class="setting" id="${id}" aria-pressed="${on}"><span class="txt">${label}<small>${help}</small></span><span class="switch"><span class="track"></span></span></button>`;
  app.innerHTML = `
  ${topbar({ title: 'Settings', sub: 'For teachers and parents' })}
  <main class="page">
    <section class="card"><h2>Child</h2>
      <label class="field">First name (optional)<input id="name" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(S.name)}" placeholder="e.g. Mia"></label>
      <p>Shown on the home screen in VIC Modern Cursive. It stays on this tablet.</p></section>
    <section class="card"><h2>Handwriting model</h2>
      <p>From the Department of Education's Victorian Modern Cursive models. Left-handed models cross letters like t, f, A, E, F, H and T from right to left.</p>
      <div class="models">${Object.values(MODELS).map((x) => `<button type="button" class="modelopt" data-model="${x.code}" aria-pressed="${x.code === S.model}">
        <img src="img/models/model-${x.code.toLowerCase()}.jpg" alt=""><span><b>${x.code}</b>${x.name}</span></button>`).join('')}</div></section>
    <section class="card"><h2>Writing</h2>
      ${sw('s-stylus', S.stylusOnly, 'Stylus only', 'Ignore fingers and resting palms on the writing area.')}
      ${sw('s-guides', S.guides, 'Start and finish dots', 'Show green start dots, red finish dots, stroke numbers and arrows.')}
      ${sw('s-read', S.readAloud, 'Read instructions aloud', 'Uses the tablet’s voice. The speaker button always works.')}
      <div class="voicebox" data-voice-tip>
        <span class="status" id="voice-status"><i></i>Checking for an Australian voice…</span>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn" id="voice-test">${I.speaker} Test the voice</button></div>
        <div id="voice-steps"></div>
      </div></section>
    <section class="card"><h2>This tablet</h2>
      <p>VicWrite saves everything on this tablet only. Nothing is sent anywhere. If your child uses another tablet, open the letter they were up to; every letter can be chosen at any time.</p>
      <span class="status ${standalone ? 'ok' : ''}"><i></i>${standalone ? 'Installed on the Home Screen' : `Not installed. ${isIOS() ? 'In Safari, tap Share, then Add to Home Screen.' : 'Use the browser menu, then Install app.'}`}</span>
      <span class="status ${info.persisted ? 'ok' : ''}"><i></i>${info.persisted ? 'Progress is protected from automatic clean-up' : 'Progress could be cleared if storage runs low'}</span>
      <p>${isIOS() ? 'On iPad, the Home Screen app and Safari keep separate progress. Use the Home Screen app every time.' : 'Clearing this browser’s site data deletes progress and saved pages.'}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${info.persisted ? '' : '<button type="button" class="btn" id="persist">Protect progress</button>'}
        <button type="button" class="btn danger" id="reset">Reset all progress</button></div></section>
    <section class="card"><h2>About</h2>
      <p class="credits"><b>VicWrite version ${APP_VERSION}</b></p>
      <p class="credits">The handwriting models (A to F), the stroke guides based on them, and the Victorian Modern Cursive fonts used in this app come from the Victorian Department of Education and are licensed under Creative Commons Attribution.<br>
      <b>CC BY: © State of Victoria (Department of Education)</b><br>
      Source: <a href="${SOURCE_URL}" target="_blank" rel="noopener noreferrer">Handwriting fonts, Arc (Department of Education, Victoria)</a></p>
      <p class="credits">Interface font: Lexend, under the SIL Open Font License.<br>
      VicWrite stores no personal information and has no accounts, tracking or advertising.</p></section>
  </main>`;
  $('#name').addEventListener('input', (e) => store.set('name', e.target.value.trim().slice(0, 20)));
  $$('.modelopt').forEach((b) => b.addEventListener('click', () => {
    store.set('model', b.dataset.model); $$('.modelopt').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));
  const bindSw = (id, key) => $('#' + id).addEventListener('click', (e) => { store.set(key, !S[key]); e.currentTarget.setAttribute('aria-pressed', S[key]); });
  bindSw('s-stylus', 'stylusOnly'); bindSw('s-guides', 'guides'); bindSw('s-read', 'readAloud');
  $('#voice-test').addEventListener('click', () => speak('G’day! This is how VicWrite will read the instructions. Start at the green dot.'));
  voiceStatus().then((st) => {
    const el = $('#voice-status'); if (!el) return;
    if (!st.supported) { el.innerHTML = '<i></i>This browser cannot read aloud.'; return; }
    if (st.found) { el.className = 'status ok'; el.innerHTML = `<i></i>Australian voice ready: ${esc(st.name)}`; return; }
    el.innerHTML = '<i></i>No Australian voice on this tablet yet. It may sound American or British.';
    $('#voice-steps').innerHTML = `<p>To add one:</p>${voiceSteps()}`;
  });
  const p = $('#persist');
  if (p) p.addEventListener('click', async () => { const ok = await store.requestPersist(); toast(ok ? 'Progress is now protected.' : 'This browser did not allow it. Installing to the Home Screen helps.'); render(); });
  $('#reset').addEventListener('click', async () => {
    if (!(await adultGate({ action: 'reset all progress', lead: 'This deletes all stars, progress and saved pages on this tablet. It cannot be undone.' }))) return;
    await store.resetAll(); toast('Progress and saved pages were reset.'); go('#/');
  });
}

// ---------------------------------------------------------------- router
function render() {
  cleanup.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); cleanup = [];
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const oldToast = document.querySelector('.toast'); if (oldToast) oldToast.remove();
  document.querySelectorAll('.overlay').forEach((o) => o.remove());
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const view = parts[0], arg = parts[1] ? decodeURIComponent(parts[1]) : '';
  if (view !== 'settings') sessionStorage.removeItem('vicwrite.adult');
  if (view === 'trace') viewTrace(arg);
  else if (view === 'write') viewWrite(arg);
  else if (view === 'book') viewBook();
  else if (view === 'settings') viewSettings();
  else viewHome();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; if (!location.hash || location.hash === '#/') render(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; });

Promise.all([
  document.fonts.load('300px "VIC Modern Cursive"', 'a'),
  document.fonts.load('100px "VicCursive Joined"', 'a'),
  document.fonts.load('600 16px Lexend')
]).catch(() => {}).finally(render);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
