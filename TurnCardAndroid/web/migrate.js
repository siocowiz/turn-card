// First launch over v1.28. Preserve the previous records for recovery.
function migratePrevious() {
  try {
    if (localStorage.getItem(key)) return;
    const records = P.read(localStorage);
    const roster = P.readRoster(localStorage, records);
    const custom = M.list(localStorage);
    const covers = M.covers(localStorage);
    const prior = localStorage.getItem('turncard.last-guide.v1');
    const theme = localStorage.getItem('turncard.palette.v2');
    if (
      !prior &&
      !theme &&
      !records.length &&
      !roster.length &&
      !custom.length &&
      !Object.keys(covers).length
    )
      return;
    db.logs = records.map(localLog);
    db.roster = roster;
    db.custom = custom;
    db.covers = covers;
    if (['sea-glass', 'terracotta', 'classic'].includes(theme)) db.theme = 'light';
    for (const game of [...games, ...custom.map(M.toGame)]) {
      const id = game.guideId || game.id;
      if (id === prior) db.last = game.id;
      const n = +localStorage.getItem('turncard.table-size.v1.' + id);
      if (game.counts?.includes(n)) db.bookmarks[game.id] = { n, k: 0, points: {}, open: {} };
    }
    if (!store()) throw Error();
  } catch {
    show(
      'Storage warning',
      '<p>Couldn’t copy all previous data. Keep your original backup and free storage before adding plays.</p>',
    );
  }
}
migratePrevious();
