// =====================================================================
//  fn-core.js — shared by every page of The Four Nations.
//
//  Loads the settings in config.js, connects to Firebase, and, when the
//  campaign is locked, signs this device in and checks it belongs to the
//  party before any page shows a thing. It also keeps the DM's secrets in
//  collections only the DM's devices can read, so they never reach a
//  player's browser at all.
//
//  You never need to edit this file. Your settings live in config.js.
// =====================================================================

export const BUILD = '2026-12-11 · mended 3';
const V = '10.12.2';
const CDN = n => `https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`;

// ---------------------------------------------------------------- settings
const CFG = window.FN_CONFIG || {};
export const firebaseConfig = Object.assign({ apiKey: 'PASTE_ME' }, CFG.firebaseConfig);
export const DM_NAME = 'DM';
// The party's names. Each one is also where that player's things are kept, so a name that
// can't be used that way (a slash in it, "DM", a repeat) is left out and the admin told why.
const ROSTER_SKIPPED = [];
export const ROSTER = (Array.isArray(CFG.ROSTER) ? CFG.ROSTER : []).map(n => String(n).replace(/\s+/g, ' ').trim()).filter(n => {
  if (!n) return false;
  const why = n.includes('/') ? 'it has a slash in it' : (n === '.' || n === '..' || /^__.*__$/.test(n)) ? 'it can’t be used as a name here'
    : n.toLowerCase() === DM_NAME.toLowerCase() ? '“DM” is kept for the DM' : n.length > 60 ? 'it’s too long' : '';
  if (why) ROSTER_SKIPPED.push(`“${n}” (${why})`);
  return !why;
}).filter((n, i, all) => all.findIndex(x => x.toLowerCase() === n.toLowerCase()) === i);
export const GOOGLE_CLIENT_ID   = String(CFG.GOOGLE_CLIENT_ID   || '').trim() || 'PASTE_ME';
export const SHARED_CALENDAR_ID = String(CFG.SHARED_CALENDAR_ID || '').trim() || 'PASTE_ME';
const unset = String(firebaseConfig.apiKey).includes('PASTE_ME');

// ---------------------------------------------------------------- firebase
// Fetched rather than statically imported, so a blocked CDN can't blank the page.
export const FB = unset ? null : await Promise.all([import(CDN('app')), import(CDN('firestore'))])
  .catch(e => { console.error('Firebase did not load:', e); return null; });
const AU = FB ? await import(CDN('auth')).catch(e => { console.warn('Firebase sign-in did not load:', e); return null; }) : null;
const fa = FB ? FB[0] : {};
const fs = FB ? FB[1] : {};
export const fnConfigured = !!FB;
export const { collection, doc, deleteField, query, where, orderBy, limit, arrayUnion, arrayRemove, writeBatch, increment } = fs;
const DELMARK = fs.deleteField ? fs.deleteField() : '__del__';
const isDel = v => v === DELMARK || (v && typeof v === 'object' && typeof v.isEqual === 'function' && v.isEqual(DELMARK));

let app = null, auth = null;
export let db = null;
if (FB){
  app = fa.initializeApp(firebaseConfig);
  try {
    // a copy on this device: second visits open instantly, and a dropped
    // connection loses nothing — changes send themselves later
    db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  } catch (e){ console.warn('No offline copy here; reading live only.', e); db = fs.getFirestore(app); }
  if (AU) try { auth = AU.getAuth(app); } catch (e){ console.warn('Sign-in unavailable:', e); }
}
export const openDb = () => db;

// ---------------------------------------------------------------- small helpers
export const cmp = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), undefined, { sensitivity: 'base', numeric: true });
export const fnToday = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const iso = () => new Date().toISOString();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const codeOf = e => String((e && e.code) || '').replace(/^(firestore|auth)\//, '');
const hidden = id => String(id).startsWith('__');      // housekeeping records, never campaign data

// ---------------------------------------------------------------- loud failures
export function fnShout(text, tone){
  let el = document.getElementById('fnShout');
  if (!el){
    el = document.createElement('div'); el.id = 'fnShout'; el.setAttribute('role', 'alert');
    el.innerHTML = '<span></span><button type="button" aria-label="Dismiss">×</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    document.body.appendChild(el);
  }
  el.className = tone === 'soft' ? 'soft' : '';
  el.querySelector('span').textContent = text;
  clearTimeout(el._t);
  if (tone === 'soft') el._t = setTimeout(() => el.remove(), 9000);
}
// ---------------------------------------------------------------- unsaved writing
// A form drawn into a panel can be guarded: once someone types in it, closing it with
// Escape, a click outside or × asks first, and so does leaving the page. Saving closes it
// as before. The guard lapses by itself as soon as anything else is drawn into the panel.
const GUARDS = new Map();   // panel → { mark: the form's first element, dirty }
const guardOf = panel => { const g = panel && GUARDS.get(panel); return g && g.mark && g.mark === panel.firstElementChild ? g : null; };
export function fnGuard(panel){ if (panel) GUARDS.set(panel, { mark: panel.firstElementChild, dirty: false }); }
export function fnUnguard(panel){ GUARDS.delete(panel); }
export function fnDirty(panel){ const g = guardOf(panel); return !!(g && g.dirty); }
export function fnOkToClose(panel){
  const g = guardOf(panel);
  if (!g || !g.dirty) return true;
  if (!confirm('Close this without saving? What you’ve written here will be lost.')) return false;
  GUARDS.delete(panel); return true;
}
const markDirty = e => { for (const [panel, g] of GUARDS) if (panel.contains(e.target) && guardOf(panel)) g.dirty = true; };
document.addEventListener('input', markDirty, true);
document.addEventListener('change', markDirty, true);
addEventListener('beforeunload', e => {
  for (const [panel, g] of GUARDS) if (g.dirty && guardOf(panel) && panel.isConnected && panel.getClientRects().length){ e.preventDefault(); e.returnValue = ''; return; }
});

export function dbTrouble(e, what){
  console.error(what || 'Database problem:', e);
  const code = codeOf(e);
  if (code === 'permission-denied')
    fnShout(SEC.mode === 'locked'
      ? 'The database turned that away. If it keeps happening, the party key or DM key may have changed: reload and enter the new one.'
      : 'The database turned that away. The usual reason: your Firestore rules have expired. The fix takes a minute: README, “Security”.');
  else if (code === 'unavailable' || code === 'deadline-exceeded')
    fnShout('Can’t reach the database just now. Anything you change here will send itself once you’re back online.', 'soft');
  else if (code === 'resource-exhausted')
    fnShout('The database has used up its free allowance for today. It resets overnight (midnight, US Pacific time).');
  else if (code === 'invalid-argument')
    fnShout('That couldn’t be saved: it’s too big or oddly shaped. A very large picture is the usual cause.');
  else
    fnShout('Something went wrong talking to the database' + (code ? ' (' + code + ')' : '') + '. The browser console has details.');
}
export function fnSetupNotice(el){
  if (!el) return;
  let msg = '';
  if (window.FN_CONFIG_MISSING)
    msg = '<strong>config.js is missing.</strong> It holds your Firebase settings and has to sit next to the pages. Upload it with them (README, Step 2).';
  else if (!window.FN_CONFIG)
    msg = '<strong>config.js has a typo.</strong> Check its quotes and commas. The browser console names the line.';
  else if (unset)
    msg = '<strong>Firebase isn’t set up yet.</strong> Paste your project’s settings into <code>config.js</code> (README, Step 2). Every page reads them from there.';
  else if (!FB)
    msg = '<strong>Can’t reach Firebase.</strong> Check the connection, or whether this network blocks <code>gstatic.com</code>, then reload.';
  if (msg) el.innerHTML = msg;
  el.classList.toggle('show', !!msg);
}

// ---------------------------------------------------------------- time of day
// Dawn, day, dusk or night, from the local clock and a rough sunrise/sunset for the
// season (southern hemisphere by time zone). Each page's head sets it before the
// scenes draw; this keeps it right on a page left open. ?tod=night (or
// localStorage fn-tod) pins it, for checking how a scene looks.
export function timeOfDay(d = new Date()){
  const pinned = (location.search.match(/[?&]tod=(dawn|day|dusk|night)/) || [])[1] || (() => { try { return localStorage.getItem('fn-tod') || ''; } catch (e){ return ''; } })();
  if (/^(dawn|day|dusk|night)$/.test(pinned)) return pinned;
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
  const south = /^(Australia|Antarctica|Pacific\/(Auckland|Chatham|Fiji)|America\/(Argentina|Santiago|Sao_Paulo|Montevideo|Asuncion|La_Paz|Lima)|Africa\/(Johannesburg|Maputo|Harare|Windhoek))/.test(tz) ? -1 : 1;
  const y = d.getFullYear(), std = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
  const day = (Date.UTC(y, d.getMonth(), d.getDate()) - Date.UTC(y, 0, 0)) / 864e5;
  const light = 12 + 2.4 * Math.cos(2 * Math.PI * (day - 172) / 365) * south;      // hours of daylight
  const noon = 12.1 + (d.getTimezoneOffset() < std ? 1 : 0);                       // later in daylight saving
  const up = noon - light / 2, down = noon + light / 2, h = d.getHours() + d.getMinutes() / 60;
  return h >= up - .6 && h < up + .9 ? 'dawn' : h >= up + .9 && h < down - .9 ? 'day' : h >= down - .9 && h < down + .7 ? 'dusk' : 'night';
}
try {
  const setTod = () => document.documentElement.setAttribute('data-tod', timeOfDay());
  setTod(); setInterval(setTod, 5 * 60 * 1000);
} catch (e){}

// ---------------------------------------------------------------- tidy records
// Anyone in the party can write any record, and a record can be garbled by an old
// version, a slip in the console or someone being clever. Every record is tidied
// as it arrives: each known field gets the type the pages expect, and anything that
// could become markup or a script link is neutralised. Fields a record doesn't have
// are left absent; fields this doesn't know are passed through untouched.
const T_S = v => typeof v === 'string' ? v : (typeof v === 'number' || typeof v === 'boolean') ? String(v) : '';
const T_A = (v, f = T_S) => Array.isArray(v) ? v.map(f) : [];
const T_O = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const T_N = (v, d = 0, lo = -Infinity, hi = Infinity) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const T_OS = v => Object.fromEntries(Object.entries(T_O(v)).map(([k, x]) => [k, T_S(x)]));
const T_ONE = (v, list, d) => list.includes(v) ? v : d;
const T_URL = v => { const u = T_S(v).trim(); return /^(https?:\/\/|data:image\/)/i.test(u) ? u : ''; };
const T_VOTE = v => v === 'yes' || v === 'no' ? v : undefined;
const NATIONS_ALL = ['water', 'earth', 'fire', 'air', 'spirit', 'none'];
const RULES = {
  common: { name: T_S, title: T_S, gist: T_S, detail: T_S, by: T_S, at: T_S, dmNote: T_S, note: T_S, label: T_S, text: T_S,
            secret: v => !!v, flagged: v => !!v, rumour: v => !!v, nation: v => T_ONE(v, NATIONS_ALL, 'none') },
  codex: { aliases: T_A, tags: T_A, links: T_A, hlinks: T_A, shown: v => T_A(v, x => T_N(x, -1)).filter(n => n >= 0),
           rels: T_OS, hrels: T_OS, notes: T_OS, portrait: T_URL, when: T_S, private: T_S, toldBy: T_S,
           seq: v => v === null ? null : T_N(v, null), kind: v => T_ONE(v, ['person', 'place', 'faction', 'relic', 'creature', 'lore'], 'lore'),
           disp: v => T_ONE(v, ['unknown', 'ally', 'neutral', 'hostile', 'deceased'], 'unknown') },
  atlas: { x: v => T_N(v, 50, 0, 100), y: v => T_N(v, 50, 0, 100), spot: T_S, entry: T_S, hentry: T_S },
  quests: { state: v => T_ONE(v, ['rumour', 'active', 'done', 'failed'], 'active'), giver: T_S, reward: T_S, deadline: T_S,
            links: T_A, pins: T_A, hlinks: T_A, hpins: T_A,
            steps: v => T_A(v, x => { const o = T_O(x); return { t: T_S(o.t), done: !!o.done }; }).filter(x => x.t).slice(0, 12),
            ticks: v => Object.fromEntries(Object.entries(T_O(v)).map(([k, x]) => [k, !!x])) },
  downtime: { kind: T_S, outcome: T_S, whisper: T_S, whisperShared: v => !!v, period: T_S, status: T_S, codexEntry: T_S,
              goal: v => Math.round(T_N(v, 0, 0, 12)), progress: v => Math.round(T_N(v, 0, 0, 12)) },
  clocks: { size: v => Math.round(T_N(v, 6, 2, 12)), filled: v => Math.round(T_N(v, 0, 0, 12)) },
  history: { slots: v => [...new Set(T_A(v, x => T_N(x, -1)).filter(n => n >= 0))], setBy: T_S, notes: T_OS,
             recap: v => { const r = T_O(v); return r.text ? { text: T_S(r.text), by: T_S(r.by), at: T_S(r.at) } : null; } },
  characters: { charName: T_S, className: T_S, level: v => Math.round(T_N(v, 1, 1, 20)) },
  feed: { kind: T_S, link: T_S },
  purse: { gold: v => Math.round(T_N(v, 0, -1e12, 1e12)), silver: v => Math.round(T_N(v, 0, -1e12, 1e12)), copper: v => Math.round(T_N(v, 0, -1e12, 1e12)),
           // a log line is text (older) or { t, k }: kept exactly, so the oldest lines can be trimmed
           log: v => T_A(v, x => typeof x === 'string' ? x : (x && typeof x === 'object' && typeof x.t === 'string') ? (typeof x.k === 'string' ? { t: x.t, k: x.k } : { t: x.t }) : '').filter(Boolean),
           who: T_S },
  templates: { list: v => T_A(v, x => { const o = T_O(x); return { kind: T_S(o.kind), title: T_S(o.title), detail: T_S(o.detail) }; }) },
  asks: { q: T_S, a: T_S, aAt: T_S },
  prep: { notes: T_S },
  meta: { date: T_S, slots: v => [...new Set(T_A(v, x => T_N(x, -1)).filter(n => n >= 0))], setBy: T_S, stops: T_A, here: T_S, text: T_S, by: T_S },
};
// the same rules serve a collection's DM half and a player's own copies
const RULE_OF = { codex_dm: 'codex', private: 'codex', atlas_dm: 'atlas', quests_dm: 'quests', downtime_dm: 'downtime',
  clocks_dm: 'clocks', notes: 'notes', whispers: 'whispers' };
const voteSlots = v => Object.fromEntries(Object.entries(T_O(v)).map(([sid, m]) =>
  [sid, Object.fromEntries(Object.entries(T_O(m)).map(([k, x]) => [k, k === 'reasons' ? T_OS(x) : T_VOTE(x)]).filter(([, x]) => x !== undefined))]));
export function tidy_(coll, id, raw){
  if (!raw || typeof raw !== 'object') return raw;
  const d = { ...raw }, kind = RULE_OF[coll] || coll;
  if (kind === 'polls' || kind === 'recurring'){ if ('slots' in d) d.slots = voteSlots(d.slots); return d; }
  // meta holds odd-shaped records (the web layout keeps positions under "at"), so it gets its own rules only
  const rules = kind === 'meta' ? RULES.meta : { ...RULES.common, ...(RULES[kind] || {}) };
  for (const k of Object.keys(d)) if (rules[k]) d[k] = rules[k](d[k]);
  if (kind === 'history' && !/^\d{4}-\d{2}-\d{2}$/.test(d.date || '') && /^\d{4}-\d{2}-\d{2}$/.test(id)) d.date = id;
  if (kind === 'clocks' && 'filled' in d && 'size' in d) d.filled = Math.min(d.filled, d.size);
  return d;
}
const collOf = ref => { const p = ref && (ref.parent ? ref.parent.path : ref.coll); return p ? String(p).split('/').pop() : ''; };
const tidyDoc = d => {
  const coll = collOf(d.ref);
  return { id: d.id, ref: d.ref, metadata: d.metadata, exists: () => d.exists(),
           data: (...a) => tidy_(coll, d.id, d.data(...a)), get: k => { const x = tidy_(coll, d.id, d.data()); return x ? x[k] : undefined; } };
};

// ---------------------------------------------------------------- loading + wrapped calls
function clean(s){
  if (!s) return s;
  if (!Array.isArray(s.docs)) return typeof s.data === 'function' && s.ref ? tidyDoc(s) : s;   // one record
  const docs = s.docs.filter(d => !hidden(d.id)).map(tidyDoc);
  return { docs, size: docs.length, empty: !docs.length, metadata: s.metadata, query: s.query,
           forEach: (cb, t) => docs.forEach(cb, t),
           docChanges: o => s.docChanges(o).filter(c => !hidden(c.doc.id)).map(c => ({ ...c, type: c.type, doc: tidyDoc(c.doc) })) };
}
let waiting = 0, ready = !FB;
function settle(){
  if (ready || --waiting > 0) return;
  ready = true;
  document.documentElement.classList.remove('fn-loading');
  document.dispatchEvent(new Event('fn-ready'));
}
export const fnReady = () => ready;
export const onSnapshot = (ref, next, fail) => {
  let first = true; waiting++;
  const once = () => { if (first){ first = false; settle(); } };
  return fs.onSnapshot(ref,
    snap => { try { next(clean(snap)); } finally { once(); } },
    err  => { once(); dbTrouble(err, 'A live list stopped updating:'); if (typeof fail === 'function') fail(err); });
};
export const setDoc    = (...a) => fs.setDoc(...a).catch(e => { dbTrouble(e, 'Save failed:'); throw e; });
export const deleteDoc = (...a) => fs.deleteDoc(...a).catch(e => { dbTrouble(e, 'Delete failed:'); throw e; });
export const getDoc    = (...a) => fs.getDoc(...a).then(clean, e => { dbTrouble(e, 'Read failed:'); throw e; });
export const getDocs   = (...a) => fs.getDocs(...a).then(clean, e => { dbTrouble(e, 'Read failed:'); throw e; });
// backups read straight from the server, so one taken offline fails loudly
export const getDocsFresh = (...a) => (fs.getDocsFromServer || fs.getDocs)(...a).then(clean, e => { dbTrouble(e, 'Read failed:'); throw e; });
// optional lists (the feed, clocks, the purse) fail quietly: older rules may not include them
export const watchQuiet = (ref, next) => fs.onSnapshot(ref, s => next(clean(s)), e => { console.warn('Optional list unavailable:', codeOf(e)); next(null); });
// one collection, straight from the server, without a fuss if it's not ours to read
export async function readRaw(name){
  try { const s = await (fs.getDocsFromServer || fs.getDocs)(collection(db, name)); return { ok: true, docs: s.docs.filter(d => !hidden(d.id)) }; }
  catch (e){ return { ok: false, code: codeOf(e) }; }
}
// a segmented progress clock, as an SVG string
export const NATION_HUE = { water: '#5aa7d6', earth: '#7fae55', fire: '#e2683a', air: '#e8b04a', spirit: '#a58bd6', none: '#e7bd6a' };
export function clockSVG(size, filled, color = '#e7bd6a'){
  const n = Math.max(2, Math.min(12, size | 0)), f = Math.max(0, Math.min(n, filled | 0));
  const R = 39, c = 42; let p = '';
  for (let i = 0; i < n; i++){
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const x0 = c + R * Math.cos(a0), y0 = c + R * Math.sin(a0), x1 = c + R * Math.cos(a1), y1 = c + R * Math.sin(a1);
    p += `<path d="M${c} ${c} L${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${i < f ? color : 'rgba(255,255,255,.07)'}" stroke="#14111a" stroke-width="2.6"/>`;
  }
  return `<svg class="face" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="41" fill="#14111a"/>${p}` +
    `<circle cx="42" cy="42" r="40.5" fill="none" stroke="${color}" stroke-opacity=".55" stroke-width="1.4"/><circle cx="42" cy="42" r="3" fill="#14111a"/></svg>`;
}
// quiet versions, for probing what this device is allowed to do
const q = {
  get:  r => fs.getDoc(r),
  getS: r => (fs.getDocFromServer || fs.getDoc)(r),
  list: r => (fs.getDocsFromServer || fs.getDocs)(r),
  set:  (r, d, o) => fs.setDoc(r, d, o || {}),
  del:  r => fs.deleteDoc(r),
};

// =====================================================================
//  WHO IS THIS? — sign-in, membership, the DM key
// =====================================================================
export const SEC = {
  mode: unset ? 'unset' : (FB ? 'checking' : 'offline'),   // 'open' | 'locked' once known
  authOK: false, uid: null, why: '',
  member: null, name: null,
  dm: false,          // this device holds a working DM key (locked mode only)
  vault: false,       // the DM's secrets live in their own collections
};
export const vaultOn = () => SEC.mode === 'locked' && SEC.vault;
const dmCap = () => SEC.mode === 'locked' && SEC.dm;

function deviceLabel(){
  const u = navigator.userAgent;
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android'
    : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'a device';
  const br = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome'
    : /Safari\//.test(u) ? 'Safari' : 'a browser';
  return `${br} on ${os}`;
}

async function signIn(){
  if (!auth || !AU) { SEC.why = 'auth-unavailable'; return; }
  const user = await new Promise(res => { const off = AU.onAuthStateChanged(auth, u => { off(); res(u); }); });
  if (user){ SEC.uid = user.uid; SEC.authOK = true; return; }
  try { const c = await AU.signInAnonymously(auth); SEC.uid = c.user.uid; SEC.authOK = true; }
  catch (e){ SEC.why = codeOf(e) || 'sign-in-failed'; console.warn('Sign-in failed:', e); }
}

async function findMembership(){
  if (!SEC.uid) return;
  try {
    const m = await q.get(doc(db, 'members', SEC.uid));
    if (m.exists()){ SEC.member = m.data(); SEC.name = SEC.member.name || null; }
  } catch (e){ /* older rules have no members collection at all */ }
}

async function canReadCampaign(){
  try { await q.getS(doc(db, 'meta', 'official')); return 'yes'; }
  catch (e){ const c = codeOf(e); return c === 'permission-denied' ? 'no' : 'unknown'; }
}

async function checkDM(){
  SEC.dm = false;
  if (!SEC.uid) return;
  try {
    const k = await q.get(doc(db, 'dmkeys', SEC.uid));
    if (!k.exists()) return;
    // the key on file must still be the one in the rules
    await q.list(query(collection(db, 'meta_dm'), limit(1)));
    SEC.dm = true;
  } catch (e){ SEC.dm = false; }
}

async function readSecurity(){
  try { const s = await q.get(doc(db, 'meta', 'security')); SEC.vault = !!(s.exists() && s.data().vault); } catch (e){}
}

// ---------------------------------------------------------------- the gate
function gateEl(){
  let g = document.getElementById('fnGate');
  if (!g){
    g = document.createElement('div'); g.id = 'fnGate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true');
    document.body.appendChild(g);
  }
  document.documentElement.classList.add('fn-gated');
  return g;
}
function gateClose(){ document.getElementById('fnGate')?.remove(); document.documentElement.classList.remove('fn-gated'); }
// DM view for this tab (start-up turns it off again if the key on file doesn't check out)
function dmViewOn(){ try { sessionStorage.setItem('fn-dm', 'yes'); sessionStorage.removeItem('fn-preview'); } catch (e){} }

function gateFrame(inner){
  return `<div class="gcard">
    <svg class="gseal" viewBox="0 0 64 64" aria-hidden="true"><use href="fn-icons.svg#fi-seal"/></svg>
    <div class="gkick">The Four Nations</div>
    ${inner}
  </div>`;
}

function gateTrouble(){
  const g = gateEl();
  const off = ['operation-not-allowed', 'admin-restricted-operation', 'configuration-not-found'].includes(SEC.why);
  g.innerHTML = gateFrame(`
    <h1>The doors are locked</h1>
    <p>${off
      ? 'The campaign is locked, but signing in isn’t switched on in Firebase yet. Whoever set the app up needs to turn on <strong>Anonymous</strong> sign-in: Firebase console → Authentication → Sign-in method (README, “Locking it down”, step 1).'
      : 'This device couldn’t sign in to Firebase (' + esc(SEC.why || 'unknown') + '). Check the connection and reload.'}</p>
    <button class="gbtn" onclick="location.reload()">Try again</button>`);
}

// Locked rules let any signed-in device look up a name; rules that have run out
// (Firebase's 30-day test mode) refuse even that.
async function everyoneShutOut(){
  try { await q.getS(doc(db, 'names', '~probe')); return false; }
  catch (e){ return codeOf(e) === 'permission-denied'; }
}
function gateClosed(){
  const g = gateEl();
  g.innerHTML = gateFrame(`
    <h1>The doors have swung shut</h1>
    <p>The campaign’s database has stopped letting anyone in. Almost always this means its rules have run out
      (Firebase’s test mode only lasts 30 days). Nothing is lost. Whoever set the app up can fix it in a minute.</p>
    <div id="gcSteps" hidden>
      <p class="gopt" style="text-align:left">Choose the two keys, make the rules, then in the Firebase console open
        <strong>Firestore Database → Rules</strong>, paste them over everything there and press <strong>Publish</strong>.
        Then reload, come in as the DM, and finish on the Hearth’s Security card (README, “Locking it down”).</p>
      <label class="gfld">Party key <span class="gopt">— everyone gets this one</span><input id="gcParty" autocomplete="off" spellcheck="false" placeholder="at least 6 characters"></label>
      <label class="gfld">DM key <span class="gopt">— yours alone</span><input id="gcDm" autocomplete="off" spellcheck="false" placeholder="at least 10 characters, different"></label>
      <button class="gbtn" id="gcMake">Make the rules</button>
      <textarea id="gcOut" readonly hidden style="width:100%; height:150px; margin-top:12px; font:11px/1.4 ui-monospace, Menlo, monospace; background:rgba(0,0,0,.35); color:var(--fn-ink); border:1px solid var(--fn-line); border-radius:5px; padding:8px; box-sizing:border-box"></textarea>
      <button class="gbtn ghost" id="gcCopy" hidden>Copy the rules</button>
    </div>
    <div class="gsay" id="gSay"></div>
    <button class="gbtn" id="gcFix">I run the app: show me how</button>
    <button class="gbtn ghost" onclick="location.reload()">Try again</button>`);
  const $g = id => g.querySelector('#' + id), say = (t, bad) => { $g('gSay').textContent = t; $g('gSay').classList.toggle('bad', !!bad); };
  $g('gcFix').addEventListener('click', () => { $g('gcSteps').hidden = false; $g('gcFix').hidden = true; $g('gcParty').focus(); });
  $g('gcMake').addEventListener('click', async () => {
    const pk = $g('gcParty').value.trim(), dk = $g('gcDm').value.trim();
    if (pk.length < 6) return say('The party key needs at least 6 characters.', true);
    if (dk.length < 10) return say('The DM key needs at least 10 characters (a few words is best).', true);
    if (pk === dk) return say('The two keys must be different.', true);
    if (!firebaseConfig.projectId || String(firebaseConfig.projectId).includes('PASTE_ME')) return say('config.js isn’t filled in: the rules are tied to your project.', true);
    const out = rulesText({ partyCode: await keyCode(pk), dmCode: await keyCode(dk) });
    $g('gcOut').value = out; $g('gcOut').hidden = false; $g('gcCopy').hidden = false;
    $g('gcCopy').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    say('Write both keys down somewhere safe, then paste these into Firebase.');
  });
  $g('gcCopy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($g('gcOut').value); say('Copied. Now paste them into Firebase and Publish.'); }
    catch (e){ $g('gcOut').select(); say('Select-all is done: copy it with Ctrl/Cmd + C.'); }
  });
}

// Ask for the party key (and a name) until this device is in the party.
function gate(opts = {}){
  return new Promise(resolve => {
    const g = gateEl();
    const names = [...ROSTER];
    const rejoin = !!opts.rejoin;
    g.innerHTML = gateFrame(`
      <h1>${rejoin ? 'The party key has changed' : 'Who goes there?'}</h1>
      <p>${rejoin
        ? 'Enter the new party key to carry on. Ask your DM or whoever runs the app if you don’t have it.'
        : 'This campaign is for the party only. Say who you are and enter the party key. This device will remember you.'}</p>
      ${rejoin ? '' : `<label class="gfld">I am
        <select id="gName"><option value="" disabled selected>choose…</option>
          ${names.map(n => `<option>${esc(n)}</option>`).join('')}
          <option value="${DM_NAME}">The DM</option></select></label>`}
      <label class="gfld">Party key <input id="gKey" type="password" autocomplete="current-password" spellcheck="false"></label>
      <label class="gfld" id="gDmRow" ${rejoin && SEC.name === DM_NAME ? '' : 'hidden'}>DM key <span class="gopt">${rejoin ? '(only if that changed too)' : '(if this is a new device of yours)'}</span>
        <input id="gDm" type="password" autocomplete="off" spellcheck="false"></label>
      <button class="gbtn" id="gGo">${rejoin ? 'Carry on' : 'Come in'}</button>
      <div class="gsay" id="gSay" role="status"></div>`);
    const $g = id => g.querySelector('#' + id);
    $g('gName')?.addEventListener('change', () => { $g('gDmRow').hidden = $g('gName').value !== DM_NAME; });
    const say = (t, bad) => { $g('gSay').textContent = t; $g('gSay').classList.toggle('bad', !!bad); };
    const go = async () => {
      const key = $g('gKey').value.trim();
      const name = rejoin ? SEC.name : ($g('gName').value || '');
      const dmKey = ($g('gDm')?.value || '').trim();
      if (!name) return say('Choose your name first.', true);
      if (!key) return say('Enter the party key.', true);
      say('Checking…');
      try {
        if (rejoin){
          await q.set(doc(db, 'members', SEC.uid), { key, at: iso() }, { merge: true });
          if (dmKey){
            try { await setDMKey(dmKey); dmViewOn(); }
            catch (e){ $g('gKey').value = key; $g('gDm').value = ''; return say('The party key worked, but that isn’t the DM key. Try again, or leave it empty to carry on.', true); }
          }
          gateClose(); return resolve('in');
        }
        const res = await join(name, key, dmKey);
        // the DM came in with their key: open on the DM's view, as pressing ✦ DM's eyes would
        if (res === 'in'){ if (dmKey) dmViewOn(); gateClose(); return resolve('in'); }
        // the name is already in use on another device: ask to be let in
        // (filing the request checks the party key, so a wrong one stops here)
        await q.set(doc(db, 'players', name, 'requests', SEC.uid), { key, at: iso(), device: deviceLabel() });
        waitForApproval(name, key, resolve);
      } catch (e){
        console.warn('Join refused:', e);
        say(codeOf(e) === 'permission-denied'
          ? (dmKey ? 'That party key or DM key wasn’t right.' : 'That isn’t the party key.')
          : 'Couldn’t reach the database. Check the connection and try again.', true);
      }
    };
    $g('gGo').addEventListener('click', go);
    $g('gKey').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    setTimeout(() => ($g('gName') || $g('gKey')).focus(), 50);
  });
}

async function join(name, key, dmKey){
  const nameRef = doc(db, 'names', name), memRef = doc(db, 'members', SEC.uid);
  let taken = false, mine = false;
  try {
    const n = await q.get(nameRef);
    if (n.exists()){ taken = true; mine = (n.data().uids || []).includes(SEC.uid); }
  } catch (e){}
  const member = { name, key, at: iso(), device: deviceLabel() };
  if (taken && !mine && !dmKey) return 'taken';
  const b = writeBatch(db);
  if (!taken) b.set(nameRef, { uids: [SEC.uid] });
  b.set(memRef, member);
  if (dmKey) b.set(doc(db, 'dmkeys', SEC.uid), { key: dmKey, at: iso() });
  await b.commit();
  SEC.member = member; SEC.name = name;
  return 'in';
}

function waitForApproval(name, key, resolve){
  const g = gateEl();
  g.innerHTML = gateFrame(`
    <h1>Waiting at the door</h1>
    <p><strong>${esc(name)}</strong> is already signed in on another device. To make sure it’s really you,
      open the app there and tap <em>Let it in</em>, or ask the DM to.</p>
    <p class="gopt">This page carries on by itself once you’re let in.</p>
    <div class="gsay" id="gSay"></div>
    <button class="gbtn ghost" id="gBack">Choose a different name</button>`);
  const req = doc(db, 'players', name, 'requests', SEC.uid);
  const stop = fs.onSnapshot(doc(db, 'names', name), async n => {
    if (!n.exists() || !(n.data().uids || []).includes(SEC.uid)) return;
    stop();
    try { await join(name, key, ''); gateClose(); resolve('in'); }
    catch (e){ g.querySelector('#gSay').textContent = 'Let in, but joining failed — reload and try again.'; }
  }, () => {});
  g.querySelector('#gBack').addEventListener('click', () => { stop(); q.del(req).catch(() => {}); gate().then(resolve); });
}

// ---------------------------------------------------------------- start-up
async function boot(){
  if (!FB) return;
  if (!ready){ document.documentElement.classList.add('fn-loading'); }
  await signIn();
  await findMembership();
  const access = await canReadCampaign();
  if (SEC.member){
    SEC.mode = 'locked';
    if (access === 'no') await gate({ rejoin: true });
    try { localStorage.setItem('fn-mode', 'locked'); } catch (e){}
  } else if (access === 'yes'){
    SEC.mode = 'open';
    try { localStorage.setItem('fn-mode', 'open'); } catch (e){}
  } else if (access === 'no'){
    SEC.mode = 'locked';
    if (!SEC.authOK){ gateTrouble(); await new Promise(() => {}); }   // nothing to do but fix the setup
    if (await everyoneShutOut()){ SEC.mode = 'closed'; gateClosed(); await new Promise(() => {}); }
    await gate();
  } else {
    // offline and unsure: trust what this device saw last time
    SEC.mode = (localStorage.getItem('fn-mode') || 'open');
  }
  if (SEC.mode === 'locked'){
    await checkDM();
    await readSecurity();
    // the page's DM view needs a working DM key on this device
    if (!SEC.dm) try { sessionStorage.removeItem('fn-dm'); } catch (e){}
    // a player's own name, everywhere (the DM keeps choosing freely)
    if (SEC.name && SEC.name !== DM_NAME) try { localStorage.setItem('session-log-name', SEC.name); } catch (e){}
  }
}
await boot();
if (ROSTER_SKIPPED.length){
  console.warn('config.js ROSTER: left out', ROSTER_SKIPPED.join(', '));
  fnShout(`A name in config.js couldn’t be used and was left out: ${ROSTER_SKIPPED.join(', ')}. Change it in config.js.`, 'warn');
}

// ---------------------------------------------------------------- what's new, page by page
// The page menu marks each page with what has arrived there since this device last
// looked: new entries, quests, reveals, recaps… read from the feed once per visit.
// Your own doings don't count, and nothing is marked until a device has been here once.
const NEWS_PAGES = ['index', 'dashboard', 'codex', 'map', 'quests', 'downtime'];
const NEWS_KIND = { entry: 'codex', reveal: 'codex', pin: 'map', quest: 'quests', clock: 'quests', vote: 'quests', downtime: 'downtime',
  session: 'index', recap: 'dashboard', purse: 'dashboard', notice: 'dashboard' };
const pageOf = l => (String(l || '').match(/^(index|dashboard|codex|map|quests|downtime)\.html/) || [])[1] || '';
async function markNews(){
  const here = pageOf((location.pathname.split('/').pop() || 'index.html')) || 'index';
  const get = p => { try { return localStorage.getItem('fn-seen-' + p) || ''; } catch (e){ return ''; } };
  const put = (p, t) => { try { localStorage.setItem('fn-seen-' + p, t); } catch (e){} };
  const now = new Date().toISOString();
  if (!NEWS_PAGES.some(get)) NEWS_PAGES.forEach(p => put(p, now));      // first time here: start counting from now
  put(here, now);
  if (!db || !FB) return;
  const s = await fs.getDocs(query(collection(db, 'feed'), orderBy('at', 'desc'), limit(30))).then(clean).catch(() => null);
  if (!s) return;
  const me = SEC.name || (() => { try { return localStorage.getItem('session-log-name') || ''; } catch (e){ return ''; } })();
  const counts = {};
  let latestHere = now;
  s.forEach(d => {
    const x = d.data(), p = pageOf(x.link) || NEWS_KIND[x.kind] || '';
    // another device's clock may run ahead: what's here now counts as seen, whatever its time
    if (p === here && (x.at || '') > latestHere) latestHere = x.at;
    if (!p || p === here || (me && x.by === me)) return;
    const since = get(p);
    if (since && (x.at || '') > since) counts[p] = (counts[p] || 0) + 1;
  });
  if (latestHere > now) put(here, latestHere);
  let any = 0;
  document.querySelectorAll('#pnMenu a[href]').forEach(a => {
    const n = counts[pageOf(a.getAttribute('href'))] || 0;
    a.querySelector('.fn-new')?.remove();
    if (n){ any += n; a.insertAdjacentHTML('beforeend', `<span class="fn-new" title="${n} new since you last looked">${n > 9 ? '9+' : n}</span>`); }
  });
  const tab = document.getElementById('pnTab');
  if (tab){ tab.classList.toggle('has-new', any > 0); if (any) tab.setAttribute('aria-label', `Pages (${any} new elsewhere)`); }
}
if (SEC.mode !== 'closed') markNews().catch(e => console.warn('What’s-new marks skipped:', e));


// =====================================================================
//  QUICK SEARCH — Ctrl/Cmd + K on any page, or the top of the page menu:
//  entries, quests, pins, downtime and the pages themselves, exactly as far
//  as this reader may see them, and straight there with Enter.
// =====================================================================
const QS_PAGES = [['dashboard.html', 'The Hearth', 'the whole campaign'], ['index.html', 'Session Log', 'when we play'],
  ['codex.html', 'The Codex', 'what we know'], ['map.html', 'The Atlas', 'where it happened'],
  ['quests.html', 'The Board', 'quests, votes and clocks'], ['downtime.html', 'Downtime', 'between sessions']];
const QS_KIND = { person: 'Person', place: 'Place', faction: 'Faction', relic: 'Relic', creature: 'Creature', lore: 'Lore' };
let qsIndex = null, qsAt = 0;
const dmEyesOn = () => { try { return sessionStorage.getItem('fn-dm') === 'yes' && sessionStorage.getItem('fn-preview') !== 'yes'; } catch (e){ return false; } };
const plainText = (detail, shown, all) => all
  ? String(detail || '').replace(PASSAGE, (m, b) => b)
  : blankUnshown(detail, shown).replace(PASSAGE, (m, b) => BLANK.test(b) ? ' ' : b);
async function qsBuild(){
  const items = QS_PAGES.map(([href, t, d]) => ({ kind: 'Page', t, d, href, hay: (t + ' ' + d).toLowerCase() }));
  if (!db) return items;
  const meName = SEC.name || (() => { try { return localStorage.getItem('session-log-name') || ''; } catch (e){ return ''; } })();
  // in an open campaign the DM's view is the password lock; in a locked one, the DM key
  const dm = dmEyesOn() && (SEC.mode !== 'locked' || SEC.dm);
  const get = async n => { const o = {}; try { (await fetchColl(n, { quiet: true })).forEach(d => { o[d.id] = d.data(); }); } catch (e){} return o; };
  const [cx, at, qu, dt] = await Promise.all(['codex', 'atlas', 'quests', 'downtime'].map(get));
  const seeEntry = e => dm || (!e.secret && (!e.private || e.private === meName));
  for (const [id, e] of Object.entries(cx)){
    if (!seeEntry(e) || !e.name) continue;
    items.push({ kind: QS_KIND[e.kind] || 'Entry', t: e.name, d: e.gist || '', href: 'codex.html#' + encodeURIComponent(id), nation: e.nation,
      hay: [e.name, ...(e.aliases || []), ...(e.tags || []), e.gist, plainText(e.detail, e.shown, dm)].join(' ').toLowerCase() });
  }
  for (const [id, p] of Object.entries(at)){
    const e = p.entry && cx[p.entry];
    if (!dm && (p.secret || (e && !seeEntry(e)))) continue;
    const t = p.label || (e && seeEntry(e) && e.name) || 'A place';
    items.push({ kind: 'Pin', t, d: p.note || '', href: 'map.html#' + encodeURIComponent(id), nation: p.nation, hay: [t, p.note].join(' ').toLowerCase() });
  }
  for (const [id, q] of Object.entries(qu)){
    if ((!dm && q.secret) || !q.title) continue;
    items.push({ kind: 'Quest', t: q.title, d: q.gist || q.giver || '', href: 'quests.html#' + encodeURIComponent(id), nation: q.nation,
      hay: [q.title, q.gist, q.giver, q.reward, q.detail, ...(Array.isArray(q.steps) ? q.steps.map(x => x && x.t) : [])].join(' ').toLowerCase() });
  }
  for (const [id, a] of Object.entries(dt)){
    if (!a.title) continue;
    const heard = dm || a.by === meName || a.whisperShared;
    items.push({ kind: 'Downtime', t: a.title, d: a.by || '', href: 'downtime.html#' + encodeURIComponent(id),
      hay: [a.title, a.by, a.detail, a.outcome, heard ? a.whisper : ''].join(' ').toLowerCase() });
  }
  return items;
}
function qsRank(items, text){
  const toks = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!toks.length) return items.filter(x => x.kind === 'Page');
  return items.map(x => {
    const t = x.t.toLowerCase(); let sc = 0;
    for (const k of toks){
      if (t.startsWith(k)) sc += 12; else if (t.split(/\s+/).some(w => w.startsWith(k))) sc += 9; else if (t.includes(k)) sc += 6;
      else if (x.hay.includes(k)) sc += 2; else return null;
    }
    return { ...x, sc: sc - (x.kind === 'Page' ? 3 : 0) };
  }).filter(Boolean).sort((a, b) => b.sc - a.sc || a.t.localeCompare(b.t)).slice(0, 14);
}
export async function quickSearch(){
  let m = document.getElementById('fnQS');
  if (!m){
    m = document.createElement('div'); m.id = 'fnQS'; m.className = 'fn-modal qs'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Quick search');
    m.innerHTML = `<div class="fn-modal-card"><div class="qs-bar"><svg class="fi" aria-hidden="true"><use href="fn-icons.svg#fi-search"/></svg>
        <input id="qsIn" type="search" autocomplete="off" spellcheck="false" placeholder="Search entries, quests, pins, downtime, pages…" aria-label="Search">
        <kbd>Esc</kbd></div><ul class="qs-list" id="qsList" role="listbox"></ul><div class="qs-foot" id="qsFoot"></div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m) qsClose(); });
  }
  const opener = document.activeElement;
  m.hidden = false;
  const input = m.querySelector('#qsIn'), list = m.querySelector('#qsList'), foot = m.querySelector('#qsFoot');
  input.value = ''; let cur = 0, shown = [];
  const go = x => { if (!x) return; qsClose();
    const here = location.pathname.split('/').pop() || 'index.html', [page, hash] = x.href.split('#');
    if (page === here && hash !== undefined){ if (location.hash.slice(1) === hash) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = hash; }
    else location.href = x.href; };
  const draw = () => {
    shown = qsRank(qsIndex || QS_PAGES.map(([href, t, d]) => ({ kind: 'Page', t, d, href, hay: (t + ' ' + d).toLowerCase() })), input.value);
    cur = Math.min(cur, Math.max(0, shown.length - 1));
    list.innerHTML = shown.length ? shown.map((x, i) => `<li role="option" aria-selected="${i === cur}" class="${i === cur ? 'on' : ''}" data-i="${i}">
        <span class="qk">${esc(x.kind)}</span><span class="qt">${esc(x.t)}</span>${x.d ? `<span class="qd">${esc(String(x.d).slice(0, 90))}</span>` : ''}</li>`).join('')
      : `<li class="none">Nothing matches that.</li>`;
    list.querySelectorAll('li[data-i]').forEach(li => { li.addEventListener('click', () => go(shown[Number(li.dataset.i)])); li.addEventListener('mousemove', () => { if (cur !== Number(li.dataset.i)){ cur = Number(li.dataset.i); draw(); } }); });
  };
  input.oninput = () => { cur = 0; draw(); };
  input.onkeydown = e => {
    if (e.key === 'ArrowDown'){ e.preventDefault(); cur = Math.min(shown.length - 1, cur + 1); draw(); list.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); cur = Math.max(0, cur - 1); draw(); list.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter'){ e.preventDefault(); go(shown[cur]); }
    else if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); qsClose(); }
  };
  m._opener = opener;
  draw(); input.focus();
  if (!qsIndex || Date.now() - qsAt > 120000){
    foot.textContent = 'Gathering the campaign…';
    qsIndex = await qsBuild(); qsAt = Date.now();
    foot.textContent = `${qsIndex.length - QS_PAGES.length} things to find · ↑↓ to choose, Enter to go`;
    draw();
  }
}
function qsClose(){ const m = document.getElementById('fnQS'); if (!m || m.hidden) return; m.hidden = true; m._opener?.focus?.(); }
// the keys, and a place at the top of the page menu
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k'){ e.preventDefault(); quickSearch(); }
});
try {
  const menu = document.getElementById('pnMenu');
  if (menu && !menu.querySelector('.qs-open')){
    const b = document.createElement('button'); b.type = 'button'; b.className = 'qs-open';
    b.innerHTML = `<span class="em"><svg class="fi" aria-hidden="true"><use href="fn-icons.svg#fi-search"/></svg></span><span class="nm">Search everything</span><span class="ds">${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}</span>`;
    b.addEventListener('click', () => { document.getElementById('pagenav')?.classList.remove('open'); quickSearch(); });
    menu.prepend(b);
  }
} catch (e){}

// fallbacks so the loading bar never sticks
if (!ready){
  setTimeout(() => { if (!ready && waiting === 0){ waiting = 1; settle(); } }, 0);
  setTimeout(() => { if (!ready){ waiting = 1; settle(); } }, 12000);
}

// lock the "who are you" pickers to the signed-in name, once the page has drawn
// "the DM" in a page's name list, so the DM writes as the DM (added once, the moment the DM is known)
export function fnOfferDM(select){
  if (!select || [...select.options].some(o => o.dataset.dm)) return null;
  const n = localStorage.getItem('session-log-dm-name') || 'the DM';
  const o = document.createElement('option'); o.value = n; o.textContent = n + ' (DM)'; o.dataset.dm = '1';
  select.appendChild(o); return o;
}
export function pinIdentity(...selects){
  if (SEC.mode !== 'locked' || !SEC.name || SEC.name === DM_NAME) return;
  for (const el of selects){
    if (!el) continue;
    if (![...el.options].some(o => o.value === SEC.name)){
      const o = document.createElement('option'); o.value = o.textContent = SEC.name; el.appendChild(o);
    }
    el.value = SEC.name; el.disabled = true; el.title = 'Signed in as ' + SEC.name;
    el.dispatchEvent(new Event('change'));
  }
}

// ---------------------------------------------------------------- the DM key
async function setDMKey(key){
  try { await q.set(doc(db, 'dmkeys', SEC.uid), { key, at: iso() }); }
  catch (e){
    // an old key left on this device (from before the key changed): clear it, then try again
    if (codeOf(e) !== 'permission-denied') throw e;
    await q.del(doc(db, 'dmkeys', SEC.uid)).catch(() => {});
    await q.set(doc(db, 'dmkeys', SEC.uid), { key, at: iso() });
  }
}
export function askDMKey(lockCard, lockBad){
  lockCard(`
    <h2>DM's eyes only</h2>
    <p class="why">Enter the DM key. This device remembers it, so you only do this once here.</p>
    <div class="fld"><label for="dk">DM key</label><input id="dk" type="password" autocomplete="off" spellcheck="false"></div>
    <div class="row3"><button class="go" id="dkGo">Unlock</button><span class="say2" id="dkSay"></span></div>
    <div class="warn2"><strong>Checked by Firebase itself.</strong> Without this key, a device can’t read the DM’s
      notes, hidden entries or anything else held back, not even by digging in the browser.</div>`,
  c => {
    const go = async () => {
      const w = c.querySelector('#dkSay'); w.classList.remove('bad'); w.textContent = 'Checking…';
      const key = c.querySelector('#dk').value.trim();
      if (!key) return lockBad(w, 'Enter the DM key.');
      try {
        await setDMKey(key);
        sessionStorage.setItem('fn-dm', 'yes');
        w.textContent = 'Unlocked — reloading…';
        setTimeout(() => location.reload(), 350);
      } catch (e){ lockBad(w, codeOf(e) === 'permission-denied' ? 'That isn’t the DM key.' : 'Couldn’t reach the database.'); }
    };
    c.querySelector('#dkGo').addEventListener('click', go);
    c.querySelector('#dk').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    c.querySelector('#dk').focus();
  });
}
export async function forgetDMHere(){
  if (!SEC.uid) return;
  await q.del(doc(db, 'dmkeys', SEC.uid)).catch(() => {});
  sessionStorage.removeItem('fn-dm'); location.reload();
}
export async function leaveHere(){
  // this device forgets who it is: the next visit asks again
  if (SEC.uid) await q.del(doc(db, 'members', SEC.uid)).catch(() => {});
  if (SEC.uid) await q.del(doc(db, 'dmkeys', SEC.uid)).catch(() => {});
  try { sessionStorage.clear(); localStorage.removeItem('fn-mode'); } catch (e){}
  if (auth && AU) await AU.signOut(auth).catch(() => {});
  location.reload();
}

// =====================================================================
//  THE VAULT — the DM's secrets kept apart from what players can read
// =====================================================================
// What belongs to the DM alone in each collection.
const SPLIT = {
  codex:    { dm: ['dmNote', 'flagged'] },
  atlas:    { dm: ['dmNote'] },
  quests:   { dm: ['dmNote', 'flagged'] },
  downtime: { dm: ['dmNote'] },
  clocks:   { dm: ['dmNote'] },
};
export const VAULTED = Object.keys(SPLIT);
// fields that read the same for everyone and can change on their own (see vaultPatch)
const LIGHT = { quests: ['ticks'], clocks: ['filled'], downtime: ['progress'], codex: ['notes'] };
const PASSAGE = /\|\|([^|]{1,600})\|\|/g;
const BLANK = /^ +$/;
const blankOf = body => ' '.repeat(Math.max(4, Math.min(48, String(body).length)));
export const hasHiddenText = detail => [...String(detail || '').matchAll(PASSAGE)].some(m => BLANK.test(m[1]));
function unshownCount(detail, shown){
  const s = new Set(shown || []); let n = -1, c = 0;
  String(detail || '').replace(PASSAGE, () => { n++; if (!s.has(n)) c++; return ''; });
  return c;
}
function blankUnshown(detail, shown){
  const s = new Set(shown || []); let n = -1;
  return String(detail || '').replace(PASSAGE, (m, body) => { n++; return s.has(n) ? m : '||' + blankOf(body) + '||'; });
}
function tidy(o){
  const out = {};
  for (const [k, v] of Object.entries(o || {})) if (v !== undefined && !isDel(v)) out[k] = v;
  return out;
}
// Links that point at something hidden would give it away (even just "Iroh
// leads ___"), so they travel on the DM's side until it's revealed.
function hiddenIds(name, except){
  const out = new Set(), m = CACHE[name];
  if (m) for (const [id, d] of m) if (id !== except && (d.secret || d.private)) out.add(id);
  return out;
}
function refsOf(name, full, id){
  const hc = hiddenIds('codex', name === 'codex' ? id : null), ha = hiddenIds('atlas', name === 'atlas' ? id : null);
  const r = { pub: {}, dm: {} };
  const part = (field, hid, hfield) => {
    if (!Array.isArray(full[field])) return;
    r.pub[field] = full[field].filter(k => !hid.has(k));
    const h = full[field].filter(k => hid.has(k));
    if (h.length) r.dm[hfield] = h;
  };
  if (name === 'codex' || name === 'quests') part('links', hc, 'hlinks');
  if (name === 'quests') part('pins', ha, 'hpins');
  if (name === 'codex' && full.rels && typeof full.rels === 'object'){
    r.pub.rels = {}; const h = {};
    for (const [k, v] of Object.entries(full.rels)) (hc.has(k) ? h : r.pub.rels)[k] = v;
    if (Object.keys(h).length) r.dm.hrels = h;
  }
  if (name === 'atlas' && full.entry && hc.has(full.entry)){ r.pub.entry = DELMARK; r.dm.hentry = full.entry; }
  return r;
}
function publicOf(name, full, id){
  const p = { ...full, ...refsOf(name, full, id).pub };
  delete p.secret;
  for (const f of (SPLIT[name]?.dm || [])) delete p[f];
  if (name === 'codex'){ delete p.private; if (typeof p.detail === 'string') p.detail = blankUnshown(p.detail, p.shown); }
  if (name === 'downtime'){ delete p.whisper; if (full.whisperShared && full.whisper) p.whisper = full.whisper; }
  return tidy(p);
}
function dmOf(name, full, id){
  const d = { ...refsOf(name, full, id).dm };
  for (const f of (SPLIT[name]?.dm || [])) if (full[f] !== undefined && full[f] !== '' && full[f] !== false && !isDel(full[f])) d[f] = full[f];
  if (name === 'codex' && typeof full.detail === 'string' && unshownCount(full.detail, full.shown)) d.detail = full.detail;
  return d;
}
function applyPatch(base, patch){
  const out = JSON.parse(JSON.stringify(base || {}));
  const walk = (t, p) => {
    for (const [k, v] of Object.entries(p)){
      if (isDel(v)) delete t[k];
      else if (v && typeof v === 'object' && !Array.isArray(v) && !(typeof v.isEqual === 'function')
               && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) walk(t[k], v);
      else if (v !== undefined) t[k] = (v && typeof v === 'object' && typeof v.isEqual !== 'function') ? JSON.parse(JSON.stringify(v)) : v;
    }
  };
  walk(out, patch || {});
  return out;
}

// where each record currently lives, and its merged contents
const CACHE = {}, WHERE = {};
const remember = (name, map, where) => { CACHE[name] = map; WHERE[name] = where; };

function privateOwners(){
  if (SEC.mode !== 'locked') return [];
  if (dmCap()) return [...ROSTER];
  return SEC.name && SEC.name !== DM_NAME ? [SEC.name] : [];
}
function sourcesFor(name){
  const out = [{ key: 'pub', ref: collection(db, name) }];
  if (SPLIT[name] && dmCap()) out.push({ key: 'dm', ref: collection(db, name + '_dm') });
  if (name === 'codex')    privateOwners().forEach(n => out.push({ key: 'priv:' + n, ref: collection(db, 'players', n, 'private') }));
  if (name === 'downtime') privateOwners().forEach(n => out.push({ key: 'wh:' + n, ref: collection(db, 'players', n, 'whispers') }));
  return out;
}
function mergeFor(name, st){
  const map = new Map(), where = new Map();
  for (const [id, d] of st.pub || []){ map.set(id, d); where.set(id, 'pub'); }
  for (const [id, d] of st.dm || []){
    if (map.has(id)){
      const base = map.get(id), m = { ...base, ...d };
      if (d.hlinks) m.links = [...new Set([...(base.links || []), ...d.hlinks])];
      if (d.hpins)  m.pins  = [...new Set([...(base.pins || []), ...d.hpins])];
      if (d.hrels)  m.rels  = { ...(base.rels || {}), ...d.hrels };
      if (d.hentry) m.entry = d.hentry;
      delete m.hlinks; delete m.hpins; delete m.hrels; delete m.hentry;
      map.set(id, m);
    } else { map.set(id, d); where.set(id, 'dm'); }
  }
  for (const k of Object.keys(st)){
    if (k.startsWith('priv:')){
      const owner = k.slice(5);
      for (const [id, d] of st[k]){ map.set(id, { ...d, private: owner }); where.set(id, 'priv:' + owner); }
    }
    if (k.startsWith('wh:')){
      const owner = k.slice(3);
      for (const [id, w] of st[k]){ const a = map.get(id); if (a && a.by === owner && w.text) map.set(id, { ...a, whisper: w.text }); }
    }
  }
  return { map, where };
}
function snapOf(map){
  const docs = [...map.entries()].map(([id, d]) => ({ id, exists: () => true, data: () => JSON.parse(JSON.stringify(d)), get: k => d[k] }));
  return { docs, size: docs.length, empty: !docs.length, forEach: (cb, t) => docs.forEach(cb, t) };
}

// A live, merged view of a collection: what this reader may see, all of it.
export function watchColl(name, next, fail){
  const parts = sourcesFor(name);
  const st = {}; let got = 0;
  const emit = () => {
    if (got < parts.length) return;
    const { map, where } = mergeFor(name, st);
    remember(name, map, where);
    next(snapOf(map));
  };
  const offs = parts.map(p => onSnapshot(p.ref, s => {
    if (!(p.key in st)) got++;
    st[p.key] = s.docs.map(d => [d.id, d.data()]);
    emit();
  }, e => {
    if (!(p.key in st)){ got++; st[p.key] = []; }
    if (p.key === 'pub' && typeof fail === 'function') fail(e);
    emit();
  }));
  return () => offs.forEach(o => o());
}
// The same, fetched once.
export async function fetchColl(name, opts = {}){
  const parts = sourcesFor(name), st = {};
  await Promise.all(parts.map(async p => {
    // only the shared part complains out loud; the rest are quiet extras
    try { const s = await (p.key === 'pub' && !opts.quiet ? getDocs(p.ref) : fs.getDocs(p.ref).then(clean));
          st[p.key] = s.docs.map(d => [d.id, d.data()]); }
    catch (e){ st[p.key] = []; if (p.key === 'pub') throw e; }
  }));
  const { map, where } = mergeFor(name, st);
  remember(name, map, where);
  return snapOf(map);
}

async function currentFull(name, id){
  if (CACHE[name]?.has(id)) return JSON.parse(JSON.stringify(CACHE[name].get(id)));
  const p = await q.get(doc(db, name, id)).catch(() => null);
  const d = dmCap() && SPLIT[name] ? await q.get(doc(db, name + '_dm', id)).catch(() => null) : null;
  const pd = p && p.exists() ? p.data() : null, dd = d && d.exists() ? d.data() : null;
  return pd || dd ? { ...(pd || {}), ...(dd || {}) } : null;
}
function whereOf(name, id){ return WHERE[name]?.get(id) || null; }

// Write a whole record, putting each part where it belongs.
export async function vaultPut(name, id, full, opts = {}){
  full = tidy(full);
  const force = !!opts.force;
  if (!SPLIT[name] || (!vaultOn() && !force)) return setDoc(doc(db, name, id), full);
  const was = whereOf(name, id);
  const dmw = dmCap();
  const before = CACHE[name]?.get(id);
  const hidBefore = !!(before && (before.secret || before.private));
  const hidNow = !!(full.secret || full.private);
  if (CACHE[name]) CACHE[name].set(id, full);
  await putParts(name, id, full, was, dmw, force);
  // something came into the open, or went out of it: links that point at it
  // move between the public and the DM's side
  if (dmw && !opts.noCascade && (name === 'codex' || name === 'atlas') && hidBefore !== hidNow) await reshelve(name, id);
}
async function reshelve(name, id){
  const jobs = [];
  for (const [oid, o] of CACHE.codex || []){
    if (oid === id || o.secret || o.private) continue;
    if ((name === 'codex' && ((o.links || []).includes(id) || (o.rels && id in o.rels))) || (name === 'atlas' && o.fromPin === id))
      jobs.push(['codex', oid, o]);
  }
  for (const [oid, o] of CACHE.quests || []){
    if (o.secret) continue;
    if ((name === 'codex' && (o.links || []).includes(id)) || (name === 'atlas' && (o.pins || []).includes(id))) jobs.push(['quests', oid, o]);
  }
  if (name === 'codex') for (const [oid, o] of CACHE.atlas || []){ if (!o.secret && o.entry === id) jobs.push(['atlas', oid, o]); }
  for (const [n, oid, o] of jobs) await vaultPut(n, oid, o, { noCascade: true });
}
async function putParts(name, id, full, was, dmw, force){
  // a player's private entry lives under their name
  if (name === 'codex' && full.private){
    const owner = full.private, rec = { ...full }; delete rec.private; delete rec.secret;
    await setDoc(doc(db, 'players', owner, 'private', id), rec);
    if (was === 'pub' || force) await q.del(doc(db, name, id)).catch(() => {});
    if (dmw) await q.del(doc(db, name + '_dm', id)).catch(() => {});
    return;
  }
  // a hidden record lives wholly on the DM's side
  if (full.secret){
    if (!dmw) throw Object.assign(new Error('Only the DM can hide things.'), { code: 'permission-denied' });
    await setDoc(doc(db, name + '_dm', id), full);
    await deleteDoc(doc(db, name, id));
    return;
  }
  // otherwise: the public part for everyone, the DM's part on the DM's side
  const pub = publicOf(name, full, id);
  await setDoc(doc(db, name, id), pub);
  if (dmw){
    const dm = dmOf(name, full, id);
    if (Object.keys(dm).length) await setDoc(doc(db, name + '_dm', id), dm);
    else await q.del(doc(db, name + '_dm', id)).catch(() => {});
    if (name === 'downtime' && full.by){
      const w = doc(db, 'players', full.by, 'whispers', id);
      if (full.whisper) await setDoc(w, { text: full.whisper, at: iso() });
      else await q.del(w).catch(() => {});
    }
  }
  if (was && was.startsWith('priv:')) await q.del(doc(db, 'players', was.slice(5), 'private', id)).catch(() => {});
}

// Change part of a record.
export async function vaultPatch(name, id, patch){
  if (!SPLIT[name] || !vaultOn()) return setDoc(doc(db, name, id), patch, { merge: true });
  const was = whereOf(name, id);
  // making something private, or telling the party, moves the whole record
  if (name === 'codex' && 'private' in patch){
    const next = applyPatch(await currentFull(name, id) || {}, patch);
    if (!next.private) delete next.private;
    return vaultPut(name, id, next);
  }
  if (!dmCap()){
    if (was && was.startsWith('priv:')){
      const p = { ...patch }; delete p.private; delete p.secret;
      return setDoc(doc(db, 'players', was.slice(5), 'private', id), p, { merge: true });
    }
    const cur = await currentFull(name, id);
    const p = { ...patch };
    if ('detail' in p && cur && hasHiddenText(cur.detail)){
      if (p.detail === cur.detail) delete p.detail;     // untouched: fine
      else {
        fnShout('Only the DM can rewrite this text: it has passages the party hasn’t seen yet.');
        throw Object.assign(new Error('hidden passages'), { code: 'failed-precondition' });
      }
    }
    for (const f of [...(SPLIT[name].dm), 'secret']) delete p[f];
    if (name === 'downtime' && 'whisperShared' in p){
      if (p.whisperShared && cur && cur.whisper) p.whisper = cur.whisper;
      if (!p.whisperShared) p.whisper = DELMARK;
    }
    return setDoc(doc(db, name, id), p, { merge: true });
  }
  const cur = await currentFull(name, id);
  // a small change to something already out in the open goes straight to its public part,
  // so the DM's tick and a player's tick made at the same moment both stay
  if (was === 'pub' && cur && !cur.secret && Object.keys(patch).length && Object.keys(patch).every(k => (LIGHT[name] || []).includes(k))){
    if (CACHE[name]) CACHE[name].set(id, applyPatch(cur, patch));
    return setDoc(doc(db, name, id), patch, { merge: true });
  }
  return vaultPut(name, id, applyPatch(cur || {}, patch));
}

export async function vaultDelete(name, id){
  if (!SPLIT[name] || !vaultOn()) return deleteDoc(doc(db, name, id));
  const was = whereOf(name, id);
  if (was && was.startsWith('priv:')) return deleteDoc(doc(db, 'players', was.slice(5), 'private', id));
  const cur = CACHE[name]?.get(id);
  await deleteDoc(doc(db, name, id));
  if (dmCap()){
    await q.del(doc(db, name + '_dm', id)).catch(() => {});
    if (name === 'downtime' && cur?.by) await q.del(doc(db, 'players', cur.by, 'whispers', id)).catch(() => {});
  }
}

// =====================================================================
//  THE FEED — what's happened, for "since you were last here"
// =====================================================================
export async function feedAdd(kind, text, link){
  if (!db || !text) return;
  const by = SEC.name || localStorage.getItem('session-log-name') || '';
  try { await q.set(doc(collection(db, 'feed')), { kind, text: String(text).slice(0, 200), link: link || '', by, at: iso() }); }
  catch (e){ console.warn('Feed note not saved:', e); }
}

// =====================================================================
//  DEVICE REQUESTS — someone wants to sign in under a name in use
// =====================================================================
function watchRequests(){
  if (SEC.mode !== 'locked' || !SEC.member) return;
  const names = dmCap() ? [...ROSTER, DM_NAME] : (SEC.name && SEC.name !== DM_NAME ? [SEC.name] : []);
  const seen = {};
  names.forEach(n => fs.onSnapshot(collection(db, 'players', n, 'requests'), s => {
    seen[n] = s.docs.map(d => ({ name: n, uid: d.id, ...d.data() }));
    paintRequests([].concat(...Object.values(seen)));
  }, () => {}));
}
function paintRequests(list){
  let el = document.getElementById('fnAsk');
  if (!list.length){ el?.remove(); return; }
  if (!el){ el = document.createElement('div'); el.id = 'fnAsk'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
  const r = list[0];
  el.innerHTML = `<div class="t"><svg class="fi" aria-hidden="true"><use href="fn-icons.svg#fi-key"/></svg> A new device wants to sign in as <strong>${esc(r.name)}</strong></div>
    <div class="s">${esc(r.device || 'unknown device')} · ${esc(new Date(r.at || Date.now()).toLocaleString())}</div>
    <div class="b"><button data-ok>Let it in</button><button data-no class="ghost">Refuse</button></div>`;
  el.querySelector('[data-ok]').addEventListener('click', async () => {
    try {
      await setDoc(doc(db, 'names', r.name), { uids: arrayUnion(r.uid) }, { merge: true });
      await deleteDoc(doc(db, 'players', r.name, 'requests', r.uid));
    } catch (e){}
  });
  el.querySelector('[data-no]').addEventListener('click', () => deleteDoc(doc(db, 'players', r.name, 'requests', r.uid)).catch(() => {}));
}
if (FB) watchRequests();

// =====================================================================
//  SECURITY ADMIN — status, the rules, a self-test, the move to the vault
// =====================================================================
// a declaration, so it works during start-up too (the shut-out screen makes rules before the module finishes)
function hexOf(buf){ return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase(); }
export async function keyCode(key){
  const pre = 'fn|' + (firebaseConfig.projectId || 'project') + '|';
  return hexOf(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pre + key)));
}

export function rulesText({ partyCode, dmCode, open = false } = {}){
  const pid = String(firebaseConfig.projectId || 'project').replace(/[^a-z0-9-]/gi, '');
  if (open) return OPEN_RULES;
  return `rules_version = '2';
// The Four Nations: locked. Generated by The Hearth; paste it whole.
service cloud.firestore {
  match /databases/{database}/documents {

    function signedIn() { return request.auth != null; }
    function meRef()    { return /databases/$(database)/documents/members/$(request.auth.uid); }
    function keyRef()   { return /databases/$(database)/documents/dmkeys/$(request.auth.uid); }
    function partyKey(k){ return k is string && hashing.sha256('fn|${pid}|' + k).toHexString() == '${partyCode}'; }
    function dmKey(k)   { return k is string && hashing.sha256('fn|${pid}|' + k).toHexString() == '${dmCode}'; }
    function isMember() { return signedIn() && exists(meRef()) && partyKey(get(meRef()).data.key); }
    function isDM()     { return signedIn() && exists(keyRef()) && dmKey(get(keyRef()).data.key); }
    function inParty()  { return isMember() || isDM(); }
    function isPlayer(n){ return isMember() && get(meRef()).data.name == n; }

    // ---- joining ----
    match /members/{uid} {
      allow get: if signedIn() && (request.auth.uid == uid || isDM());
      allow list, update: if isDM();
      allow update: if signedIn() && request.auth.uid == uid
                    && request.resource.data.name == resource.data.name
                    && partyKey(request.resource.data.key);
      allow create: if signedIn() && request.auth.uid == uid
                    && partyKey(request.resource.data.key)
                    && request.resource.data.name is string
                    && request.resource.data.name.size() > 0 && request.resource.data.name.size() < 40
                    && ((existsAfter(/databases/$(database)/documents/names/$(request.resource.data.name))
                         && uid in getAfter(/databases/$(database)/documents/names/$(request.resource.data.name)).data.uids)
                        || (existsAfter(/databases/$(database)/documents/dmkeys/$(uid))
                         && dmKey(getAfter(/databases/$(database)/documents/dmkeys/$(uid)).data.key)));
      allow delete: if signedIn() && (request.auth.uid == uid || isDM());
    }
    match /names/{n} {
      allow get: if signedIn();
      allow list: if isDM();
      allow create: if signedIn() && request.resource.data.uids == [request.auth.uid]
                    && existsAfter(/databases/$(database)/documents/members/$(request.auth.uid))
                    && getAfter(/databases/$(database)/documents/members/$(request.auth.uid)).data.name == n;
      allow update: if isDM() || (isPlayer(n) && request.resource.data.uids.hasAll(resource.data.uids));
      allow delete: if isDM();
    }
    match /dmkeys/{uid} {
      allow get, delete: if signedIn() && request.auth.uid == uid;
      allow create, update: if signedIn() && request.auth.uid == uid && dmKey(request.resource.data.key)
                    && existsAfter(/databases/$(database)/documents/members/$(uid));
    }

    // ---- the party's shared campaign ----
    match /polls/{id}      { allow read, write: if inParty(); }
    match /history/{id}    { allow read, write: if inParty(); }
    match /characters/{id} { allow read, write: if inParty(); }
    match /recurring/{id}  { allow read, write: if inParty(); }
    match /templates/{id}  { allow read, write: if inParty(); }
    match /codex/{id}      { allow read, write: if inParty(); }
    match /atlas/{id}      { allow read, write: if inParty(); }
    match /quests/{id}     { allow read, write: if inParty(); }
    match /downtime/{id}   { allow read, write: if inParty(); }
    match /purse/{id}      { allow read, write: if inParty(); }
    match /feed/{id}       { allow read, create: if inParty(); allow update, delete: if isDM(); }
    match /clocks/{id}     { allow read: if inParty(); allow write: if isDM(); }
    match /meta/{id} {
      allow read: if inParty();
      allow write: if isDM() || (inParty() && !(id in ['official', 'notice', 'security', 'dmAuth']));
    }

    // ---- the DM's alone ----
    match /codex_dm/{id}    { allow read, write: if isDM(); }
    match /atlas_dm/{id}    { allow read, write: if isDM(); }
    match /quests_dm/{id}   { allow read, write: if isDM(); }
    match /downtime_dm/{id} { allow read, write: if isDM(); }
    match /clocks_dm/{id}   { allow read, write: if isDM(); }
    match /meta_dm/{id}     { allow read, write: if isDM(); }
    match /prep/{id}        { allow read, write: if isDM(); }

    // ---- each player's own ----
    match /players/{n}/private/{id}  { allow read, write: if isDM() || isPlayer(n); }
    match /players/{n}/asks/{id}     { allow read, write: if isDM() || isPlayer(n); }
    match /players/{n}/notes/{id}    { allow read, write: if isDM() || isPlayer(n); }
    match /players/{n}/whispers/{id} { allow read: if isDM() || isPlayer(n); allow write: if isDM(); }
    match /players/{n}/requests/{uid} {
      allow create: if signedIn() && request.auth.uid == uid && partyKey(request.resource.data.key);
      allow read, delete: if isDM() || isPlayer(n);
    }
  }
}`;
}
const OPEN_RULES = `rules_version = '2';
// The Four Nations: open. Anyone with the link can read and change everything.
service cloud.firestore {
  match /databases/{database}/documents {
    match /{coll}/{id}                    { allow read, write: if coll != 'secrets'; }
    match /players/{n}/{sub}/{id}         { allow read, write: if true; }
  }
}`;

// Firestore collections the app uses, for backups and checks.
export function allCollections(){
  const top = ['polls', 'meta', 'history', 'characters', 'recurring', 'codex', 'atlas', 'downtime', 'quests',
    'templates', 'prep', 'feed', 'clocks', 'purse', 'codex_dm', 'atlas_dm', 'quests_dm', 'downtime_dm', 'clocks_dm', 'meta_dm'];
  const per = [];
  [...ROSTER, DM_NAME].forEach(n => ['private', 'asks', 'whispers', 'notes'].forEach(s => per.push(`players/${n}/${s}`)));
  return top.concat(per);
}

// Is the lock really on? Asks as a stranger (a fresh, throwaway identity),
// and as this device.
export async function selfTest(){
  const out = [];
  const add = (ok, text) => out.push({ ok, text });
  if (!FB || !AU){ add(false, 'Firebase isn’t connected here.'); return out; }
  // 1. a stranger
  let app2 = null;
  try {
    app2 = fa.initializeApp(firebaseConfig, 'probe-' + Date.now());
    const a2 = AU.initializeAuth(app2, { persistence: AU.inMemoryPersistence });
    await AU.signInAnonymously(a2);
    const d2 = fs.getFirestore(app2);
    let readable = 0, writable = 0;
    for (const c of ['codex', 'polls', 'meta']){
      try { await (fs.getDocsFromServer || fs.getDocs)(fs.collection(d2, c)); readable++; } catch (e){}
    }
    try { await fs.setDoc(fs.doc(d2, 'polls', '__stranger'), { at: iso() }); writable++; await fs.deleteDoc(fs.doc(d2, 'polls', '__stranger')).catch(() => {}); } catch (e){}
    add(readable === 0, readable ? `A stranger with the link could read ${readable} of 3 parts of the campaign.` : 'A stranger with the link can’t read the campaign.');
    add(writable === 0, writable ? 'A stranger could change things.' : 'A stranger can’t change anything.');
    try { await AU.deleteUser(a2.currentUser); } catch (e){}
  } catch (e){
    add(false, 'Couldn’t run the stranger test (' + (codeOf(e) || e.message) + '). Is Anonymous sign-in switched on?');
  } finally { if (app2 && fa.deleteApp) fa.deleteApp(app2).catch(() => {}); }
  // 2. this device
  if (SEC.mode === 'locked'){
    let dmRead = false;
    try { await q.list(query(collection(db, 'codex_dm'), limit(1))); dmRead = true; } catch (e){}
    if (SEC.dm) add(dmRead, dmRead ? 'This device, holding the DM key, can open the DM’s vault.' : 'This device has a DM key on file but the vault won’t open: the DM key in the rules may have changed.');
    else add(!dmRead, dmRead ? 'This device has no DM key yet can read the DM’s vault. The rules aren’t the locked ones.' : 'This device (a player’s) can’t open the DM’s vault, even by digging.');
    if (!SEC.dm && SEC.name){
      const other = ROSTER.find(n => n !== SEC.name);
      if (other){
        let peek = false;
        try { await q.list(collection(db, 'players', other, 'private')); peek = true; } catch (e){}
        add(!peek, peek ? `This device can read ${other}’s private entries.` : `This device can’t read ${other}’s private entries.`);
      }
    }
  } else add(false, 'The campaign isn’t locked: anyone with the link can read and change it.');
  return out;
}

// One-time move of the DM's secrets out of the shared collections.
export async function migrateToVault(progress = () => {}){
  if (!dmCap()) throw new Error('Only the DM, on a device with the DM key, can do this.');
  const counts = {};
  // everything first, merged, so links to hidden things are known before any moves
  for (const name of VAULTED) await fetchColl(name, { quiet: true }).catch(() => {});
  for (const name of VAULTED){
    const pub = await q.list(collection(db, name)).catch(() => ({ docs: [] }));
    let n = 0;
    for (const d of pub.docs){
      if (hidden(d.id)) continue;
      const full = CACHE[name]?.get(d.id) || d.data();
      WHERE[name] = WHERE[name] || new Map(); WHERE[name].set(d.id, 'pub');
      await vaultPut(name, d.id, full, { force: true, noCascade: true });
      n++; progress(`${name}: ${n}/${pub.docs.length}`);
    }
    counts[name] = n;
  }
  // session notes: out of the shared session record, under each writer's own name
  try {
    const hs = await q.list(collection(db, 'history'));
    let n = 0;
    for (const h of hs.docs){
      const notes = h.data().notes;
      if (!notes || typeof notes !== 'object') continue;
      const b = writeBatch(db), by = {};
      for (const [who, text] of Object.entries(notes)){
        if (typeof text !== 'string' || !text.trim()) continue;
        // players chose roster names; any other name was the DM's own
        const k = ROSTER.includes(who) ? who : DM_NAME;
        by[k] = by[k] ? by[k] + '\n\n' + text : text;
      }
      for (const [k, text] of Object.entries(by)) b.set(doc(db, 'players', k, 'notes', h.id), { text, at: iso() });
      b.set(doc(db, 'history', h.id), { notes: deleteField() }, { merge: true });
      await b.commit(); n++; progress(`session notes: ${n}`);
    }
    counts.notes = n;
  } catch (e){ console.warn('Session notes not moved:', e); }
  // the last reveal and the old password record
  try {
    const lr = await q.get(doc(db, 'meta', 'lastReveal'));
    if (lr.exists()){ await setDoc(doc(db, 'meta_dm', 'lastReveal'), lr.data()); await q.del(doc(db, 'meta', 'lastReveal')); }
  } catch (e){}
  await q.del(doc(db, 'meta', 'dmAuth')).catch(() => {});
  await setDoc(doc(db, 'meta', 'security'), { vault: true, at: iso(), by: SEC.name || DM_NAME }, { merge: true });
  SEC.vault = true;
  return counts;
}

// =====================================================================
//  SESSION NOTES — each person's own. A locked campaign keeps them under the
//  writer's name, where only they and the DM can read them; an open one keeps
//  them in the session record, as it always has.
// =====================================================================
export function watchNotes(cb){
  if (!db || !vaultOn()) return () => {};
  const names = SEC.dm ? [...ROSTER, DM_NAME] : (SEC.name ? [SEC.name] : []);
  const by = {};
  const emit = () => {
    const out = {};
    for (const [n, m] of Object.entries(by)) for (const [d, t] of Object.entries(m)) (out[d] = out[d] || {})[n] = t;
    cb(out);
  };
  const stops = names.map(n => onSnapshot(collection(db, 'players', n, 'notes'), s => {
    by[n] = {}; s.forEach(x => { by[n][x.id] = x.data().text || ''; }); emit();
  }, e => console.warn('Notes for ' + n + ' not readable here:', e)));
  return () => stops.forEach(f => f && f());
}
// notes for one session record: from the vault when it's on, else from the record itself
export function notesFor(h, vaultNotes){
  if (vaultOn()) return (vaultNotes && h && vaultNotes[h.date || h.id]) || {};
  return h && h.notes && typeof h.notes === 'object' ? h.notes : {};
}
export async function saveNote(name, date, text){
  if (vaultOn()) return setDoc(doc(db, 'players', name, 'notes', date), { text, at: iso() });
  return setDoc(doc(db, 'history', date), { notes: { [name]: text } }, { merge: true });
}

export async function listMembers(){
  if (!dmCap()) return [];
  const s = await getDocs(collection(db, 'members'));
  return s.docs.map(d => ({ uid: d.id, ...d.data(), key: undefined }));
}
export async function removeMember(uid, name){
  await deleteDoc(doc(db, 'members', uid));
  if (name) await setDoc(doc(db, 'names', name), { uids: arrayRemove(uid) }, { merge: true }).catch(() => {});
  await q.del(doc(db, 'dmkeys', uid)).catch(() => {});
}
export async function freeName(name){ await deleteDoc(doc(db, 'names', name)); }


// =====================================================================
//  A NAME, QUICK — strangers for the DM to improvise with: an original name
//  in the sound of each nation, a job, a quirk and something they want.
//  Never a name from the stories, and never one of the party's.
// =====================================================================
const pick = a => a[Math.floor(Math.random() * a.length)];
const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
const STORY_NAMES = new Set(('aang katara sokka toph zuko azula iroh ozai sozin roku kyoshi kuruk yangchen tenzin gyatso bumi suki mai ty lee jet hama pakku ' +
  'yue hakoda kanna kuei ursa jeong piandao pathik koh appa momo korra asami mako bolin lin suyin tonraq unalaq eska desna wan raava vaatu zaheer ' +
  'kuvira amon tarrlok tahno varrick opal kai jinora ikki meelo rohan pema kya izumi zhao lo li june haru tyro song oma shu kavik salai szeto ' +
  'tashi pasang laghima jinpa kino lu ten noren hiroshi kirima wei wing xu ping on ji rangi jianzhu yun hei bai').split(' '));
const SOUNDS = {
  water: () => { const C = ['k', 'q', 't', 'n', 's', 'l', 'm', 'p', 'y', 'r', 'v'], V = ['a', 'i', 'u'], E = ['', '', 'k', 'q', 'n', 'k', 'q', 't'];
    let w = pick(['a', 'i', 'u', '', '']); const n = 2 + (Math.random() < .35 ? 1 : 0);
    for (let i = 0; i < n; i++) w += pick(C) + (Math.random() < .1 ? pick(['aa', 'ii', 'uu']) : pick(V));
    return cap(w + pick(E)); },
  earth: () => { const F = ['Bao', 'Chen', 'Deng', 'Fu', 'Gan', 'Hu', 'Jia', 'Kang', 'Lei', 'Mo', 'Nie', 'Pan', 'Qiu', 'Tang', 'Wu', 'Xia', 'Yao', 'Zhou', 'Hsu', 'Bei', 'Guo', 'Shan', 'Tsai', 'Luo'];
    const G = ['an', 'bo', 'chun', 'de', 'fei', 'gang', 'hai', 'hong', 'jun', 'kai', 'lan', 'li', 'ling', 'mei', 'min', 'ning', 'qing', 'rui', 'shan', 'tao', 'wen', 'xiu', 'yan', 'ying', 'yu', 'zhen', 'zhi', 'jie', 'hua', 'liang'];
    let g = pick(G) + pick(G); while (/(.)\1\1/.test(g)) g = pick(G) + pick(G);
    return pick(F) + ' ' + cap(g); },
  fire: () => { const S = ['ka', 'ki', 'ko', 'ku', 'ra', 'ri', 'ro', 'sa', 'shi', 'so', 'ta', 'to', 'na', 'no', 'ha', 'hi', 'ho', 'ya', 'yo', 'ze', 'zu', 'mi', 'mo', 'ji', 'jo', 'sei', 'rai', 'en'];
    const a = pick(S); let b = pick(S); while (b === a) b = pick(S);
    let w = a + b + (Math.random() < .3 ? pick(S.filter(x => x !== b)) : '') + pick(['', '', 'n', 'ro', 'zo', 'ka', 'mi']);
    return cap(w); },
  air: () => { const A = ['ten', 'pem', 'dor', 'nor', 'kun', 'lha', 'sang', 'jam', 'lob', 'nam', 'phun', 'rin', 'sha', 'tse', 'dav', 'gya', 'kel', 'chok', 'yon'];
    const B = ['zin', 'pa', 'je', 'bu', 'gyal', 'ma', 'mo', 'den', 'la', 'sel', 'wang', 'chen', 'dol', 'ki', 'sung', 'tar', 'rab', 'dup'];
    return cap(pick(A) + pick(B)); },
};
const ROLES = {
  water: ['ice-fisher', 'healer’s apprentice', 'harpoon-maker', 'tiger-seal hunter', 'navigator', 'storyteller', 'boat-builder', 'waterbending tutor', 'fur trader', 'keeper of the village dogs'],
  earth: ['tea seller', 'stonemason', 'caravan guard', 'tax collector', 'apothecary', 'ferry captain', 'scroll copyist', 'innkeeper', 'mine foreman', 'street earthbender', 'magistrate’s clerk', 'ostrich-horse breeder'],
  fire: ['harbourmaster', 'acolyte at the fire temple', 'armourer', 'playwright', 'teahouse owner', 'ship’s cook', 'volcano-watcher', 'calligrapher', 'noble’s steward', 'drill instructor', 'fireworks maker', 'dragon-temple guide'],
  air: ['monk who keeps the bison herds', 'nun who tends the orchards', 'wandering monk', 'temple archivist', 'kite-maker', 'bell-ringer', 'glider-mender', 'Pai Sho teacher', 'temple cook', 'messenger between the temples'],
  any: ['smuggler', 'pilgrim', 'bounty hunter', 'courier', 'retired soldier', 'fortune-teller', 'mapmaker', 'herbalist', 'travelling musician', 'pickpocket', 'moneylender', 'refugee from a burned village'],
};
const QUIRKS = ['never sits with their back to a door', 'hums the same four notes over and over', 'collects other people’s keys', 'counts everything twice',
  'asks questions instead of answering them', 'keeps a badgerfrog in one pocket', 'laughs before the punchline', 'has a scar they lie about', 'can’t resist a bet',
  'smells strongly of jasmine', 'is always eating something', 'remembers every face and forgets every name', 'writes everything down', 'hates the cold more than anyone alive',
  'won’t touch a coin someone else has held', 'bows to everyone, including animals', 'always knows the hour without looking', 'talks to their tools', 'wears too many rings',
  'owes money to someone dangerous', 'has a twin no one has met', 'is terrified of heights', 'quotes proverbs that don’t exist', 'keeps a tally of favours owed',
  'never refuses a drink', 'is two days from retiring', 'is secretly a bender', 'swears they once met the Avatar', 'sketches everyone they meet', 'cannot whisper'];
const WANTS = ['a ship of their own', 'to see their child again', 'to clear a debt', 'to ruin a rival', 'to be taken seriously', 'a quiet life', 'to leave this place for good',
  'their old master’s respect', 'a cure for a sick parent', 'news of a lost sibling', 'to prove an old legend true', 'a seat at the governor’s table', 'to forget something they saw',
  'to win back a lost love', 'enough coin to buy back the family land', 'to learn to bend, though they never will', 'to keep a secret buried', 'an apprentice worth teaching',
  'to sell one last cargo', 'to be left alone', 'word from home', 'a proper funeral for a friend', 'to see the Fire Nation’s volcanoes', 'an apology'];
export function strangers(nation = 'any', n = 3){
  const out = [], taken = new Set([...STORY_NAMES, ...ROSTER.map(x => String(x).toLowerCase())]);
  while (out.length < n){
    const nat = nation === 'any' ? pick(['water', 'earth', 'fire', 'air']) : nation;
    const name = SOUNDS[nat]();
    const key = name.toLowerCase();
    if (taken.has(key) || key.split(' ').some(p => taken.has(p)) || name.length < 3 || name.length > 18) continue;
    taken.add(key);
    const role = pick(Math.random() < .25 ? ROLES.any : ROLES[nat]);
    out.push({ name, nation: nat, role, quirk: pick(QUIRKS), want: pick(WANTS) });
  }
  return out;
}

// =====================================================================
//  THE DM'S DESK — on every page; reads what it needs when opened
// =====================================================================
export function mountDesk(opt){
  const $ = opt.$, me = () => (opt.me && opt.me()) || SEC.name || 'the DM';
  const D = { codex: {}, atlas: {}, quests: {}, downtime: {}, clocks: {}, prep: {}, asks: [], official: null, lastReveal: null };
  let nameFor = 'any', names = [];
  const lrRef = () => vaultOn() ? doc(db, 'meta_dm', 'lastReveal') : doc(db, 'meta', 'lastReveal');
  const toObj = s => { const o = {}; s.forEach(x => o[x.id] = x.data()); return o; };
  async function fetchAll(){
    const [c, a, qu, dt, cl, p, off, lr] = await Promise.all([
      fetchColl('codex'), fetchColl('atlas'), fetchColl('quests'), fetchColl('downtime'),
      fetchColl('clocks', { quiet: true }).catch(() => ({ forEach(){} })),
      fs.getDocs(collection(db, 'prep')).catch(() => ({ forEach(){} })),
      q.get(doc(db, 'meta', 'official')).catch(() => null), q.get(lrRef()).catch(() => null)]);
    D.codex = toObj(c); D.atlas = toObj(a); D.quests = toObj(qu); D.downtime = toObj(dt); D.clocks = toObj(cl); D.prep = toObj(p);
    D.official = off && off.exists() ? off.data() : null;
    D.lastReveal = lr && lr.exists() ? lr.data() : null;
    D.asks = [];
    if (SEC.mode === 'locked') for (const n of ROSTER){
      try { const s = await q.list(collection(db, 'players', n, 'asks')); s.forEach(x => D.asks.push({ name: n, id: x.id, ...x.data() })); } catch (e){}
    }
  }
  const prepKey = () => D.official?.date || 'open';
  const pretty = d => { const [y, m, dd] = String(d).split('-').map(Number);
    return new Date(y, m - 1, dd).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); };
  function queue(){
    const out = [];
    Object.entries(D.codex).forEach(([id, e]) => {
      if (e.private) return;
      if (e.secret) out.push({ t: 'Entry', h: '#4a90b8', label: e.name || 'an entry', patch: { secret: false }, back: { secret: true }, coll: 'codex', id });
      const shown = new Set(e.shown || []); let n = -1;
      String(e.detail || '').replace(PASSAGE, (m, body) => {
        n++;
        if (!shown.has(n) && !BLANK.test(body)) out.push({ t: 'Passage', h: '#7fd4c1',
          label: `${e.name} — “${body.slice(0, 36)}${body.length > 36 ? '…' : ''}”`,
          patch: { shown: [...shown, n].sort((x, y) => x - y) }, back: { shown: [...shown] }, coll: 'codex', id });
        return m;
      });
    });
    Object.entries(D.atlas).forEach(([id, p]) => { if (p.secret) out.push({ t: 'Pin', h: '#5f8f42', label: p.label || 'a place', patch: { secret: false }, back: { secret: true }, coll: 'atlas', id }); });
    Object.entries(D.quests).forEach(([id, x]) => { if (x.secret) out.push({ t: 'Quest', h: '#e0a340', label: x.title || 'a quest', patch: { secret: false }, back: { secret: true }, coll: 'quests', id }); });
    Object.entries(D.clocks).forEach(([id, x]) => { if (x.secret) out.push({ t: 'Clock', h: '#b07ad8', label: x.name || 'a clock', patch: { secret: false }, back: { secret: true }, coll: 'clocks', id }); });
    return out;
  }
  function draw(){
    const qu = queue(), lr = D.lastReveal;
    const flags = Object.values(D.codex).filter(e => e.flagged).map(e => e.name)
      .concat(Object.values(D.quests).filter(x => x.flagged).map(x => x.title));
    const open = D.asks.filter(a => !a.a);
    const P = $('deskpanel');
    P.innerHTML = `
      <h2>✦ The DM's desk <button id="deskX" aria-label="Close">×</button></h2>
      ${open.length ? `<div class="dsec"><h3>Questions for you <span class="note2">${open.length}</span></h3>
        ${open.map((a, i) => `<div class="askq"><div class="who2">${esc(a.name)} asks</div><div class="txt2">${esc(a.q)}</div>
          <textarea data-ans="${i}" maxlength="1200" placeholder="Answer ${esc(a.name)} privately…"></textarea>
          <div class="rowd"><button class="go3" data-send="${i}">Answer</button><span class="note2" data-said="${i}"></span></div></div>`).join('')}</div>` : ''}
      <div class="dsec">
        <h3>Jot it down</h3>
        <p class="hint2">Goes straight onto your prep for the next session. Enter to save.</p>
        <input type="text" id="deskJot" maxlength="240" placeholder="The merchant flinched when the scroll came up…">
        <div class="rowd"><button class="go3" id="deskJotGo">Add</button><span class="note2" id="deskJotSaid"></span></div>
      </div>
      <div class="dsec">
        <h3>A name, quick</h3>
        <p class="hint2">Someone the party just met. Keep one and they go in the codex, hidden until you reveal them.</p>
        <div class="rowd" id="deskNameFor">${[['any', 'Anywhere'], ['water', 'Water'], ['earth', 'Earth'], ['fire', 'Fire'], ['air', 'Air']]
          .map(([k, l]) => `<button class="lite${k === nameFor ? ' on' : ''}" data-nf="${k}">${l}</button>`).join('')}</div>
        <div id="deskNames"></div>
        <div class="rowd"><button class="go3" id="deskNamesGo">Three more</button><span class="note2" id="deskNamesSaid"></span></div>
      </div>
      <div class="dsec">
        <h3>Prep <span class="note2">${D.official?.date ? esc(pretty(D.official.date)) : 'no session set'}</span></h3>
        <textarea id="deskPrep" maxlength="4000">${esc(D.prep[prepKey()]?.notes || '')}</textarea>
        <div class="rowd"><button class="go3" id="deskPrepGo">Save</button><span class="note2" id="deskPrepSaid"></span></div>
      </div>
      <div class="dsec">
        <h3>Waiting to be revealed <span class="note2">${qu.length || ''}</span></h3>
        ${qu.length ? qu.map((r, i) => `<div class="qline"><span class="tag2" style="--h5:${r.h}">${esc(r.t)}</span>
            <span class="txt2">${esc(r.label)}</span><button class="rev" data-r="${i}">Reveal</button></div>`).join('')
          : '<p class="note2" style="color:#86d16e">Nothing hidden — they know what you know.</p>'}
        <div class="undo ${lr?.label ? 'show' : ''}" id="deskUndo">Last revealed: <strong>${esc(lr?.label || '')}</strong>
          <br><button id="deskUndoGo">Put it back</button></div>
      </div>
      <div class="dsec">
        <h3>Flagged for next time <span class="note2">${flags.length || ''}</span></h3>
        ${flags.length ? '<p class="note2">' + flags.map(esc).join(' · ') + '</p>' : '<p class="hint2">Nothing flagged. Use ⚑ on an entry or quest to bring it here.</p>'}
      </div>
      <div class="dsec">
        <h3>A word to the party</h3>
        <input type="text" id="deskNotice" maxlength="220" value="${esc(opt.notice?.()?.text || '')}" placeholder="Session moved to 8pm.">
        <div class="rowd"><button class="go3" id="deskNoticeGo">Post</button><button class="lite" id="deskNoticeOff">Take down</button>
          <span class="note2" id="deskNoticeSaid"></span></div>
      </div>
      ${SEC.mode === 'locked' ? `<div class="dsec"><h3>This device</h3><p class="hint2">Holds the DM key${SEC.vault ? '' : ' · <strong style="color:#f0c674">secrets not yet moved to the vault — The Hearth, Security</strong>'}.</p>
        <div class="rowd"><button class="lite" id="deskForget">Forget the DM key here</button></div></div>` : ''}`;
    P.querySelector('#deskX').addEventListener('click', shut);
    const flash = (sel, t) => { const el = P.querySelector(sel); if (el){ el.textContent = t; setTimeout(() => { if (el) el.textContent = ''; }, 1800); } };
    const jot = async () => {
      const box = P.querySelector('#deskJot'); const line = box.value.trim(); if (!line) return;
      const key = prepKey(), was = D.prep[key]?.notes || '';
      const stamp = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const next = (was ? was.replace(/\s*$/, '') + '\n' : '') + `• ${line}  (${stamp})`;
      await setDoc(doc(db, 'prep', key), { notes: next, by: me(), at: iso() }, { merge: true });
      D.prep[key] = { ...(D.prep[key] || {}), notes: next }; box.value = '';
      P.querySelector('#deskPrep').value = next; flash('#deskJotSaid', 'Added to prep');
    };
    P.querySelector('#deskJotGo').addEventListener('click', jot);
    // a name, quick
    const NAT_NAME = { water: 'Water Tribe', earth: 'Earth Kingdom', fire: 'Fire Nation', air: 'Air Nomad' };
    const drawNames = () => {
      names = strangers(nameFor, 3);
      P.querySelector('#deskNames').innerHTML = names.map((x, i) => `<div class="askq"><div class="who2">${esc(x.name)} <span class="note2">${esc(NAT_NAME[x.nation])} ${esc(x.role)}</span></div>
        <div class="txt2">${esc(cap(x.quirk))}; wants ${esc(x.want)}.</div>
        <div class="rowd"><button class="lite" data-keep="${i}">Keep</button><span class="note2" data-kept="${i}"></span></div></div>`).join('');
      P.querySelectorAll('[data-keep]').forEach(b => b.addEventListener('click', async () => {
        const x = names[Number(b.dataset.keep)]; b.disabled = true;
        try {
          const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
          await vaultPut('codex', id, { name: x.name, kind: 'person', nation: x.nation, disp: 'unknown', aliases: [], tags: ['npc'], portrait: '',
            gist: `${cap(x.role)}. ${cap(x.quirk)}; wants ${x.want}.`, detail: '', rumour: false, when: '', seq: null, links: [], rels: {},
            by: me(), at: iso(), private: '', secret: true });
          const key = prepKey(), was = D.prep[key]?.notes || '';
          const next = (was ? was.replace(/\s*$/, '') + '\n' : '') + `• Met ${x.name}, ${x.role}`;
          await setDoc(doc(db, 'prep', key), { notes: next, by: me(), at: iso() }, { merge: true });
          D.prep[key] = { ...(D.prep[key] || {}), notes: next }; P.querySelector('#deskPrep').value = next;
          P.querySelector(`[data-kept="${b.dataset.keep}"]`).textContent = 'Kept: hidden in the codex';
        } catch (e){ console.error(e); b.disabled = false; P.querySelector(`[data-kept="${b.dataset.keep}"]`).textContent = 'Didn’t save'; }
      }));
    };
    P.querySelectorAll('[data-nf]').forEach(b => b.addEventListener('click', () => {
      nameFor = b.dataset.nf; P.querySelectorAll('[data-nf]').forEach(x => x.classList.toggle('on', x === b)); drawNames();
    }));
    P.querySelector('#deskNamesGo').addEventListener('click', drawNames);
    drawNames();
    P.querySelector('#deskJot').addEventListener('keydown', e => { if (e.key === 'Enter') jot(); });
    P.querySelector('#deskPrepGo').addEventListener('click', async () => {
      const key = prepKey(), notes = P.querySelector('#deskPrep').value;
      await setDoc(doc(db, 'prep', key), { notes, by: me(), at: iso() }, { merge: true });
      D.prep[key] = { ...(D.prep[key] || {}), notes }; flash('#deskPrepSaid', 'Saved');
    });
    P.querySelectorAll('[data-send]').forEach(b => b.addEventListener('click', async () => {
      const i = Number(b.dataset.send), a = open[i], ans = P.querySelector(`[data-ans="${i}"]`).value.trim();
      if (!ans) return;
      b.disabled = true;
      await setDoc(doc(db, 'players', a.name, 'asks', a.id), { a: ans, aAt: iso() }, { merge: true });
      P.querySelector(`[data-said="${i}"]`).textContent = 'Sent to ' + a.name;
    }));
    P.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', async () => {
      const r = qu[Number(b.dataset.r)];
      b.disabled = true; b.textContent = '…';
      try {
        await vaultPatch(r.coll, r.id, r.patch);
        await setDoc(lrRef(), { coll: r.coll, id: r.id, back: r.back, label: r.label, at: iso() });
        const pin = r.coll === 'atlas' ? D.atlas[r.id] : null;
        if (pin?.entry && D.codex[pin.entry]?.fromPin === r.id && D.codex[pin.entry]?.secret) await vaultPatch('codex', pin.entry, { secret: false });
        if (r.t === 'Entry' || r.t === 'Quest' || r.t === 'Pin' || r.t === 'Clock')
          feedAdd('reveal', `${r.t === 'Entry' ? 'New in the codex' : r.t === 'Quest' ? 'New on the board' : r.t === 'Pin' ? 'New on the map' : 'A clock appears'}: ${r.label}`,
            r.coll === 'codex' ? 'codex.html#' + r.id : r.coll === 'quests' ? 'quests.html' : r.coll === 'atlas' ? 'map.html' : 'quests.html');
        else feedAdd('reveal', `More is known about ${String(r.label).split(' — ')[0]}`, 'codex.html#' + r.id);
        await fetchAll(); draw();
      } catch (e){ console.error(e); b.disabled = false; b.textContent = 'Reveal'; }
    }));
    P.querySelector('#deskUndoGo')?.addEventListener('click', async () => {
      if (!D.lastReveal) return;
      const { coll, id, back } = D.lastReveal;
      await vaultPatch(coll, id, back);
      await setDoc(lrRef(), { label: '', at: iso() });
      await fetchAll(); draw();
    });
    P.querySelector('#deskNoticeGo').addEventListener('click', async () => {
      const text = P.querySelector('#deskNotice').value.trim();
      await setDoc(doc(db, 'meta', 'notice'), { text, by: me(), at: iso() });
      if (text) feedAdd('notice', 'The DM: ' + text, 'dashboard.html');
      flash('#deskNoticeSaid', text ? 'Posted' : 'Cleared');
    });
    P.querySelector('#deskNoticeOff').addEventListener('click', async () => {
      await setDoc(doc(db, 'meta', 'notice'), { text: '', at: iso() });
      P.querySelector('#deskNotice').value = ''; flash('#deskNoticeSaid', 'Taken down');
    });
    P.querySelector('#deskForget')?.addEventListener('click', () => { if (confirm('Forget the DM key on this device? You can enter it again any time.')) forgetDMHere(); });
  }
  async function openDesk(){
    if (!db) return;
    $('deskover').classList.add('open');
    $('deskpanel').innerHTML = '<h2>✦ The DM\'s desk</h2><p class="note2">Fetching…</p>';
    try { await fetchAll(); draw(); }
    catch (e){ console.error(e); $('deskpanel').innerHTML = '<h2>✦ The DM\'s desk</h2><p class="note2">Couldn\'t reach the ledger — see the console.</p>'; }
  }
  function shut(){ $('deskover').classList.remove('open'); }
  $('deskBtn')?.addEventListener('click', openDesk);
  if (dmCap()){
    const waitingAsks = {};
    ROSTER.forEach(n => fs.onSnapshot(collection(db, 'players', n, 'asks'), s => {
      waitingAsks[n] = s.docs.filter(d => !d.data().a).length;
      const total = Object.values(waitingAsks).reduce((a, b) => a + b, 0);
      const b = $('deskBtn'); if (!b) return;
      if (total) b.dataset.count = total; else delete b.dataset.count;
      b.title = total ? `${total} question${total > 1 ? 's' : ''} waiting — open the desk (D)` : 'Open the DM\'s desk (press D)';
    }, () => {}));
  }
  $('deskover')?.addEventListener('click', e => { if (e.target.id === 'deskover') shut(); });
  // Escape closes the desk and only the desk: caught on the way down, before any panel beneath hears it
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('deskover')?.classList.contains('open')){ e.stopPropagation(); shut(); }
  }, true);
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (!typing && (e.key === 'd' || e.key === 'D') && opt.isOn()){
      e.preventDefault();
      $('deskover').classList.contains('open') ? shut() : openDesk();
    }
  });
  return { open: openDesk, shut };
}
