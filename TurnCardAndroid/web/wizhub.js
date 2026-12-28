// Only built-in identifiers and validated reading positions cross this boundary.
function shelfCopy(input, catalog) {
  if (input?.format !== 'turn-card-shelf-v1' || !Array.isArray(input.pins) ||
      !input.bookmarks || typeof input.bookmarks !== 'object' || Array.isArray(input.bookmarks))
    throw Error('Choose a Turn Card shelf backup.');
  const known = new Map(catalog.filter(g => !g.mine).map(g => [g.id, g]));
  const pins = [...new Set(input.pins.filter(id => known.has(id)))];
  const bookmarks = Object.create(null);
  for (const [id, mark] of Object.entries(input.bookmarks)) {
    const game = known.get(id);
    if (!game?.aid || !game.counts.includes(mark?.n) ||
        !Number.isInteger(mark.k) || mark.k < 0 || mark.k > 300) continue;
    const y = mark.points?.[mark.k];
    const points = Number.isSafeInteger(y) && y >= 0 && y <= 10000000 ? { [mark.k]: y } : {};
    bookmarks[id] = { n: mark.n, k: mark.k, points, open: {} };
  }
  return { format: input.format, pins, bookmarks };
}

function currentShelfCopy() {
  const file = shelfCopy({ format: 'turn-card-shelf-v1', pins: [...saved], bookmarks: db.bookmarks }, games);
  const empty = !file.pins.length && !Object.keys(file.bookmarks).length;
  return empty || protectedSnapshot ? null : JSON.stringify(file);
}

function openShelfCopy() {
  native.wizHub(currentShelfCopy());
}

if (typeof window !== 'undefined' && window.setInterval) {
  window.setInterval(() => {
    if (document.hidden || !native?.backupSelection?.()) return;
    const file = currentShelfCopy();
    if (file) native.offerBackup('all', file);
  }, 30000);
}

function restoreShelf(file) {
  if (protectedSnapshot) throw Error('Device storage is unreadable. Keep the backup safe.');
  const copy = shelfCopy(file, games);
  const pins = [...new Set([...saved, ...copy.pins])];
  const bookmarks = { ...copy.bookmarks, ...db.bookmarks };
  const count = pins.length - saved.size + Object.keys(bookmarks).length - Object.keys(db.bookmarks).length;
  if (!count) return show('Shelf up to date', '<p>No missing favorites or bookmarks were found.</p>');
  // Save the complete record first, preserving unrelated data. Update the separate
  // reading cache before exposing the new state in memory.
  clearTimeout(progressTimer);
  const next = { ...db, pins, bookmarks };
  const ui = JSON.stringify(Object.fromEntries(uiFields.map(k => [k, next[k]])));
  const before = localStorage.getItem(key);
  localStorage.setItem(key, JSON.stringify(next));
  try {
    localStorage.setItem(uiKey, ui);
  } catch (err) {
    if (before == null) localStorage.removeItem(key);
    else localStorage.setItem(key, before);
    progress();
    throw err;
  }
  lastProgress = ui;
  Object.assign(db, next);
  pins.forEach(id => saved.add(id));
  apply(filters);
  show('Shelf restored', '<p>Added ' + count + ' missing items. Existing bookmarks and plays were kept.</p>');
}
