// Play records are immutable. Rebuild once after a save, undo, or restore.
let historyCache;
function playIndex() {
  if (historyCache?.source === db.logs) return historyCache;
  const all = db.logs.slice().sort((a, b) => b.date.localeCompare(a.date) || b.saved - a.saved);
  const byGame = new Map();
  for (const play of all) {
    if (!byGame.has(play.id)) byGame.set(play.id, []);
    byGame.get(play.id).push(play);
  }
  historyCache = { source: db.logs, all, byGame, ids: [...byGame.keys()] };
  return historyCache;
}
function dateLabel(s) {
  return new Date(s + 'T12:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
function remind() {
  return db.changes >= 5
    ? '<button id="remind" class="menuRow">' +
        icon('backup') +
        '<span>' +
        db.changes +
        ' changes since backup</span>Back up</button>'
    : '';
}
function renderHistory() {
  const index = playIndex(),
    { all, byGame, ids } = index;
  const stats = (index.stats ??= P.summary(all.map(exportLog)).players);
  const host = $('#activity');
  host.innerHTML =
    '<div class="between"><h1>History</h1><button class="round" id="newPlay" aria-label="Log a play">' +
    icon('plus') +
    '</button></div>' +
    '<div class="numbers">' +
    [
      ['Plays', all.length],
      ['Games', ids.length],
      ['Players', stats.length],
    ]
      .map(([t, v]) => '<div><strong>' + v + '</strong><span>' + t + '</span></div>')
      .join('') +
    '</div>' +
    '<div id="periods" class="switches"></div>' +
    remind() +
    '<div id="events"></div>';
  $('#newPlay').onclick = chooseLog;
  if ($('#remind')) $('#remind').onclick = backup;
  switcher('#periods', { Plays: 'Plays', Games: 'Games', Players: 'Players' }, which, (t) => {
    which = t;
    renderHistory();
  });
  const box = $('#events');
  if (!all.length) {
    box.innerHTML =
      '<div class="emptyHistory">' +
      icon('stats') +
      '<h2>Who’s at the table?</h2><p>Log a game to see past players, scores and wins here.</p><button class="primary">Log a play</button><button class="label">Restore a backup</button></div>';
    box.querySelector('.primary').onclick = chooseLog;
    box.querySelector('.label').onclick = restoreChoose;
    return;
  }
  const list = which === 'Plays' ? all : which === 'Games' ? ids : stats;
  function appendBatch(from = 0) {
    for (const e of list.slice(from, from + 32)) {
      const b = document.createElement('button');
      b.className = 'event';
      if (which === 'Players') {
        b.innerHTML =
          '<span class="avatar">' +
          esc(e.name[0].toUpperCase()) +
          '</span><span><strong>' +
          esc(e.name) +
          '</strong><small>' +
          e.plays +
          ' played</small></span><b>' +
          e.wins +
          ' win' +
          (e.wins === 1 ? '' : 's') +
          '</b>';
        b.onclick = () => playerSheet(e, all);
      } else {
        const one = which === 'Plays',
          id = one ? e.id : e,
          g = byId(id),
          rows = one ? [e] : byGame.get(id),
          r = rows[0];
        let winner = r.people.filter((p) => p.win).map((p) => p.name);
        b.innerHTML =
          '<span class="mini">' +
          (g?.cover ? '<img alt="">' : icon('box')) +
          '</span><span><strong>' +
          esc(g?.name || id) +
          '</strong><small>' +
          dateLabel(r.date) +
          (one ? ' · ' + atTable(r.people.length) : '') +
          '</small></span><b>' +
          esc(
            one
              ? winner.length > 1
                ? winner.length === r.people.length
                  ? 'All won'
                  : winner.length + ' winners'
                : winner[0]
                  ? winner[0] + ' won'
                  : 'View'
              : rows.length + (rows.length === 1 ? ' play' : ' plays'),
          ) +
          '</b>';
        if (g?.cover) b.querySelector('img').src = g.cover;
        b.onclick = () => (one ? playSheet(r) : historyFor(g || { id, name: id }));
      }
      box.append(b);
    }
    if (list.length > from + 32) {
      const more = document.createElement('button');
      more.className = 'menuRow';
      more.textContent = 'Show more';
      more.onclick = () => {
        more.remove();
        appendBatch(from + 32);
      };
      box.append(more);
    }
  }
  appendBatch();
}
function playerSheet(e, logs) {
  const list = logs.filter((r) => r.people.some((p) => p.name.toLowerCase() === e.name.toLowerCase()));
  show(
    'Player history',
    '<h2>' +
      esc(e.name) +
      '</h2><p>' +
      e.plays +
      ' played · ' +
      e.wins +
      ' won</p>' +
      list
        .map(
          (r) =>
            '<p><strong>' + esc(byId(r.id)?.name || r.id) + '</strong><br>' + dateLabel(r.date) + '</p>',
        )
        .join(''),
  );
}
function chooseLog() {
  const available = games.filter((g) => g.counts?.length);
  show(
    'Log play',
    '<input class="entry" id="findPlay" aria-label="Choose game" placeholder="Find a game"><div id="logTitles"></div>',
  );
  const search = $('#findPlay');
  search.oninput = () => {
    const q = norm(search.value),
      el = $('#logTitles');
    el.replaceChildren();
    const order = [...new Set([...db.views.map(byId).filter(Boolean), ...available])];
    for (const g of order.filter((x) => searchIndex.get(x.id)?.includes(q))) {
      const b = document.createElement('button');
      b.className = 'menuRow';
      b.textContent = g.name;
      b.onclick = () => logPlay(g);
      el.append(b);
    }
    if (!el.childElementCount) el.textContent = 'No playable titles found.';
  };
  search.oninput();
  search.focus();
}
function playSheet(r) {
  const g = byId(r.id);
  show(
    dateLabel(r.date),
    '<h2>' +
      esc(g?.name || r.id) +
      '</h2>' +
      r.people
        .map(
          (p) =>
            '<p>' +
            esc(p.name) +
            (p.win ? ' · Winner' : '') +
            (p.score !== '' ? ' · ' + esc(p.score) : '') +
            '</p>',
        )
        .join('') +
      (g ? '<button class="primary" id="again">Log another play</button>' : ''),
  );
  if (g) $('#again').onclick = () => logPlay(g);
}
