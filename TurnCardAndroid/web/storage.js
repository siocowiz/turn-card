const key = 'turn-card-gamenight-2',
  P = TurnCardPlays,
  M = TurnCardMyGames;
let db = {
    pins: [],
    bookmarks: {},
    notes: {},
    logs: [],
    big: false,
    awake: false,
    hidden: [],
    order: [],
    custom: [],
    covers: {},
    roster: [],
    views: [],
    popular: {},
    theme: 'dark',
    changes: 0,
  },
  persistent = true;

// Keep the v1.29 record format. Frequently changing UI state lives separately,
// so scrolling, switching tabs and swiping don't serialize history or photos.
const uiKey = key + '.reader';
const uiFields = [
  'bookmarks',
  'last',
  'views',
  'popular',
  'searches',
  'center',
  'theme',
  'big',
  'awake',
  'order',
  'hidden',
];
let progressTimer,
  lastProgress = '',
  protectedSnapshot = false;
try {
  const snapshot = JSON.parse(localStorage.getItem(key) || '{}');
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot))
    throw Error('Invalid snapshot');
  for (const [field, value] of Object.entries(db)) {
    if (!(field in snapshot)) continue;
    if (
      snapshot[field] === null ||
      typeof value !== typeof snapshot[field] ||
      Array.isArray(value) !== Array.isArray(snapshot[field])
    )
      throw Error('Invalid ' + field);
  }
  Object.assign(db, snapshot);
} catch {
  protectedSnapshot = true;
  persistent = false;
}
try {
  const state = JSON.parse(localStorage.getItem(uiKey) || '{}');
  for (const field of uiFields)
    if (Object.hasOwn(state, field)) {
      const value = state[field];
      if (value == null) continue;
      if (
        field === 'searches'
          ? typeof value === 'object' && !Array.isArray(value)
          : field === 'last' || field === 'center'
            ? typeof value === 'string'
            : typeof value === typeof db[field] && Array.isArray(value) === Array.isArray(db[field])
      )
        db[field] = value;
    }
} catch {
  /* A corrupt progress cache should never prevent a backup. */
}
const saved = new Set(db.pins);
function flushProgress() {
  clearTimeout(progressTimer);
  if (protectedSnapshot) return;
  const text = JSON.stringify(Object.fromEntries(uiFields.map((k) => [k, db[k]])));
  if (lastProgress === text) return;
  try {
    localStorage.setItem(uiKey, text);
    lastProgress = text;
  } catch {
    persistent = false;
  }
}
function progress() {
  clearTimeout(progressTimer);
  progressTimer = setTimeout(flushProgress, 160);
}
function store() {
  if (protectedSnapshot) return false;
  db.pins = [...saved];
  try {
    localStorage.setItem(key, JSON.stringify(db));
    persistent = true;
    return true;
  } catch {
    persistent = false;
    return false;
  }
}
