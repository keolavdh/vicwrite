// All data stays on this device: settings and progress in localStorage, saved writing in IndexedDB.
const KEY = 'vicwrite.v1';
const DEFAULTS = {
  name: '',
  model: 'A',
  stylusOnly: true,
  guides: true,
  readAloud: true,
  voiceTipHidden: false, // grown-up chose to hide the 'add an Australian voice' tip
  progress: {},   // { letter: { s: bestStars } }
  last: 'a',
  days: []        // ISO dates practised, for the streak
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...saved, progress: { ...(saved.progress || {}) } };
  } catch (e) {
    return { ...DEFAULTS };
  }
}

export const state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
}

export function set(key, value) { state[key] = value; save(); }

export function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function markDay() {
  const t = today();
  if (!state.days.includes(t)) { state.days.push(t); state.days = state.days.slice(-90); save(); }
}

export function recordStars(ch, stars) {
  const prev = state.progress[ch];
  if (!prev || stars > prev.s) state.progress[ch] = { s: stars };
  state.last = ch;
  markDay();
  save();
}

export function starsFor(ch) { return (state.progress[ch] && state.progress[ch].s) || 0; }
export function isDone(ch) { return starsFor(ch) >= 2; }
export function totalStars() { return Object.values(state.progress).reduce((n, p) => n + (p.s || 0), 0); }

export function streak() {
  const set = new Set(state.days);
  const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1); // a streak is still alive until the end of today
  let n = 0;
  for (;;) {
    const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (!set.has(key)) return n;
    n++; d.setDate(d.getDate() - 1);
  }
}

export async function requestPersist() {
  try {
    if (navigator.storage && navigator.storage.persisted && await navigator.storage.persisted()) return true;
    if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist();
  } catch (e) { /* not supported */ }
  return false;
}

export async function storageInfo() {
  const info = { persisted: false, usage: null };
  try {
    if (navigator.storage && navigator.storage.persisted) info.persisted = await navigator.storage.persisted();
    if (navigator.storage && navigator.storage.estimate) info.usage = (await navigator.storage.estimate()).usage;
  } catch (e) { /* ignore */ }
  return info;
}

// ---- My book (IndexedDB) ----
let dbPromise = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('vicwrite', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('pages', { keyPath: 'id', autoIncrement: true });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}
function tx(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction('pages', mode);
    const result = fn(t.objectStore('pages'));
    t.oncomplete = () => resolve(result && result.result !== undefined ? result.result : result);
    t.onerror = () => reject(t.error);
  }));
}
export function addPage(blob, words, grade = null) { markDay(); return tx('readwrite', (s) => s.add({ blob, words, grade, at: Date.now() })); }
export function gradePage(id, grade) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction('pages', 'readwrite'), st = t.objectStore('pages'), g = st.get(id);
    g.onsuccess = () => { if (g.result) st.put({ ...g.result, grade }); };
    t.oncomplete = () => resolve(); t.onerror = () => reject(t.error);
  }));
}
export function listPages() { return tx('readonly', (s) => s.getAll()).then((r) => (r || []).sort((a, b) => b.at - a.at)); }
export function deletePage(id) { return tx('readwrite', (s) => s.delete(id)); }

export async function resetAll() {
  localStorage.removeItem(KEY);
  try { await tx('readwrite', (s) => s.clear()); } catch (e) { /* ignore */ }
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, { ...DEFAULTS, progress: {}, days: [] });
}
