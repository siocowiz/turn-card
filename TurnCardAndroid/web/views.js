const searchIndex = new Map(),
  scrollState = new Map();
let gridTiles = null,
  eligible = [];
function invalidateTiles() {
  gridTiles = null;
}
const kinds = ['Collection', 'Aids', 'Saved', 'Mine'];
const isLib = (t) => kinds.includes(t);
let viewsChanged = false,
  session = {},
  which = 'Plays',
  section = 'All categories',
  queryOpen = false,
  lib = 'Collection';
try {
  const previous = JSON.parse(sessionStorage.getItem(key) || '{}');
  if (previous && typeof previous === 'object' && !Array.isArray(previous)) {
    session = previous;
    if (!Array.isArray(session.names)) delete session.names;
  }
} catch {}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function keepTable() {
  session.filters = filters;
  try {
    sessionStorage.setItem(key, JSON.stringify(session));
  } catch {}
}
function centered() {
  if (!featured[active]) return;
  session.center = featured[active].id;
  keepTable();
  if (!shortlist && !labelFor(filters)) {
    db.center = session.center;
    progress();
  }
  resumeSlot();
}
function resumeSlot() {
  const el = $('#returnSlot'),
    g = byId(db.last);
  el.replaceChildren();
  if (!g || g === featured[active] || !db.bookmarks[g.id] || !fits(g) || (shortlist && !saved.has(g.id)))
    return;
  const b = document.createElement('button');
  b.className = 'quickResume';
  b.innerHTML = icon('history') + '<strong>Resume ' + esc(g.name) + '</strong>' + icon('right');
  b.onclick = () => detail(g);
  el.append(b);
}
function apply(f, onlySaved = false) {
  const old = session.center;
  filters = { ...f };
  shuffled = [];
  picked = null;
  shortlist = onlySaved && category === 'Shelf';
  session.center = labelFor(filters) ? old : db.center;
  keepTable();
  mount(lineup());
  rails();
  pickLabel();
  if (isLib(category)) renderGrid();
  window.scrollTo(0, 0);
}
function bar() {
  const home = category === 'Shelf',
    activity = category === 'History';
  $('#tableBar').hidden = activity;
  $('#home').hidden = !home;
  $('#browse').hidden = !isLib(category);
  $('#activity').hidden = !activity;
  $('#app').classList.toggle('library', isLib(category));
  const index = home ? 0 : activity ? 2 : 1;
  document
    .querySelectorAll('nav button')
    .forEach((b, i) => b.setAttribute('aria-current', i === index ? 'page' : 'false'));
}
function go(name, pickingNow = false, back = false) {
  cancelGuide();
  const old = category;
  if (old !== name) scrollState.set(old, window.scrollY);
  if (old !== name && !back) {
    try {
      history.pushState({ view: name }, '');
    } catch {}
  }
  if (!pickingNow) $('#toast').hidden = true;
  if (shortlist && name !== 'Shelf') {
    shortlist = false;
    shuffled = [];
    picked = null;
    mount(lineup());
    rails();
  }
  category = name;
  bar();
  if (isLib(name)) {
    lib = name;
    renderGrid();
  }
  if (name === 'History') renderHistory();
  if (name === 'Shelf') {
    paint(pos);
    if (viewsChanged && (!scrollState.get(name) || pickingNow)) rails();
    else resumeSlot();
  }
  pickLabel();
  window.scrollTo(0, pickingNow ? 0 : scrollState.get(name) || 0);
}
function library(kind = 'Collection', sub = 'All categories', search = false) {
  if (!isLib(category) || kind !== category || sub !== section || search) scrollState.set(kind, 0);
  section = sub;
  queryOpen = search;
  $('#q').value = '';
  $('#queryRow').hidden = !search;
  go(kind);
  if (search) $('#q').focus({ preventScroll: true });
}
function globalSearch() {
  if (isLib(category) && queryOpen) {
    $('#q').focus();
    $('#q').select();
    window.scrollTo(0, 0);
    return;
  }
  library('Collection', 'All categories', true);
}
function indexGames() {
  invalidateTiles();
  games.sort((a, b) => nameOrder.compare(a.name, b.name));
  rebuildIndex(games);
  for (const g of games)
    if (!searchIndex.has(g.id))
      searchIndex.set(
        g.id,
        norm([g.name, g.edition, g.type, ...(g.tags || []), ...(g.searchAliases || [])].join(' ')),
      );
}
function switcher(id, tabs, current, fn) {
  const el = $(id);
  el.replaceChildren();
  for (const [tab, label] of Object.entries(tabs)) {
    const b = document.createElement('button');
    b.textContent = label;
    b.setAttribute('aria-pressed', current === tab);
    b.onclick = () => fn(tab);
    el.append(b);
  }
}
function renderGrid() {
  switcher(
    '#kinds',
    { Collection: 'All games', Aids: 'Player aids', Saved: 'Saved', Mine: 'Yours' },
    category,
    (k) => library(k),
  );
  const rows = shelfData().filter(([_, arr]) => arr.length),
    options = $('#shelves');
  if (!rows.some(([n]) => n === section)) section = 'All categories';
  options.replaceChildren(new Option('All categories'));
  for (const [name] of rows) options.add(new Option(name));
  options.value = section;
  const allowed = new Set(rows.find(([n]) => n === section)?.[1] || games);
  eligible = games.filter(
    (g) =>
      allowed.has(g) &&
      fits(g) &&
      (category !== 'Saved' || saved.has(g.id)) &&
      (category !== 'Aids' || g.aid) &&
      (category !== 'Mine' || g.mine),
  );
  if (!gridTiles) {
    const grid = $('#grid');
    tiles(grid, games, true);
    gridTiles = Array.from(grid.children);
  }
  filterGrid();
  pickLabel();
}
function filterGrid() {
  const words = norm($('#q').value).split(' ');
  const items = eligible.filter((g) => words.every((word) => searchIndex.get(g.id).includes(word)));
  const visible = new Set(items.map((g) => g.id));
  for (const tile of gridTiles) {
    const hide = !visible.has(tile.dataset.game);
    if (tile.hidden !== hide) tile.hidden = hide;
  }
  $('#clear').ariaLabel = $('#q').value ? 'Clear search' : 'Close search';
  $('#count').textContent = items.length + (items.length === 1 ? ' title' : ' titles');
  const jump = $('#index');
  jump.replaceChildren(new Option('A–Z', ''));
  let last = '';
  for (let g of items) {
    const c = norm(g.name)[0]?.toUpperCase() || '#';
    if (c !== last) jump.add(new Option(c, g.id));
    last = c;
  }
  jump.disabled = !items.length;
  const empty = $('#empty');
  empty.replaceChildren();
  if (!items.length) {
    empty.textContent =
      category === 'Saved' && !saved.size
        ? 'Bookmark a cover to start a shortlist.'
        : category === 'Mine' && !db.custom.length
          ? 'Add your first game to the library.'
          : 'No matches. Try a different name or clear the table filters.';
    if (category === 'Mine' || $('#q').value.trim()) {
      let b = document.createElement('button');
      b.className = 'menuRow';
      b.innerHTML = icon('plus') + 'Add a game';
      b.onclick = () => newGame($('#q').value.trim());
      empty.append(b);
    }
  }
}
$('#shelves').onchange = (e) => {
  section = e.target.value;
  renderGrid();
};
$('#index').onchange = (e) => {
  const b = [...$('#grid').children].find((el) => el.dataset.game === e.target.value);
  if (b) {
    b.focus({ preventScroll: true });
    b.scrollIntoView({ block: 'start' });
    e.target.value = '';
  }
};
$('#q').oninput = filterGrid;
$('#clear').onclick = () => {
  if (!$('#q').value) {
    $('#queryRow').hidden = true;
    queryOpen = false;
    return;
  }
  $('#q').value = '';
  filterGrid();
  $('#q').focus();
};
function updateUI() {
  if (isLib(category)) renderGrid();
  if (category === 'History') renderHistory();
  rails();
}
