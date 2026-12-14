'use strict';
/* =====================================================================
   Rebuild application logic (bundled into index.html via scripts/build-index.mjs).
   סייר קבצים מקומי: הכל רץ בדפדפן, בלי שרת.
   שני מקורות לתיקיות:
   1) File System Access API (showDirectoryPicker), כרום ואדג' בדסקטופ.
   2) <input webkitdirectory> כגיבוי, לקריאה בלבד, צילום מצב.
   ===================================================================== */

const $ = (sel) => document.querySelector(sel);
const el = (tag, props = {}, ...children) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(e.dataset, v);
    else e.setAttribute(k, v);
  }
  for (const c of children) if (c != null) e.append(c);
  return e;
};

/** גדלים ותאריכים בלבד — כיוון LTR קבוע */
function ltrIsolate(text, className = 'ltr-isolate') {
  if (text == null || text === '') return document.createTextNode('');
  const b = document.createElement('bdi');
  b.dir = 'ltr';
  b.className = className;
  b.textContent = String(text);
  return b;
}

/** שמות קבצים, תיקיות ופירורים — bidi אוטומטי */
function bdiAuto(text, className = 'bdi-auto') {
  if (text == null || text === '') return document.createTextNode('');
  const b = document.createElement('bdi');
  b.dir = 'auto';
  b.className = className;
  b.textContent = String(text);
  return b;
}

const UI_SVG = {
  brand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  folderOpen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M3 7h6l2 2h10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="11" cy="11" r="6"/><path d="m20 20-3-3"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
  sortAsc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  sortDesc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M8 6h13M8 12h13M8 18h13M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  export: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
  chevPrev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m14 6-6 6 6 6"/></svg>',
  chevNext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m10 6 6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="m14 6-6 6 6 6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 7l10 5-10 5z"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m4 17 4-4 4 3 4-5 4 6"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="6" width="14" height="12" rx="2"/><path d="m17 10 4-2v8l-4-2z"/></svg>',
  audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>',
  pdf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>',
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M6 4h12M6 9h12M6 14h8M6 19h6"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M8 3h7l5 5v13H8z"/><path d="M15 3v5h5"/></svg>',
  archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>',
};
const UI_KIND_ICON = { image: 'image', video: 'video', audio: 'audio', pdf: 'pdf', text: 'text', other: 'archive', dir: 'folder' };
function uiIcon(name, extraClass = '') {
  const w = document.createElement('span');
  w.className = 'ui-icon' + (extraClass ? ' ' + extraClass : '');
  w.innerHTML = UI_SVG[name] || UI_SVG.file;
  return w;
}
function fileTypeIcon(kind) {
  const ic = uiIcon(UI_KIND_ICON[kind] || 'file', 'file-type-icon kind-badge');
  ic.dataset.kind = kind || 'other';
  return ic;
}
function setIconButton(btn, iconName) {
  btn.replaceChildren(uiIcon(iconName));
}
function decorateToolbar() {
  const brandMark = document.querySelector('.brand-glyph');
  if (brandMark && !brandMark.childElementCount) brandMark.append(uiIcon('brand'));
  const wm = document.getElementById('welcomeMark');
  if (wm && !wm.innerHTML) wm.innerHTML = UI_SVG.brand;
  if ($('#btnPick') && !$('#btnPick').querySelector('.ui-icon')) $('#btnPick').prepend(uiIcon('folderOpen'));
  if ($('#btnPickWelcome') && !$('#btnPickWelcome').querySelector('.ui-icon')) $('#btnPickWelcome').prepend(uiIcon('folderOpen'));
  if ($('#btnExport') && !$('#btnExport').querySelector('.ui-icon')) $('#btnExport').prepend(uiIcon('export'));
  const searchBox = document.querySelector('.search-field');
  if (searchBox && !searchBox.querySelector('.ui-icon')) {
    const ic = uiIcon('search');
    ic.classList.add('search-icon');
    searchBox.append(ic);
  }
  setIconButton($('#btnUp'), 'up');
  setIconButton($('#btnRefresh'), 'refresh');
  setIconButton($('#btnTheme'), 'moon');
  setIconButton($('#expClose'), 'close');
  setIconButton($('#lbClose'), 'close');
  setIconButton($('#lbPrev'), 'chevPrev');
  setIconButton($('#lbNext'), 'chevNext');
  if ($('#lbDownload') && !$('#lbDownload').querySelector('.ui-icon')) $('#lbDownload').prepend(uiIcon('download'));
  updateSortUI();
  paintViewSwitcher();
}

const HAS_FS_ACCESS = typeof window.showDirectoryPicker === 'function';

const state = {
  root: null,          // { name, kind:'fs'|'snapshot', handle?, node? }
  rootId: null,        // מזהה ברשימת האחרונים
  path: [],            // שמות תיקיות מהשורש ועד התיקייה הנוכחית
  currentNode: null,   // צומת snapshot נוכחי
  currentHandle: null, // handle נוכחי (fs)
  entries: [],         // פריטי התיקייה הנוכחית
  filtered: [],        // אחרי חיפוש וסינון ומיון
  view: localStorage.getItem('lfe.view') || 'list',
  sortBy: localStorage.getItem('lfe.sortBy') || 'name',
  sortDir: localStorage.getItem('lfe.sortDir') || 'asc',
  query: '',
  typeFilters: null, // null = הכל; Set של image|video|audio|other
  loadToken: 0,
  selected: new Set(), // מפתחות entryKey
  lastSelectedIndex: -1,
};

const exportUi = {
  out: localStorage.getItem('lfe.expOut') || 'html',
  previewToken: 0,
};

const durationCache = new Map(); // entryKey -> Promise<number|null>
const EXPORT_TAG_LABELS = { audio: 'שמע', video: 'וידאו', other: 'אחר' };

function filterBucket(kind) {
  if (kind === 'image') return 'image';
  if (kind === 'video') return 'video';
  if (kind === 'audio') return 'audio';
  return 'other';
}
/** סיווג ייצוא — תמיד לפי סיומת (כמו kindOf), לא לפי MIME מטעה כמו audio/mp4 */
function exportContentBucket(e) {
  if (e.isDir) return 'dir';
  const k = kindOf(e.name, e.mime);
  if (k === 'audio') return 'audio';
  if (k === 'video') return 'video';
  return 'other';
}
function exportBucketCounts() {
  const c = { audio: 0, video: 0, other: 0 };
  for (const e of state.entries) {
    if (e.isDir) continue;
    const b = exportContentBucket(e);
    if (b in c) c[b]++;
  }
  return c;
}
function typeFilterLabel() {
  if (!state.typeFilters || !state.typeFilters.size) return 'סוג קובץ';
  const names = { image: 'תמונות', video: 'וידאו', audio: 'שמע', other: 'אחר' };
  const parts = [...state.typeFilters].map((k) => names[k]);
  return parts.length > 2 ? `סוג (${parts.length})` : parts.join(' · ');
}
function renderFilterChips() {
  const box = $('#typeFilterChips');
  if (!box) return;
  box.replaceChildren();
  if (!state.typeFilters || !state.typeFilters.size) return;
  const names = { image: 'תמונות', video: 'וידאו', audio: 'שמע', other: 'אחר' };
  for (const k of state.typeFilters) {
    box.append(el('span', { class: 'filter-chip', text: names[k] || k }));
  }
}
function updateTypeFilterBtnLabel() {
  const b = $('#typeFilterBtn');
  if (b) {
    const label = typeFilterLabel();
    b.textContent = label === 'סוג קובץ' ? '+ סינון' : label;
  }
  renderFilterChips();
}
function readTypeFiltersFromUI() {
  if ($('#typeFilterAll').checked) return null;
  const set = new Set();
  document.querySelectorAll('.type-filter-cb:checked').forEach((c) => set.add(c.value));
  return set.size ? set : null;
}
function readExportContentTypes() {
  const t = [...document.querySelectorAll('.exp-content-ct:checked')].map((c) => c.value);
  if (t.length === 3) return null;
  if (t.length === 0) return [];
  return t;
}
function effectiveExportScope(scopeRadio, contentTypes) {
  if (scopeRadio === 'selected') return { scope: 'selected', types: contentTypes, multi: false };
  if (scopeRadio === 'audio' || scopeRadio === 'video') return { scope: scopeRadio, types: null, multi: false };
  if (!contentTypes) return { scope: 'all', types: null, multi: false };
  if (contentTypes.length === 1 && contentTypes[0] === 'audio') return { scope: 'audio', types: contentTypes, multi: false };
  if (contentTypes.length === 1 && contentTypes[0] === 'video') return { scope: 'video', types: contentTypes, multi: false };
  return { scope: 'all', types: contentTypes, multi: true };
}

/* ---------------- utilities ---------------- */
function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const v = bytes / Math.pow(1024, i);
  return (i === 0 ? v : v.toFixed(v < 10 ? 2 : 1)) + ' ' + units[i];
}
function formatDate(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function formatDateShort(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${yy} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function formatDuration(sec) {
  if (!sec || !isFinite(sec)) return '';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
}
function extOf(name) {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i + 1).toLowerCase() : '';
}
const EXT = {
  image: ['jpg','jpeg','png','gif','webp','bmp','svg','avif','ico'],
  video: ['mp4','webm','ogv','mov','m4v','mkv','avi'],
  audio: ['mp3','wav','ogg','oga','m4a','aac','flac','opus','wma'],
  pdf: ['pdf'],
  text: ['txt','md','markdown','json','js','mjs','ts','css','html','htm','xml','csv','log','ini','yml','yaml','py','java','c','cpp','h','cs','sh','bat','ps1','sql','php','rb','go','rs','toml','env','srt','vtt'],
};
function kindOf(name, mime) {
  const ext = extOf(name);
  for (const k of ['image', 'video', 'audio', 'pdf']) if (EXT[k].includes(ext)) return k;
  if (EXT.text.includes(ext)) return 'text';
  if (mime) {
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/')) return 'video';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime === 'application/pdf') return 'pdf';
    if (mime.startsWith('text/')) return 'text';
  }
  return 'other';
}
// פורמטים שהדפדפן לא בהכרח יודע להציג (למשל HEIC, TIFF) מקבלים אייקון במקום תמונה ממוזערת
function canThumb(name) { return !['heic','heif','tif','tiff','psd','raw','cr2','nef'].includes(extOf(name)); }
const KIND_ICON = { image: '🖼️', video: '🎬', audio: '🎵', pdf: '📕', text: '📄', other: '📦', dir: '📁' };
const KIND_LABEL = { image: 'תמונה', video: 'וידאו', audio: 'שמע', pdf: 'PDF', text: 'טקסט', other: 'קובץ', dir: 'תיקייה' };

function toast(msg, isErr = false, ms = 3200) {
  const t = el('div', { class: 'toast' + (isErr ? ' err' : ''), text: msg });
  $('#toasts').append(t);
  setTimeout(() => t.remove(), ms);
}
function setLoading(on) { $('#loadingBar').hidden = !on; }

// ניהול כתובות blob כדי לא לדלוף זיכרון
const urlPool = new Set();
function blobUrl(blob) { const u = URL.createObjectURL(blob); urlPool.add(u); return u; }
function releaseUrls() { for (const u of urlPool) URL.revokeObjectURL(u); urlPool.clear(); }

/* ---------------- IndexedDB: שמירת ידיות תיקייה ---------------- */
const DB_NAME = 'local-file-explorer';
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('recent')) db.createObjectStore('recent', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function dbTx(mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('recent', mode);
    const store = tx.objectStore('recent');
    let result;
    Promise.resolve(fn(store)).then((r) => { result = r; });
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function getRecent() {
  try {
    const list = await dbTx('readonly', (s) => reqP(s.getAll()));
    return (list || []).sort((a, b) => b.lastUsed - a.lastUsed);
  } catch (e) { console.warn('IndexedDB unavailable', e); return []; }
}
async function rememberHandle(handle) {
  try {
    const list = await getRecent();
    for (const r of list) {
      try { if (await r.handle.isSameEntry(handle)) {
        r.lastUsed = Date.now();
        await dbTx('readwrite', (s) => s.put(r));
        return r.id;
      } } catch {}
    }
    const id = await dbTx('readwrite', (s) => reqP(s.add({ name: handle.name, handle, lastUsed: Date.now() })));
    // שמירה על עד 10 אחרונים
    const after = await getRecent();
    for (const r of after.slice(10)) await dbTx('readwrite', (s) => s.delete(r.id));
    return id;
  } catch (e) { console.warn('Could not remember folder', e); return null; }
}
async function forgetRecent(id) {
  try { await dbTx('readwrite', (s) => s.delete(id)); } catch {}
  renderRecent();
}

/* ---------------- permissions ---------------- */
async function ensurePermission(handle) {
  const opts = { mode: 'read' };
  if (!handle.queryPermission) return true;
  if ((await handle.queryPermission(opts)) === 'granted') return true;
  return (await handle.requestPermission(opts)) === 'granted';
}

/* ---------------- snapshot tree (webkitdirectory) ---------------- */
function buildSnapshotTree(fileList) {
  const root = { name: '', dirs: new Map(), files: [] };
  let rootName = '';
  for (const f of fileList) {
    const rel = f.webkitRelativePath || f.name;
    const parts = rel.split('/');
    if (!rootName && parts.length > 1) rootName = parts[0];
    let node = root;
    for (let i = 1; i < parts.length - 1; i++) {
      if (!node.dirs.has(parts[i])) node.dirs.set(parts[i], { name: parts[i], dirs: new Map(), files: [] });
      node = node.dirs.get(parts[i]);
    }
    node.files.push(f);
  }
  root.name = rootName || 'תיקייה';
  return root;
}

/* ---------------- directory abstraction ----------------
   entry: { name, isDir, size, mtime, kind, getFile(): Promise<File>, handle?, node? } */
async function readFsDirectory(dirHandle) {
  const out = [];
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === 'directory') {
      out.push({ name, isDir: true, kind: 'dir', handle });
    } else {
      out.push({ name, isDir: false, handle, getFile: () => handle.getFile() });
    }
  }
  return out;
}
function readSnapshotDirectory(node) {
  const out = [];
  for (const d of node.dirs.values()) out.push({ name: d.name, isDir: true, kind: 'dir', node: d });
  for (const f of node.files) out.push({ name: f.name, isDir: false, file: f, getFile: async () => f });
  return out;
}
async function fillFileMeta(entries) {
  await Promise.all(entries.filter((e) => !e.isDir).map(async (e) => {
    try {
      const f = await e.getFile();
      e.size = f.size; e.mtime = f.lastModified; e.mime = f.type;
      e.kind = kindOf(e.name, f.type);
    } catch (err) {
      e.size = null; e.mtime = null; e.kind = kindOf(e.name);
      e.error = err;
    }
  }));
}

/* ---------------- opening a root ---------------- */
async function pickFolder() {
  if (HAS_FS_ACCESS) {
    try {
      const handle = await window.showDirectoryPicker({ id: 'lfe-root', mode: 'read' });
      await openFsRoot(handle);
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      console.error(e);
      toast('לא הצלחתי לפתוח את התיקייה: ' + (e.message || e), true);
    }
  } else {
    $('#dirInput').click();
  }
}
async function openFsRoot(handle, knownId = null) {
  state.root = { name: handle.name, kind: 'fs', handle };
  state.rootId = knownId != null ? knownId : await rememberHandle(handle);
  state.path = [];
  await loadCurrent();
  renderRecent();
}
async function openSnapshotRoot(fileList) {
  const tree = buildSnapshotTree(fileList);
  state.root = { name: tree.name, kind: 'snapshot', node: tree };
  state.rootId = null;
  state.path = [];
  await loadCurrent();
}

async function resolveCurrent() {
  if (state.root.kind === 'fs') {
    let h = state.root.handle;
    for (const seg of state.path) h = await h.getDirectoryHandle(seg);
    state.currentHandle = h;
    return readFsDirectory(h);
  } else {
    let n = state.root.node;
    for (const seg of state.path) n = n.dirs.get(seg);
    state.currentNode = n;
    return readSnapshotDirectory(n);
  }
}

async function loadCurrent() {
  const token = ++state.loadToken;
  setLoading(true);
  try {
    const entries = await resolveCurrent();
    await fillFileMeta(entries);
    if (token !== state.loadToken) return;
    releaseUrls();
    durationCache.clear();
    state.entries = entries;
    showApp();
    renderAll();
  } catch (e) {
    console.error(e);
    toast('שגיאה בקריאת התיקייה: ' + (e.message || e), true);
  } finally {
    if (token === state.loadToken) setLoading(false);
  }
}

function entryKey(e) {
  return (state.path.length ? state.path.join('/') + '/' : '') + e.name;
}

function showApp() {
  $('#welcome').hidden = true;
  $('#app').hidden = false;
  for (const id of ['btnUp', 'btnRefresh', 'search', 'typeFilterBtn', 'sortBy', 'btnSortDir', 'btnView', 'btnExport']) $(('#' + id)).disabled = false;
  $('#fallbackInfo').hidden = state.root.kind !== 'snapshot';
  $('#folderStatsPanel').hidden = false;
  state.selected.clear();
  state.lastSelectedIndex = -1;
}

async function navigateTo(path) {
  state.path = path.slice();
  state.query = '';
  $('#search').value = '';
  state.selected.clear();
  state.lastSelectedIndex = -1;
  await loadCurrent();
}

/* ---------------- sorting / filtering ---------------- */
function applyFilters() {
  const q = state.query.trim().toLowerCase();
  let list = state.entries.filter((e) => {
    if (q && !e.name.toLowerCase().includes(q)) return false;
    if (state.typeFilters && state.typeFilters.size) {
      if (e.isDir) return false;
      if (!state.typeFilters.has(filterBucket(e.kind))) return false;
    }
    return true;
  });
  const dir = state.sortDir === 'asc' ? 1 : -1;
  const coll = new Intl.Collator('he', { numeric: true, sensitivity: 'base' });
  list.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1; // תיקיות תמיד למעלה
    let c = 0;
    switch (state.sortBy) {
      case 'size': c = (a.size || 0) - (b.size || 0); break;
      case 'date': c = (a.mtime || 0) - (b.mtime || 0); break;
      case 'type': c = coll.compare(extOf(a.name), extOf(b.name)); break;
    }
    if (c === 0) c = coll.compare(a.name, b.name);
    return c * dir;
  });
  state.filtered = list;
}

/* ---------------- rendering ---------------- */
function renderLight() {
  const t0 = performance.now();
  applyFilters();
  renderStats();
  renderContent();
  updateSortUI();
  updateTypeFilterBtnLabel();
  if (window.__lfe) window.__lfe.lastRenderMs = performance.now() - t0;
}

function renderAll() {
  applyFilters();
  renderCrumbs();
  renderStats();
  renderSubdirs();
  renderContent();
  updateSortUI();
  updateTypeFilterBtnLabel();
  $('#btnUp').disabled = state.path.length === 0;
}

function folderKickerLatin(parts) {
  if (!parts.length) return 'LOCAL FILES';
  const allAscii = parts.every((p) => /^[\x20-\x7E]+$/.test(p));
  if (allAscii) return '/' + parts.join('/');
  const depth = Math.max(0, parts.length - 1);
  if (depth === 0) return 'LOCAL · ROOT';
  return `LOCAL · ${depth} LEVEL${depth === 1 ? '' : 'S'}`;
}

function renderCrumbs() {
  const c = $('#crumbs');
  c.replaceChildren();
  const parts = [state.root.name, ...state.path];
  const title = parts[parts.length - 1] || '';
  const hero = $('#folderHeroTitle');
  if (hero) hero.replaceChildren(bdiAuto(title));
  const kicker = $('#folderKicker');
  if (kicker) kicker.textContent = folderKickerLatin(parts);
  parts.forEach((name, i) => {
    if (i > 0) c.append(el('span', { class: 'trail-connector', 'aria-hidden': 'true' }));
    const label = el('span', { class: 'crumb-text' }, bdiAuto(name));
    const b = el('button', {
      class: i === parts.length - 1 ? 'current trail-node' : 'trail-node',
      onclick: () => navigateTo(state.path.slice(0, i)),
    }, label);
    c.append(b);
  });
}

function renderStats() {
  const dirs = state.entries.filter((e) => e.isDir).length;
  const files = state.entries.length - dirs;
  const bytes = state.entries.reduce((s, e) => s + (e.isDir ? 0 : (e.size || 0)), 0);
  const box = $('#stats');
  box.replaceChildren();
  box.append(document.createTextNode(`${dirs} תיקיות · ${files} קבצים · `));
  box.append(ltrIsolate(formatSize(bytes)));
  if (state.filtered.length !== state.entries.length) box.append(document.createTextNode(` · מוצגים ${state.filtered.length}`));
  if (state.selected.size) box.append(document.createTextNode(` · נבחרו ${state.selected.size}`));
  renderFolderStatsPanel();
}

function renderFolderStatsPanel() {
  const box = $('#folderStats');
  if (!box) return;
  box.replaceChildren();
  const kinds = { image: 0, video: 0, audio: 0, pdf: 0, text: 0, other: 0 };
  let totalBytes = 0;
  for (const e of state.entries) {
    if (e.isDir) continue;
    totalBytes += e.size || 0;
    kinds[e.kind] = (kinds[e.kind] || 0) + 1;
  }
  const line1 = el('div', { class: 'stat-line' });
  line1.append(document.createTextNode(`סה"כ ${state.entries.length} פריטים, `));
  line1.append(ltrIsolate(formatSize(totalBytes)));
  box.append(line1);
  box.append(el('div', { class: 'stat-line', text: `תמונות ${kinds.image}, וידאו ${kinds.video}, שמע ${kinds.audio}` }));
  box.append(el('div', { class: 'stat-line', text: `PDF ${kinds.pdf}, טקסט ${kinds.text}, אחר ${kinds.other}` }));
}

function renderSubdirs() {
  const box = $('#subdirs');
  box.replaceChildren();
  if (state.path.length > 0) {
    box.append(el('div', { class: 'dir-item', onclick: () => navigateTo(state.path.slice(0, -1)) }, uiIcon('back'), el('span', { text: '..' })));
  }
  const dirs = state.entries.filter((e) => e.isDir).sort((a, b) => a.name.localeCompare(b.name, 'he', { numeric: true }));
  for (const d of dirs) {
    box.append(el('div', { class: 'dir-item', title: d.name, onclick: () => navigateTo([...state.path, d.name]) },
      uiIcon('folder'), el('span', { style: 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0' }, bdiAuto(d.name))));
  }
  if (!dirs.length && state.path.length === 0) box.append(el('div', { class: 'empty-small', text: 'אין תיקיות משנה' }));
}

async function renderRecent() {
  const list = await getRecent();
  const targets = [$('#recent'), $('#welcomeRecent')];
  for (const box of targets) {
    box.replaceChildren();
    if (box.id === 'welcomeRecent' && list.length) box.append(el('h3', { text: 'תיקיות אחרונות', style: 'font-size:14px;color:var(--muted)' }));
    if (!list.length) continue;
    for (const r of list) {
      const item = el('div', { class: 'recent-item' },
        uiIcon('folderOpen'),
        el('span', { class: 'r-name', title: 'פתיחה מחדש', onclick: () => openRecent(r) },
          bdiAuto(r.name),
          el('span', { class: 'r-date' }, ltrIsolate(formatDate(r.lastUsed)))),
        el('button', { class: 'r-del', title: 'הסרה מהרשימה', onclick: (ev) => { ev.stopPropagation(); forgetRecent(r.id); }, type: 'button' }, uiIcon('close')));
      if (r.id === state.rootId) item.append(el('span', { class: 'recent-open', text: 'פתוחה' }));
      box.append(item);
    }
  }
}

async function openRecent(r) {
  try {
    const ok = await ensurePermission(r.handle);
    if (!ok) { toast('לא ניתנה הרשאה לתיקייה', true); return; }
    r.lastUsed = Date.now();
    await dbTx('readwrite', (s) => s.put(r));
    await openFsRoot(r.handle, r.id);
  } catch (e) {
    console.error(e);
    toast('התיקייה לא זמינה יותר (אולי הועברה או נמחקה)', true);
  }
}

function renderContent() {
  const box = $('#content');
  box.replaceChildren();
  if (!state.filtered.length) {
    box.append(el('div', { class: 'no-results', text: state.entries.length ? 'לא נמצאו פריטים שמתאימים לחיפוש' : 'התיקייה ריקה' }));
    return;
  }
  if (state.view === 'gallery') box.append(renderGallery(state.filtered));
  else box.append(renderList(state.filtered));
  lazyLoadMedia(box);
}

function headerCell(label, field, cls) {
  const arrow = state.sortBy === field ? (state.sortDir === 'asc' ? '▲' : '▼') : '';
  return el('th', { class: cls || '', onclick: () => setSort(field) }, label, el('span', { class: 'arrow', text: arrow }));
}

function handleRowClick(ev, e, index, list) {
  if (ev.shiftKey && state.lastSelectedIndex >= 0) {
    const a = Math.min(state.lastSelectedIndex, index);
    const b = Math.max(state.lastSelectedIndex, index);
    for (let i = a; i <= b; i++) state.selected.add(entryKey(list[i]));
  } else if (ev.ctrlKey || ev.metaKey) {
    const k = entryKey(e);
    if (state.selected.has(k)) state.selected.delete(k);
    else state.selected.add(k);
    state.lastSelectedIndex = index;
  } else {
    openEntry(e);
    return;
  }
  renderLight();
}

function appendListRow(tbody, e, index, list) {
  const iconBox = fileTypeIcon(e.kind);
  const nm = bdiAuto(e.name, 'bdi-auto nm' + (e.isDir ? ' dir-name' : ''));
  nm.title = e.name;
  const nameCell = el('div', { class: 'name-cell' }, iconBox, nm);
  if (e.kind === 'image' && canThumb(e.name)) iconBox.replaceWith(el('img', { class: 'thumb-sm', alt: '', dataset: { thumb: '1' }, loading: 'lazy' }));
  const k = entryKey(e);
  const sizeTd = el('td', { class: 'col-size' });
  if (!e.isDir) sizeTd.append(ltrIsolate(formatSize(e.size)));
  const dateTd = el('td', { class: 'col-date' });
  if (!e.isDir) dateTd.append(ltrIsolate(formatDate(e.mtime)));
  const typeTd = el('td', { class: 'col-type' });
  if (e.isDir) typeTd.textContent = 'תיקייה';
  else typeTd.append(ltrIsolate(extOf(e.name).toUpperCase() || KIND_LABEL[e.kind]));
  const tr = el('tr', {
    class: state.selected.has(k) ? 'selected' : '',
    onclick: (ev) => handleRowClick(ev, e, index, list),
  },
    el('td', {}, nameCell),
    sizeTd,
    dateTd,
    typeTd);
  tr._entry = e;
  tbody.append(tr);
}

function renderList(list) {
  const table = el('table', { class: 'list list--enter' });
  const thead = el('thead', {}, el('tr', {},
    headerCell('שם', 'name'),
    headerCell('גודל', 'size', 'col-size'),
    headerCell('שונה בתאריך', 'date', 'col-date'),
    headerCell('סוג', 'type')));
  const tbody = el('tbody');
  if (list.length > 120) {
    let i = 0;
    const first = Math.min(100, list.length);
    for (; i < first; i++) appendListRow(tbody, list[i], i, list);
    const CHUNK = 160;
    const pump = () => {
      const end = Math.min(i + CHUNK, list.length);
      for (; i < end; i++) appendListRow(tbody, list[i], i, list);
      if (i < list.length) requestAnimationFrame(pump);
      else lazyLoadMedia(table.closest('#content') || document.getElementById('content'));
    };
  requestAnimationFrame(pump);
  } else {
    list.forEach((e, i) => appendListRow(tbody, e, i, list));
  }
  table.append(thead, tbody);
  return el('div', { class: 'table-wrap' }, table);
}

function appendGalleryCard(g, e) {
  const pic = el('div', { class: 'pic' });
  if (e.kind === 'image' && canThumb(e.name)) pic.append(el('img', { alt: e.name, dataset: { thumb: '1' }, loading: 'lazy' }));
  else if (e.kind === 'video') {
    pic.append(el('video', { muted: '', preload: 'metadata', dataset: { thumb: '1' } }));
    pic.append(el('span', { class: 'play-overlay' }, uiIcon('play')));
  } else pic.append(fileTypeIcon(e.kind));
  const metaSub = el('div', { class: 'sub' });
  if (e.isDir) metaSub.textContent = 'תיקייה';
  else {
    const line = `${formatSize(e.size)} · ${formatDateShort(e.mtime)}`;
    const b = document.createElement('bdi');
    b.dir = 'ltr';
    b.className = 'sub-mono';
    b.textContent = line;
    metaSub.append(b);
  }
  const card = el('div', { class: 'card' + (e.isDir ? ' dir' : ''), onclick: () => openEntry(e), title: e.name },
    pic, el('div', { class: 'meta' }, el('div', { class: 'nm' }, bdiAuto(e.name)), metaSub));
  card._entry = e;
  g.append(card);
}

const GALLERY_INITIAL = 48;
function renderGallery(list) {
  const g = el('div', { class: 'gallery' });
  const mount = el('div', { class: 'gallery-grid', style: 'display:contents' });
  g.append(mount);
  let shown = Math.min(GALLERY_INITIAL, list.length);
  for (let i = 0; i < shown; i++) appendGalleryCard(mount, list[i]);
  if (list.length > shown) {
    const btn = el('button', {
      class: 'ctrl',
      type: 'button',
      style: 'grid-column:1/-1;justify-self:center;margin:8px 0 4px',
      text: `טען עוד (${list.length - shown} נוספים)`,
      onclick: () => {
        const next = Math.min(shown + GALLERY_INITIAL, list.length);
        for (let i = shown; i < next; i++) appendGalleryCard(mount, list[i]);
        shown = next;
        btn.textContent = shown < list.length ? `טען עוד (${list.length - shown} נוספים)` : 'הוצגו כל הפריטים';
        if (shown >= list.length) btn.disabled = true;
        lazyLoadMedia(g.closest('#content') || $('#content'));
      },
    });
    g.append(btn);
  }
  return g;
}

// טעינה עצלה של תמונות ממוזערות (וגם פריים מווידאו)
const thumbObserver = new IntersectionObserver((items) => {
  for (const it of items) {
    if (!it.isIntersecting) continue;
    thumbObserver.unobserve(it.target);
    const holder = it.target.closest('tr,.card');
    const entry = holder && holder._entry;
    if (!entry) continue;
    entry.getFile().then((f) => {
      const u = blobUrl(f);
      if (it.target.tagName === 'VIDEO') { it.target.src = u + '#t=0.5'; it.target.preload = 'metadata'; }
      else {
        it.target.src = u;
        if (it.target.classList.contains('thumb-sm')) {
          it.target.addEventListener('error', () => { it.target.replaceWith(fileTypeIcon('image')); }, { once: true });
        }
      }
    }).catch(() => {});
  }
}, { rootMargin: '300px' });

function lazyLoadMedia(container) {
  container.querySelectorAll('[data-thumb]').forEach((n) => thumbObserver.observe(n));
}

function paintViewSwitcher() {
  const vs = $('#btnView');
  if (!vs || !vs.classList.contains('view-switcher')) return;
  const listSeg = vs.querySelector('.view-seg[data-for="list"]');
  const galSeg = vs.querySelector('.view-seg[data-for="gallery"]');
  if (listSeg && !listSeg.dataset.ready) {
    listSeg.replaceChildren(uiIcon('list'), el('span', { class: 'view-seg__text', text: 'רשימה' }));
    galSeg.replaceChildren(uiIcon('grid'), el('span', { class: 'view-seg__text', text: 'גלריה' }));
    listSeg.dataset.ready = '1';
    galSeg.dataset.ready = '1';
  }
  vs.dataset.mode = state.view;
  vs.title = state.view === 'gallery' ? 'מעבר לתצוגת רשימה (V)' : 'מעבר לתצוגת גלריה (V)';
}
function updateSortUI() {
  $('#sortBy').value = state.sortBy;
  paintViewSwitcher();
  setIconButton($('#btnSortDir'), state.sortDir === 'asc' ? 'sortAsc' : 'sortDesc');
}
function setSort(field) {
  if (state.sortBy === field) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
  else { state.sortBy = field; state.sortDir = 'asc'; }
  localStorage.setItem('lfe.sortBy', state.sortBy);
  localStorage.setItem('lfe.sortDir', state.sortDir);
  renderLight();
}

/* ---------------- preview / lightbox ---------------- */
const preview = { list: [], index: -1, urls: [] };

function openEntry(e) {
  if (e.isDir) { navigateTo([...state.path, e.name]); return; }
  // רשימת הניווט בתצוגה המקדימה: כל הקבצים המוצגים, לפי הסדר הנוכחי
  preview.list = state.filtered.filter((x) => !x.isDir);
  preview.index = preview.list.indexOf(e);
  showPreview();
}

function clearPreviewUrls() {
  for (const u of preview.urls) URL.revokeObjectURL(u);
  preview.urls = [];
}

async function showPreview() {
  const e = preview.list[preview.index];
  if (!e) return;
  const ov = $('#overlay');
  ov.hidden = false;
  $('#lbTitle').replaceChildren(bdiAuto(e.name));
  const info = $('#lbInfo');
  info.replaceChildren();
  info.append(ltrIsolate(formatSize(e.size)));
  info.append(document.createTextNode(' · '));
  info.append(ltrIsolate(formatDate(e.mtime)));
  $('#lbCounter').textContent = preview.list.length > 1 ? `${preview.index + 1} מתוך ${preview.list.length}` : '';
  $('#lbPrev').hidden = preview.list.length < 2;
  $('#lbNext').hidden = preview.list.length < 2;
  const content = $('#lbContent');
  content.replaceChildren(el('div', { text: 'טוען...', style: 'color:#fff' }));
  clearPreviewUrls();
  const myIndex = preview.index;
  try {
    const file = await e.getFile();
    if (myIndex !== preview.index || ov.hidden) return;
    const url = URL.createObjectURL(file);
    preview.urls.push(url);
    content.replaceChildren();
    switch (e.kind) {
      case 'image':
        content.append(el('img', { src: url, alt: e.name }));
        break;
      case 'video':
        content.append(el('video', { src: url, controls: '', autoplay: '' }));
        break;
      case 'audio': {
        const wrap = el('div', { class: 'generic' }, fileTypeIcon('audio'), el('h3', { text: e.name, dir: 'ltr' }), el('audio', { src: url, controls: '', autoplay: '' }));
        content.append(wrap);
        break;
      }
      case 'pdf':
        content.append(el('iframe', { src: url, title: e.name }));
        break;
      case 'text': {
        const LIMIT = 2 * 1024 * 1024;
        let text = await file.slice(0, LIMIT).text();
        if (file.size > LIMIT) text += '\n\n... הקובץ גדול, מוצג רק החלק הראשון ...';
        if (myIndex !== preview.index) return;
        content.append(el('pre', { text }));
        break;
      }
      default:
        content.append(el('div', { class: 'generic' },
          fileTypeIcon('other'),
          el('h3', { text: e.name, dir: 'ltr' }),
          el('p', { text: 'אין תצוגה מקדימה לסוג הקובץ הזה. אפשר לשמור עותק ולפתוח אותו בתוכנה מתאימה.' })));
    }
  } catch (err) {
    console.error(err);
    content.replaceChildren(el('div', { class: 'generic', text: 'לא הצלחתי לקרוא את הקובץ' }));
  }
}
function previewStep(delta) {
  if (preview.list.length < 2) return;
  preview.index = (preview.index + delta + preview.list.length) % preview.list.length;
  showPreview();
}
function closePreview() {
  $('#overlay').hidden = true;
  $('#lbContent').replaceChildren();
  clearPreviewUrls();
}
async function downloadCurrent() {
  const e = preview.list[preview.index];
  if (!e) return;
  try {
    const f = await e.getFile();
    const u = URL.createObjectURL(f);
    const a = el('a', { href: u, download: e.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  } catch { toast('השמירה נכשלה', true); }
}

/* ---------------- export HTML ---------------- */
function blobToDataURL(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
}
function loadImageEl(url) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
}
async function imageToDataURL(file, full) {
  const name = file.name.toLowerCase();
  const isVector = name.endsWith('.svg') || file.type === 'image/svg+xml';
  if (full || isVector || name.endsWith('.gif')) return blobToDataURL(file);
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImageEl(url);
    const MAX = 1600;
    let w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return blobToDataURL(file);
    const scale = Math.min(1, MAX / Math.max(w, h));
    w = Math.round(w * scale); h = Math.round(h * scale);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const keepAlpha = /\.(png|webp|avif)$/.test(name);
    if (!keepAlpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(img, 0, 0, w, h);
    return c.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.85);
  } catch {
    return blobToDataURL(file);
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function thumbDataURL(file, size = 420) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImageEl(url);
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    if (!w0 || !h0) return null;
    const scale = Math.min(1, size / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * scale); c.height = Math.round(h0 * scale);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}
function mediaDuration(file, kind) {
  return new Promise((res) => {
    const m = document.createElement(kind === 'audio' ? 'audio' : 'video');
    const url = URL.createObjectURL(file);
    const done = (v) => { URL.revokeObjectURL(url); res(v); };
    m.preload = 'metadata';
    m.onloadedmetadata = () => done(isFinite(m.duration) ? m.duration : null);
    m.onerror = () => done(null);
    setTimeout(() => done(null), 8000);
    m.src = url;
  });
}

// איסוף כל הפריטים של התיקייה הנוכחית, ואם צריך גם של תתי התיקיות
async function collectForExport(recursive) {
  const result = []; // { rel, entry }
  async function walk(entries, prefix) {
    const dirs = entries.filter((e) => e.isDir).sort((a, b) => a.name.localeCompare(b.name, 'he', { numeric: true }));
    for (const e of entries) if (!e.isDir) result.push({ rel: prefix, entry: e });
    if (!recursive) return;
    for (const d of dirs) {
      let sub;
      if (state.root.kind === 'fs') sub = await readFsDirectory(d.handle);
      else sub = readSnapshotDirectory(d.node);
      await fillFileMeta(sub);
      await walk(sub, prefix ? prefix + '/' + d.name : d.name);
    }
  }
  await walk(state.entries, '');
  return result;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- ייצוא בסגנון הפרויקט הישן (טבלת תיעוד) ---------- */
const OLD_EXPORT_DEFAULTS = {
  widths: { name: 530, size: 107, duration: 102 },
  showExtensions: true, includeDirs: true,
  boldParts: { beforeDash: false, afterDash: true, brackets: false, extension: false },
  borderWidth: 1, borderRadius: 8, exportPadding: 0,
};
function loadOldExportSettings() {
  try { return Object.assign(JSON.parse(JSON.stringify(OLD_EXPORT_DEFAULTS)), JSON.parse(localStorage.getItem('lfe.oldExport') || '{}')); }
  catch { return JSON.parse(JSON.stringify(OLD_EXPORT_DEFAULTS)); }
}
function saveOldExportSettings(o) { try { localStorage.setItem('lfe.oldExport', JSON.stringify(o)); } catch {} }

// כמו formatSize בפרויקט הישן
function oldFormatSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
// כמו formatDuration בפרויקט הישן: תמיד עם שעות
function oldFormatDuration(seconds) {
  if (!seconds) return '-';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
// אייקונים לפי סוג, כמו getFileIcon בפרויקט הישן (לפי MIME)
const OLD_MIME = { mp3: 'audio/mpeg', mp4: 'video/mp4', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', avi: 'video/x-msvideo', mov: 'video/quicktime',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', pdf: 'application/pdf', txt: 'text/plain', zip: 'application/zip', rar: 'application/x-rar-compressed' };
function oldMime(e) { return OLD_MIME[extOf(e.name)] || e.mime || ''; }
function oldFileIcon(type) {
  if (!type) return '📄';
  if (type.startsWith('audio/')) return '🎵';
  if (type.startsWith('video/')) return '🎬';
  if (type.startsWith('image/')) return '🖼️';
  if (type.includes('zip') || type.includes('rar')) return '📦';
  if (type.includes('text')) return '📄';
  return '📎';
}
// הדגשת חלקי שם הקובץ סביב המקף האחרון והסוגריים, כמו formatFileName בפרויקט הישן
function oldFormatFileName(file, settings) {
  if (file.isDir) return esc(file.name);
  const boldParts = settings.boldParts || OLD_EXPORT_DEFAULTS.boldParts;
  let displayName = file.name;
  let extension = '';
  const lastDotIndex = displayName.lastIndexOf('.');
  if (lastDotIndex > 0) {
    extension = displayName.substring(lastDotIndex);
    displayName = displayName.substring(0, lastDotIndex);
  }
  if (!settings.showExtensions) extension = '';
  const lastDashIndex = displayName.lastIndexOf('-');
  if (lastDashIndex === -1) {
    return (boldParts.beforeDash ? `<strong>${esc(displayName)}</strong>` : esc(displayName)) +
      (extension ? (boldParts.extension ? `<strong>${esc(extension)}</strong>` : esc(extension)) : '');
  }
  const beforeDash = displayName.substring(0, lastDashIndex).trim();
  let afterDash = displayName.substring(lastDashIndex + 1).trim();
  let brackets = '';
  const bracketsMatch = afterDash.match(/\s*\([^)]*\)\s*$/);
  if (bracketsMatch) {
    brackets = bracketsMatch[0];
    afterDash = afterDash.substring(0, afterDash.length - brackets.length).trim();
  }
  return (boldParts.beforeDash ? `<strong>${esc(beforeDash + ' - ')}</strong>` : esc(beforeDash + ' - ')) +
    (boldParts.afterDash ? `<strong>${esc(afterDash)}</strong>` : esc(afterDash)) +
    (brackets ? (boldParts.brackets ? `<strong>${esc(brackets)}</strong>` : esc(brackets)) : '') +
    (extension ? (boldParts.extension ? `<strong>${esc(extension)}</strong>` : esc(extension)) : '');
}

// אורך של קובץ שמע/וידאו מתוך המטא דאטה בדפדפן (בפרויקט הישן רק mp3 ו mp4)
async function oldDurationFor(e, { allowFetch = true } = {}) {
  const ext = extOf(e.name);
  if (e.isDir || !(ext === 'mp3' || ext === 'mp4')) return null;
  const key = entryKey(e);
  if (durationCache.has(key)) return durationCache.get(key);
  if (!allowFetch) return null;
  const p = (async () => {
    try { return await mediaDuration(await e.getFile(), ext === 'mp3' ? 'audio' : 'video'); } catch { return null; }
  })();
  durationCache.set(key, p);
  return p;
}

function oldExportItems(expCfg, settings) {
  const scope = expCfg.scope;
  let items = state.entries.slice().sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  if (!settings.includeDirs) items = items.filter((e) => !e.isDir);
  if (scope === 'selected') {
    const sel = state.selected;
    items = items.filter((e) => sel.has(entryKey(e)));
    if (!items.length) return { items: [], error: 'לא נבחרו פריטים לייצוא' };
  }
  if (expCfg.types && expCfg.types.length === 0) {
    return { items: [], error: 'בחר לפחות סוג תוכן אחד', multi: false };
  }
  if (scope === 'audio' || scope === 'video') {
    items = items.filter((e) => !e.isDir && exportContentBucket(e) === scope);
    if (!items.length) return { items: [], error: `אין קבצי ${scope === 'audio' ? 'אודיו' : 'וידאו'} בתיקייה זו` };
  } else if (expCfg.multi && expCfg.types) {
    const set = new Set(expCfg.types);
    items = items.filter((e) => e.isDir || set.has(exportContentBucket(e)));
    if (!items.length) return { items: [], error: 'אין קבצים מהסוגים שנבחרו' };
  }
  return { items, error: null, multi: !!expCfg.multi, types: expCfg.types };
}

function oldExportStyles(settings) {
  const w = settings.widths;
  return `/* העתק נאמן של עיצוב .content-section מהפרויקט הישן */
* { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
:root {
  --border-color: #e2e8f0;
  --border-width: ${settings.borderWidth}px;
  --border-radius: ${settings.borderRadius}px;
  --name-width: ${w.name}px;
  --size-width: ${w.size}px;
  --duration-width: ${w.duration}px;
  --grid-columns: var(--name-width) var(--size-width) var(--duration-width);
}
html, body { direction: rtl; }
body {
  margin: 0;
  background: linear-gradient(135deg, #f6f9fc 0%, #eef2f7 100%);
  color: #2c3e50;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.page { display: block; }
.frame {
  width: 752px;
  max-width: 100%;
}
.content-section {
  display: flex;
  flex-direction: column;
  border-radius: var(--border-radius);
  position: relative;
  background: white;
  padding-bottom: ${settings.exportPadding}px;
}
.header-group {
  background: white;
  border-top: var(--border-width) solid var(--border-color);
  border-right: var(--border-width) solid var(--border-color);
  border-left: var(--border-width) solid var(--border-color);
  border-radius: var(--border-radius) var(--border-radius) 0 0;
  overflow: hidden;
}
.folder-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 1.5rem;
  background: white;
}
.folder-name { font-size: 1.2rem; font-weight: 700; }
.files-count { font-weight: 600; }
.filter-indicator {
  background: #2962ff;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 0.8rem;
  margin-top: 0.5rem;
  display: inline-block;
}
.table-headers {
  display: grid;
  grid-template-columns: var(--grid-columns);
  min-height: 48px;
  border-bottom: 1px solid var(--border-color);
}
.header-cell {
  font-weight: 600;
  text-align: right;
  border-right: 1px solid #f5f5f5;
  display: flex;
  align-items: center;
  padding: 12px 1.5rem;
  box-sizing: border-box;
  height: 48px;
  line-height: 1.5;
}
.header-cell:first-child { border-right: none; }
.header-cell:nth-child(2),
.header-cell:nth-child(3) { text-align: left; }
.table-container {
  border-right: var(--border-width) solid var(--border-color);
  border-left: var(--border-width) solid var(--border-color);
  border-bottom: var(--border-width) solid var(--border-color);
  border-radius: 0 0 var(--border-radius) var(--border-radius);
}
.content-table { width: 100%; border-collapse: collapse; border: none; }
.content-table td {
  border-right: 1px solid #f5f5f5;
  border-bottom: 1px solid #f5f5f5;
  padding: 12px 1.5rem;
  line-height: 1.5;
}
.content-table td:first-child { border-right: none; }
.content-table tr:last-child td { border-bottom: none; }
.file-row {
  display: grid;
  grid-template-columns: var(--grid-columns);
  min-height: 48px;
}
.file-row.directory { font-weight: 500; }
.file-row > * {
  display: flex;
  align-items: center;
  padding: 12px 1.5rem;
  box-sizing: border-box;
  height: 48px;
}
.file-row td { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.file-row td:first-child { text-align: right; }
.file-row td:nth-child(2),
.file-row td:nth-child(3) { text-align: left; }
.file-icon { margin-left: 0.5rem; font-size: 1.2rem; }
.file-name { vertical-align: middle; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.empty-state { text-align: center; color: #64748b; padding: 2rem; }
@media print { body { background: white; } .page { padding: 0; } .frame { box-shadow: none; padding: 0; width: auto; } }`;
}

function exportRowTag(e, picked) {
  if (!picked.multi || e.isDir) return '';
  const b = exportContentBucket(e);
  const label = EXPORT_TAG_LABELS[b] || '';
  if (!label) return '';
  return `<span class="filter-indicator" style="display:inline-block;margin-inline-start:8px;padding:0.15rem 0.5rem;font-size:0.75rem">${label}</span>`;
}

async function buildOldExportRows(items, settings, picked, { preview = false } = {}) {
  const rows = [];
  for (const e of items) {
    const dur = await oldDurationFor(e, { allowFetch: !preview });
    const icon = e.isDir ? '📁' : oldFileIcon(oldMime(e));
    const tag = exportRowTag(e, picked);
    rows.push(`<tr class="file-row${e.isDir ? ' directory' : ''}"><td><span class="file-icon">${icon}</span><span class="file-name"><span>${oldFormatFileName(e, settings)}</span>${tag}</span></td><td>${e.isDir ? '-' : esc(oldFormatSize(e.size || 0))}</td><td>${esc(oldFormatDuration(dur))}</td></tr>`);
  }
  if (!rows.length) rows.push('<tr><td colspan="3" class="empty-state">אין קבצים להצגה</td></tr>');
  return rows;
}

function readExportScopeConfig() {
  let scopeRadio = 'all';
  if ($('#expSelectedOnly') && $('#expSelectedOnly').checked) scopeRadio = 'selected';
  const legacy = document.querySelector('input[name="expScope"]:checked');
  if (legacy && (legacy.value === 'audio' || legacy.value === 'video')) scopeRadio = legacy.value;
  const contentTypes = readExportContentTypes();
  return effectiveExportScope(scopeRadio, contentTypes);
}

async function buildOldExport(expCfg, persistSettings = true, opts = {}) {
  const settings = readOldExportForm();
  if (persistSettings) saveOldExportSettings(settings);
  const picked = oldExportItems(expCfg, settings);
  if (picked.error) { if (persistSettings) toast(picked.error, true); return null; }
  let items = picked.items;
  const previewTrunc = opts.preview && picked.items.length > 48;
  if (previewTrunc) items = items.slice(0, 48);
  const rows = await buildOldExportRows(items, settings, picked, opts);
  let indicator = '';
  if (expCfg.scope === 'audio') indicator = '<div class="filter-indicator">קבצי שמע</div>';
  else if (expCfg.scope === 'video') indicator = '<div class="filter-indicator">קבצי וידאו</div>';
  else if (picked.multi && picked.types) {
    indicator = picked.types.map((t) => `<div class="filter-indicator">${EXPORT_TAG_LABELS[t] || t}</div>`).join('');
  }
  const scope = expCfg.scope;
  const folderName = currentFolderName();
  const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(folderName)}</title>
<style>
${oldExportStyles(settings)}
</style>
</head>
<body>
<div class="page"><div class="frame">
<div class="content-section">
  <div class="header-group">
    <div class="folder-info">
      <div class="folder-name">${esc(folderName)}</div>
      <div class="files-count">מספר קבצים: ${picked.items.length}</div>${indicator}${previewTrunc ? '<p style="font-size:0.8rem;color:#64748b;margin-top:4px">תצוגה מקדימה: 48 פריטים ראשונים</p>' : ''}
    </div>
    <div class="table-headers">
      <div class="header-cell">שם</div>
      <div class="header-cell">גודל</div>
      <div class="header-cell">אורך</div>
    </div>
  </div>
  <div class="table-container">
    <table class="content-table">
      <tbody>
${rows.join('\n')}
      </tbody>
    </table>
  </div>
</div>
</div></div>
</body>
</html>`;
  return { html, folderName, scope };
}

function readOldExportForm() {
  const num = (id, d) => { const v = parseInt($(id).value, 10); return isFinite(v) ? v : d; };
  return {
    widths: { name: num('#expWName', 530), size: num('#expWSize', 107), duration: num('#expWDur', 102) },
    showExtensions: $('#expExt').checked,
    includeDirs: $('#expDirs').checked,
    boldParts: { beforeDash: $('#expBBefore').checked, afterDash: $('#expBAfter').checked, brackets: $('#expBBrackets').checked, extension: $('#expBExt').checked },
    borderWidth: num('#expBorder', 1), borderRadius: num('#expRadius', 8), exportPadding: num('#expPad', 0),
  };
}

function downloadBlob(blob, filename) {
  const u = URL.createObjectURL(blob);
  const a = el('a', { href: u, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('הועתק ללוח');
    return true;
  } catch {
    const ta = el('textarea', { value: text });
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(ta);
    ta.focus(); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    toast(ok ? 'הועתק ללוח' : 'ההעתקה נכשלה', !ok);
    return ok;
  }
}

function inlineNodeStyles(src, dst, win) {
  const cs = win.getComputedStyle(src);
  let css = '';
  for (const prop of cs) css += `${prop}:${cs.getPropertyValue(prop)};`;
  dst.setAttribute('style', css);
  const srcChildren = src.children;
  for (let i = 0; i < srcChildren.length; i++) {
  const dstChildren = dst.children;
    if (dstChildren[i]) inlineNodeStyles(srcChildren[i], dstChildren[i], win);
  }
}

async function rasterizeExportHtml(fullHtml, mime = 'image/png', quality = 0.92) {
  const iframe = el('iframe', { sandbox: 'allow-same-origin' });
  iframe.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:3600px;border:0;opacity:0;pointer-events:none;z-index:-1';
  document.body.append(iframe);
  try {
    await new Promise((resolve, reject) => {
      iframe.onload = () => resolve();
      iframe.onerror = reject;
      iframe.srcdoc = fullHtml;
    });
    const doc = iframe.contentDocument;
    await doc.fonts.ready;
    await new Promise((r) => setTimeout(r, 120));
    const target = doc.querySelector('.content-section');
    if (!target) throw new Error('missing .content-section');
    const w = Math.ceil(target.getBoundingClientRect().width);
    const h = Math.ceil(target.scrollHeight);
    const clone = target.cloneNode(true);
    inlineNodeStyles(target, clone, doc.defaultView);
    clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    const outer = `<div xmlns="http://www.w3.org/1999/xhtml" dir="rtl" style="width:${w}px;height:${h}px;background:#fff;margin:0;padding:0">${clone.outerHTML}</div>`;
    const svg = `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${outer}</foreignObject></svg>`;
    const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    const img = await loadImageEl(dataUrl);
    const canvas = document.createElement('canvas');
    const scale = 2;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), mime, quality));
    return blob;
  } finally {
    iframe.remove();
  }
}

function getExpOutFormat() {
  return exportUi.out || 'html';
}

const EXP_SAVE_LABELS = { html: 'שמור HTML', png: 'שמור PNG', jpg: 'שמור JPEG' };

function setExpOutFormat(out) {
  exportUi.out = out;
  localStorage.setItem('lfe.expOut', out);
  document.querySelectorAll('#expOutGroup .seg').forEach((b) => {
    b.classList.toggle('active', b.dataset.out === out);
  });
  const copy = $('#expCopy');
  if (copy) copy.hidden = out !== 'html';
  const go = $('#expGo');
  if (go) {
    const lbl = EXP_SAVE_LABELS[out] || 'שמירה';
    let kbd = go.querySelector('kbd');
    go.textContent = '';
    go.append(document.createTextNode(lbl));
    if (!kbd) kbd = el('kbd', { text: 'Ctrl+Enter' });
    go.append(kbd);
  }
}

function paintContentChips() {
  const counts = exportBucketCounts();
  const labels = EXPORT_TAG_LABELS;
  document.querySelectorAll('.exp-content-chip').forEach((btn) => {
    const v = btn.dataset.bucket;
    const cb = $(`#expCt${v.charAt(0).toUpperCase()}${v.slice(1)}`);
    const on = cb && cb.checked;
    btn.classList.toggle('active', !!on);
    btn.textContent = `${labels[v] || v} · ${counts[v] || 0}`;
  });
}

function setExpLayoutMode(mode) {
  const isBoth = mode === 'both';
  $(isBoth ? '#expModeBoth' : '#expModeOld').checked = true;
  document.querySelectorAll('#expLayoutGroup .seg').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  const ctSec = $('#expContentTypesSection');
  const advTable = $('#expAdvancedTable');
  const advGal = $('#expAdvancedGallery');
  if (ctSec) ctSec.hidden = isBoth;
  if (advTable) advTable.hidden = isBoth;
  if (advGal) advGal.hidden = !isBoth;
}

function updateExportSummary() {
  const picked = oldExportItems(readExportScopeConfig(), readOldExportForm());
  const out = getExpOutFormat();
  const mode = document.querySelector('input[name="expMode"]:checked').value;
  if (picked.error) {
    $('#expSummary').textContent = `${picked.error} · ${EXP_SAVE_LABELS[out] || out}`;
    return;
  }
  const files = picked.items.filter((e) => !e.isDir);
  const dirs = picked.items.filter((e) => e.isDir).length;
  const bc = { audio: 0, video: 0, other: 0 };
  for (const e of files) {
    const b = exportContentBucket(e);
    if (b in bc) bc[b]++;
  }
  const scopeBits = [];
  if (bc.audio) scopeBits.push(`${bc.audio} שמע`);
  if (bc.video) scopeBits.push(`${bc.video} וידאו`);
  if (bc.other) scopeBits.push(`${bc.other} אחר`);
  const layout = mode === 'both' ? 'גלריה + רשימה' : 'טבלת תיעוד';
  let line = `ייצוא: ${picked.items.length} פריטים`;
  if (dirs) line += ` (${dirs} תיקיות)`;
  if (scopeBits.length) line += ` — ${scopeBits.join(', ')}`;
  line += ` · ${layout} · ${EXP_SAVE_LABELS[out]}`;
  $('#expSummary').textContent = line;
}

let previewTimer = 0;
function scheduleExportPreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(updateExportPreview, 120);
}

const EXPORT_TABLE_WIDTH = 752;

function fitExportPreviewFrame() {
  const frame = $('#expPreview');
  if (!frame) return;
  try {
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.documentElement.style.zoom = '';
    let style = doc.getElementById('lfe-preview-fit');
    if (!style) {
      style = doc.createElement('style');
      style.id = 'lfe-preview-fit';
      style.textContent = [
        'html,body{margin:0;padding:0;overflow:hidden;height:auto;width:100%;}',
        '.page{margin:0;padding:0;width:100%;overflow:hidden;}',
        '.lfe-preview-slot{width:100%;overflow:hidden;}',
        '.lfe-preview-zoom{display:block;margin-inline-start:auto;margin-inline-end:0;}',
        `.frame{width:${EXPORT_TABLE_WIDTH}px!important;max-width:${EXPORT_TABLE_WIDTH}px!important;margin:0;}`,
      ].join('');
      doc.head.append(style);
    }
    const inner = doc.querySelector('.frame');
    const page = doc.querySelector('.page');
    if (!inner || !page) return;
    let slot = page.querySelector('.lfe-preview-slot');
    if (!slot) {
      slot = doc.createElement('div');
      slot.className = 'lfe-preview-slot';
      page.replaceChildren(slot);
    }
    let zoomWrap = slot.querySelector('.lfe-preview-zoom');
    if (!zoomWrap) {
      zoomWrap = doc.createElement('div');
      zoomWrap.className = 'lfe-preview-zoom';
      slot.appendChild(zoomWrap);
    }
    if (inner.parentElement !== zoomWrap) zoomWrap.appendChild(inner);
    inner.style.width = EXPORT_TABLE_WIDTH + 'px';
    inner.style.maxWidth = EXPORT_TABLE_WIDTH + 'px';
    inner.style.transform = '';
    const avail = frame.clientWidth - 10;
    if (avail < 48) return;
    const scale = Math.min(1, avail / EXPORT_TABLE_WIDTH);
    zoomWrap.style.zoom = String(scale);
    zoomWrap.style.width = EXPORT_TABLE_WIDTH + 'px';
    slot.style.height = Math.ceil(inner.offsetHeight * scale) + 'px';
    void inner.offsetHeight;
  } catch (_) { /* sandbox */ }
}

function bindExportPreviewResize() {
  const wrap = document.querySelector('.export-preview-wrap');
  const frame = $('#expPreview');
  if (!wrap || !frame || wrap._lfeRo) return;
  const ro = new ResizeObserver(() => {
    if ($('#exportOverlay').hidden) return;
    requestAnimationFrame(fitExportPreviewFrame);
  });
  ro.observe(wrap);
  wrap._lfeRo = ro;
}

async function updateExportPreview() {
  const mode = document.querySelector('input[name="expMode"]:checked').value;
  const frame = $('#expPreview');
  if (!frame) return;
  bindExportPreviewResize();
  frame.onload = () => {
    const doc = frame.contentDocument;
    const run = () => requestAnimationFrame(() => requestAnimationFrame(fitExportPreviewFrame));
    if (doc && doc.fonts && doc.fonts.ready) doc.fonts.ready.then(run);
    else run();
  };
  if (mode !== 'old') {
    frame.srcdoc = '<!DOCTYPE html><html lang="he" dir="rtl"><body style="font-family:Segoe UI;padding:16px;color:#64748b">תצוגה מקדימה זמינה לטבלת התיעוד. בגלריה התצוגה תיווצר בשמירה.</body></html>';
    return;
  }
  const expCfg = readExportScopeConfig();
  const token = ++exportUi.previewToken;
  const res = await buildOldExport(expCfg, false, { preview: true });
  if (!res || token !== exportUi.previewToken) return;
  frame.srcdoc = res.html;
}

// שם קובץ כמו בפרויקט הישן: שם_התיקייה_[אודיו/וידאו_]חותמת זמן
function oldExportFileName(folderName, scope, ext) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const typeText = scope === 'audio' ? 'אודיו_' : scope === 'video' ? 'וידאו_' : '';
  return `${folderName}_${typeText}${timestamp}.${ext}`.replace(/[\\/:*?"<>|]/g, '_');
}

async function runExport() {
  const mode = document.querySelector('input[name="expMode"]:checked').value;
  const expCfg = readExportScopeConfig();
  const out = getExpOutFormat();
  if (mode !== 'old' && out !== 'html') {
    toast('תמונת PNG/JPG זמינה רק לטבלת התיעוד', true);
    return;
  }
  $('#exportOverlay').hidden = true;
  setLoading(true);
  try {
    if (mode === 'old') {
      const res = await buildOldExport(expCfg);
      if (!res) return;
      if (out === 'html') {
        const blob = new Blob([res.html], { type: 'text/html;charset=utf-8' });
        downloadBlob(blob, oldExportFileName(res.folderName, res.scope, 'html'));
        toast(`קובץ HTML נשמר (${formatSize(blob.size)})`);
        return;
      }
      const mime = out === 'png' ? 'image/png' : 'image/jpeg';
      const imgBlob = await rasterizeExportHtml(res.html, mime, 0.93);
      downloadBlob(imgBlob, oldExportFileName(res.folderName, res.scope, out === 'png' ? 'png' : 'jpg'));
      toast(`קובץ ${out.toUpperCase()} נשמר (${formatSize(imgBlob.size)})`);
      return;
    }
    await runGalleryExport();
  } catch (err) {
    console.error(err);
    toast('הייצוא נכשל: ' + (err.message || err), true);
  } finally {
    setLoading(false);
  }
}

async function copyExportHtml() {
  const mode = document.querySelector('input[name="expMode"]:checked').value;
  if (mode !== 'old') { toast('העתקת HTML זמינה לטבלת התיעוד', true); return; }
  const expCfg = readExportScopeConfig();
  setLoading(true);
  try {
    const res = await buildOldExport(expCfg, false);
    if (!res) return;
    await copyText(res.html);
  } finally {
    setLoading(false);
  }
}

async function runGalleryExport() {
  const recursive = $('#expRecursive').checked;
  const full = $('#expFull').checked;
  const title = currentFolderName();
  const items = await collectForExport(recursive);
  const images = items.filter((x) => x.entry.kind === 'image');
  if (!images.length) { toast('לא נמצאו תמונות בתיקייה', true); return; }
  const galleryHtml = [];
  let i = 0;
  for (const x of images) {
    i++;
    try {
      const f = await x.entry.getFile();
      const big = await imageToDataURL(f, full);
      const th = (await thumbDataURL(f)) || big;
      const cap = x.rel ? x.rel + '/' + x.entry.name : x.entry.name;
      const meta = [formatSize(x.entry.size), formatDate(x.entry.mtime)].filter(Boolean);
      galleryHtml.push(`<figure class="g-item"><a href="${big}" target="_blank" data-full="${i}"><img loading="lazy" src="${th}" alt="${esc(x.entry.name)}"></a><figcaption><span class="fn" dir="ltr">${esc(cap)}</span><span class="fm">${esc(meta.join(' · '))}</span></figcaption></figure>`);
    } catch (err) { console.warn('skip image', x.entry.name, err); }
  }
  const tableRows = items.map((x, i) => {
    const name = x.rel ? x.rel + '/' + x.entry.name : x.entry.name;
    const size = formatSize(x.entry.size);
    return `<tr><td class="num">${i + 1}</td><td class="fn" dir="ltr">${esc(name)}</td><td>${esc(size)}</td></tr>`;
  }).join('\n');
  const tableHtml = `<table class="lst"><thead><tr><th>#</th><th>שם</th><th>גודל</th></tr></thead><tbody>\n${tableRows}\n</tbody></table>`;
  const html = buildExportDocument({ title, galleryHtml: galleryHtml.join('\n'), tableHtml, count: items.length, imgCount: images.length, mode: 'both' });
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  downloadBlob(blob, `${title.replace(/[\\/:*?"<>|]/g, '_')}.html`);
  toast(`קובץ ה־HTML נוצר (${formatSize(blob.size)})`);
}

function buildExportDocument({ title, galleryHtml, tableHtml, count, imgCount, mode }) {
  const summary = [];
  if (mode !== 'gallery') summary.push(`${count} קבצים`);
  if (mode !== 'list') summary.push(`${imgCount} תמונות`);
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; background: #f4f7fb; color: #2c3e50; }
  header { background: linear-gradient(135deg, #2962ff, #1e88e5); color: #fff; padding: 26px 20px; text-align: center; }
  header h1 { margin: 0 0 6px; font-size: 28px; }
  header .sub { opacity: .9; font-size: 14px; }
  main { max-width: 1300px; margin: 0 auto; padding: 22px 16px 60px; }
  h2 { font-size: 20px; margin: 26px 0 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
  .g-item { margin: 0; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
  .g-item img { width: 100%; aspect-ratio: 4/3; object-fit: cover; display: block; cursor: zoom-in; }
  figcaption { padding: 8px 10px; font-size: 13px; }
  figcaption .fn { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
  figcaption .fm { display: block; color: #64748b; font-size: 12px; margin-top: 2px; }
  table.lst { width: 100%; border-collapse: collapse; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
  table.lst th, table.lst td { padding: 9px 14px; border-bottom: 1px solid #eef2f7; text-align: right; }
  table.lst th { background: #f8fafc; color: #64748b; font-size: 13px; }
  table.lst td.num { color: #94a3b8; width: 40px; }
  td.fn { text-align: right; }
  #lb { position: fixed; inset: 0; background: rgba(15,23,42,.9); display: none; align-items: center; justify-content: center; z-index: 9; }
  #lb.on { display: flex; }
  #lb img { max-width: 94vw; max-height: 92vh; }
  footer { text-align: center; color: #94a3b8; font-size: 12px; padding: 20px; }
  @media print { header { background: none; color: #000; } }
</style>
</head>
<body>
<header><h1>${esc(title)}</h1><div class="sub">${esc(summary.join(' · '))} · נוצר בתאריך ${esc(formatDate(Date.now()))}</div></header>
<main>
${galleryHtml ? `<section><div class="grid">\n${galleryHtml}\n</div></section>` : ''}
${tableHtml ? `<section><h2>רשימת הקבצים</h2>${tableHtml}</section>` : ''}
</main>
<footer>נוצר באמצעות סייר קבצים מקומי</footer>
<div id="lb"><img alt=""></div>
<script>
(function(){
  var lb = document.getElementById('lb'), img = lb.querySelector('img');
  document.addEventListener('click', function(e){
    var a = e.target.closest('a[data-full]');
    if (a) { e.preventDefault(); img.src = a.getAttribute('href'); lb.classList.add('on'); return; }
    if (e.target === lb || e.target === img) lb.classList.remove('on');
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') lb.classList.remove('on'); });
})();
<\/script>
</body>
</html>`;
}

function currentFolderName() {
  return state.path.length ? state.path[state.path.length - 1] : (state.root ? state.root.name : 'תיקייה');
}

async function openExportDialog() {
  const st = loadOldExportSettings();
  $('#expWName').value = st.widths.name; $('#expWSize').value = st.widths.size; $('#expWDur').value = st.widths.duration;
  $('#expExt').checked = st.showExtensions; $('#expDirs').checked = st.includeDirs;
  $('#expBBefore').checked = st.boldParts.beforeDash; $('#expBAfter').checked = st.boldParts.afterDash;
  $('#expBBrackets').checked = st.boldParts.brackets; $('#expBExt').checked = st.boldParts.extension;
  $('#expBorder').value = st.borderWidth; $('#expRadius').value = st.borderRadius; $('#expPad').value = st.exportPadding;
  document.querySelector('input[name="expScope"][value="all"]').checked = true;
  $('#expSelectedOnly').checked = false;
  ['Audio', 'Video', 'Other'].forEach((k) => { const c = $(`#expCt${k}`); if (c) c.checked = true; });
  const selN = state.selected.size;
  $('#expScopeSelectedSection').hidden = selN === 0;
  $('#expSelectedLbl').textContent = selN ? `ייצוא ${selN} פריטים שנבחרו` : 'ייצוא פריטים שנבחרו';
  setExpOutFormat(getExpOutFormat());
  const layoutMode = localStorage.getItem('lfe.expMode') || 'old';
  setExpLayoutMode(layoutMode === 'both' ? 'both' : 'old');
  paintContentChips();
  $('#exportOverlay').hidden = false;
  updateExportSummary();
  scheduleExportPreview();
}

function closeExportDialog() { $('#exportOverlay').hidden = true; }

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  localStorage.setItem('lfe.theme', dark ? 'dark' : 'light');
  const btn = $('#btnTheme');
  if (btn) {
    setIconButton(btn, dark ? 'sun' : 'moon');
    btn.title = dark ? 'מצב בהיר (D)' : 'מצב כהה (D)';
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }
}

function toggleTheme() {
  const now = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(now === 'dark' ? 'light' : 'dark');
}

/* ---------------- events ---------------- */
function initEvents() {
  $('#btnPick').addEventListener('click', pickFolder);
  $('#btnPickWelcome').addEventListener('click', pickFolder);
  $('#dirInput').addEventListener('change', async (ev) => {
    const files = ev.target.files;
    if (files && files.length) await openSnapshotRoot(files);
    ev.target.value = '';
  });
  $('#btnUp').addEventListener('click', () => { if (state.path.length) navigateTo(state.path.slice(0, -1)); });
  $('#btnRefresh').addEventListener('click', async () => {
    if (state.root && state.root.kind === 'snapshot') { toast('במצב גיבוי צריך לבחור את התיקייה מחדש כדי לרענן'); $('#dirInput').click(); return; }
    await loadCurrent();
  });
  $('#search').addEventListener('input', (e) => { state.query = e.target.value; renderLight(); });
  const typePanel = $('#typeFilterPanel');
  $('#typeFilterBtn').addEventListener('click', (ev) => {
    ev.stopPropagation();
    const open = typePanel.hidden;
    typePanel.hidden = !open;
    $('#typeFilterBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', (ev) => {
    if (typePanel && !ev.target.closest('.filter-menu')) typePanel.hidden = true;
  });
  const syncTypeFilters = () => {
    state.typeFilters = readTypeFiltersFromUI();
    renderLight();
  };
  $('#typeFilterAll').addEventListener('change', () => {
    if ($('#typeFilterAll').checked) document.querySelectorAll('.type-filter-cb').forEach((c) => { c.checked = false; });
    syncTypeFilters();
  });
  document.querySelectorAll('.type-filter-cb').forEach((cb) => {
    cb.addEventListener('change', () => {
      if (cb.checked) $('#typeFilterAll').checked = false;
      else if (!document.querySelector('.type-filter-cb:checked')) $('#typeFilterAll').checked = true;
      syncTypeFilters();
    });
  });
  $('#sortBy').addEventListener('change', (e) => { state.sortBy = e.target.value; localStorage.setItem('lfe.sortBy', state.sortBy); renderLight(); });
  $('#btnSortDir').addEventListener('click', () => { state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc'; localStorage.setItem('lfe.sortDir', state.sortDir); renderLight(); });
  $('#btnView').addEventListener('click', () => { state.view = state.view === 'gallery' ? 'list' : 'gallery'; localStorage.setItem('lfe.view', state.view); renderLight(); });

  $('#btnExport').addEventListener('click', openExportDialog);
  $('#btnTheme').addEventListener('click', toggleTheme);
  $('#expCancel').addEventListener('click', closeExportDialog);
  $('#expClose').addEventListener('click', closeExportDialog);
  $('#expGo').addEventListener('click', runExport);
  $('#expCopy').addEventListener('click', copyExportHtml);
  const onExpFormChange = () => {
    updateExportSummary();
    scheduleExportPreview();
  };
  document.querySelectorAll('#expOutGroup .seg').forEach((b) => b.addEventListener('click', () => {
    setExpOutFormat(b.dataset.out);
    onExpFormChange();
  }));
  document.querySelectorAll('#expLayoutGroup .seg').forEach((b) => b.addEventListener('click', () => {
    setExpLayoutMode(b.dataset.mode);
    localStorage.setItem('lfe.expMode', b.dataset.mode);
    onExpFormChange();
  }));
  $('#expSelectedOnly').addEventListener('change', () => {
    if ($('#expSelectedOnly').checked && state.selected.size === 0) {
      $('#expSelectedOnly').checked = false;
      toast('לא נבחרו פריטים', true);
      return;
    }
    document.querySelector('input[name="expScope"][value="all"]').checked = !$('#expSelectedOnly').checked;
    onExpFormChange();
  });
  document.querySelectorAll('.exp-content-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.bucket;
      const id = { audio: 'Audio', video: 'Video', other: 'Other' }[v];
      const cb = $(`#expCt${id}`);
      if (!cb) return;
      const on = document.querySelectorAll('.exp-content-ct:checked').length;
      if (cb.checked && on <= 1) {
        toast('חייב להישאר לפחות סוג תוכן אחד פעיל', true);
        return;
      }
      cb.checked = !cb.checked;
      document.querySelector('input[name="expScope"][value="all"]').checked = true;
      $('#expScopeLegacyAudio').checked = false;
      $('#expScopeLegacyVideo').checked = false;
      paintContentChips();
      onExpFormChange();
    });
  });
  document.querySelectorAll('input[name="expMode"]').forEach((r) => r.addEventListener('change', onExpFormChange));
  ['expWName', 'expWSize', 'expWDur', 'expBorder', 'expRadius', 'expPad'].forEach((id) => {
    $(('#' + id)).addEventListener('input', onExpFormChange);
  });
  ['expExt', 'expDirs', 'expBBefore', 'expBAfter', 'expBBrackets', 'expBExt'].forEach((id) => {
    $(('#' + id)).addEventListener('change', onExpFormChange);
  });
  $('#exportOverlay').addEventListener('click', (e) => { if (e.target === $('#exportOverlay')) closeExportDialog(); });

  $('#lbClose').addEventListener('click', closePreview);
  $('#lbPrev').addEventListener('click', () => previewStep(-1));
  $('#lbNext').addEventListener('click', () => previewStep(1));
  $('#lbDownload').addEventListener('click', downloadCurrent);
  $('#overlay').addEventListener('click', (e) => { if (e.target === $('#overlay') || e.target === $('#lbStage')) closePreview(); });

  document.addEventListener('keydown', (e) => {
    if (!$('#overlay').hidden) {
      if (e.key === 'Escape') closePreview();
      else if (e.key === 'ArrowRight') previewStep(-1); // RTL: ימינה = הקודם
      else if (e.key === 'ArrowLeft') previewStep(1);
      return;
    }
    if (!$('#exportOverlay').hidden) {
      if (e.key === 'Escape') closeExportDialog();
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runExport(); }
      return;
    }
    if (e.key === 'Backspace' && state.root && document.activeElement !== $('#search')) { e.preventDefault(); if (state.path.length) navigateTo(state.path.slice(0, -1)); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && state.root) { e.preventDefault(); $('#search').focus(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e' && state.root) { e.preventDefault(); openExportDialog(); }
    if (e.key.toLowerCase() === 'v' && state.root && document.activeElement !== $('#search')) {
      state.view = state.view === 'gallery' ? 'list' : 'gallery';
      localStorage.setItem('lfe.view', state.view);
      renderContent(); updateSortUI();
    }
    if (e.key.toLowerCase() === 'd' && !e.ctrlKey && !e.metaKey && document.activeElement !== $('#search') && document.activeElement.tagName !== 'INPUT') toggleTheme();
  });

  // גרירה של תיקייה לחלון (כרום ואדג')
  window.addEventListener('dragover', (e) => { e.preventDefault(); });
  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    const item = e.dataTransfer && e.dataTransfer.items && e.dataTransfer.items[0];
    if (!item) return;
    if (HAS_FS_ACCESS && item.getAsFileSystemHandle) {
      try {
        const h = await item.getAsFileSystemHandle();
        if (h && h.kind === 'directory') { await openFsRoot(h); return; }
        toast('אפשר לגרור רק תיקייה', true);
      } catch (err) { console.warn(err); }
    }
  });
}

function initWelcome() {
  if (!HAS_FS_ACCESS) {
    const n = $('#welcomeNotice');
    n.hidden = false;
    n.textContent = 'הדפדפן הזה לא תומך בבחירת תיקייה ישירה (File System Access API). הבחירה תיעשה דרך בורר קבצים רגיל, לקריאה בלבד. לחוויה מלאה, כולל זכירת תיקיות אחרונות, מומלץ כרום או אדג׳ במחשב.';
    const lbl = $('#btnPick .lbl');
    if (lbl) lbl.textContent = 'בחר תיקייה (מצב גיבוי)';
  }
  if (!window.isSecureContext) {
    const n = $('#welcomeNotice');
    n.hidden = false;
    n.textContent += ' הדף לא נטען בהקשר מאובטח, וייתכן שחלק מהיכולות לא יעבדו.';
  }
  renderRecent();
  updateSortUI();
}

decorateToolbar();
applyTheme(localStorage.getItem('lfe.theme') === 'dark' ? 'dark' : 'light');
initEvents();
initWelcome();

// חשיפה לבדיקות
window.__lfe = { state, openSnapshotRoot, openFsRoot, renderLight, renderAll, durationCache };
