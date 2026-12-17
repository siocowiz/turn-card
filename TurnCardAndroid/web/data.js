function exportLog(r) {
  return {
    id: r.uid,
    game: byId(r.id)?.guideId || r.id,
    date: r.date,
    saved: r.saved,
    players: r.people.map((p) => ({
      name: p.name,
      score: p.score === '' ? null : Number(p.score),
      winner: p.win,
    })),
  };
}
function localLog(r) {
  return {
    uid: r.id,
    id: guideIndex.get(r.game)?.id || r.game,
    saved: r.saved,
    date: r.date,
    people: r.players.map((p) => ({
      name: p.name,
      score: p.score == null ? '' : String(p.score),
      win: p.winner,
    })),
  };
}
function buffer() {
  // The original backup helpers only need the keys relevant to their operation.
  const values = new Map(),
    sources = new Map([
      [P.KEY, () => db.logs.map(exportLog)],
      [
        P.ROSTER,
        () => [...new Set([...db.roster, ...db.logs.flatMap((x) => x.people.map((p) => p.name))])],
      ],
      [M.KEY, () => db.custom],
      [M.COVERS, () => db.covers],
    ]);
  return {
    getItem(k) {
      if (!values.has(k) && sources.has(k)) values.set(k, JSON.stringify(sources.get(k)()));
      return values.get(k) ?? null;
    },
    setItem: (key, value) => values.set(key, value),
  };
}
function backup() {
  try {
    let mem = buffer(),
      file = JSON.parse(P.backup(mem));
    if (db.custom.length) file.games = db.custom;
    if (Object.keys(db.covers).length) file.covers = db.covers;
    file.night = { pins: [...saved], notes: db.notes };
    const json = JSON.stringify(file),
      blob = new Blob([json], { type: 'application/json' });
    if (blob.size > 8 * 1024 * 1024) throw Error('The backup exceeds the 8 MB limit.');
    native.saveBackup(json, 'turn-card-plays-' + P.day() + '.json');
    panel.close();
  } catch (e) {
    show('Backup unavailable', '<p>' + esc(e.message) + '</p>');
  }
}
function restoreChoose() {
  pickJson((f) => restoreData(f));
}
async function restoreData(f) {
  try {
    if (f.size > 8388608) throw Error('Choose a Turn Card backup under 8 MB.');
    const text = await f.text(),
      mem = buffer();
    const input = JSON.parse(text);
    if (input?.format === 'turn-card-shelf-v1') return restoreShelf(input);
    const res = P.restore(mem, text),
      own = M.restore(mem, input.games),
      photos = M.restoreCovers(mem, input.covers);
    const next = {
      custom: M.list(mem),
      roster: P.readRoster(mem),
      logs: P.read(mem).map(localLog),
      covers: M.covers(mem),
      notes: { ...db.notes },
      pins: [...saved],
    };
    const valid = new Set([...games, ...next.custom].map((g) => g.id));
    if (Array.isArray(input.night?.pins))
      for (const id of input.night.pins)
        if (valid.has(id) && !next.pins.includes(id)) next.pins.push(id);
    for (const [id, v] of Object.entries(input.night?.notes || {}))
      if (valid.has(id) && typeof v === 'string' && !next.notes[id]) next.notes[id] = v.slice(0, 3000);
    const summary = [
      res.added + ' plays added',
      res.kept + ' plays already here',
      own.added + ' custom games added',
      photos + ' cover photos added',
    ];
    let skipped =
      res.unreadable +
      own.unreadable +
      Math.max(0, (input.games?.length || 0) - own.added - own.kept - own.unreadable);
    if (skipped) summary.push(skipped + ' unreadable or over the limit');
    if (!res.added && !own.added && skipped)
      throw Error('No new records could be imported. Check the file and storage limits.');
    const draft = { ...db, ...next };
    if (protectedSnapshot) throw Error('Device storage is unreadable. Keep the original backup safe.');
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      throw Error('Browser storage is unavailable or full. No changes were made.');
    }
    Object.assign(db, next);
    next.pins.forEach((id) => saved.add(id));
    persistent = true;
    installCustom();
    apply(filters);
    if (category === 'History') renderHistory();
    show(
      'Backup restored',
      '<h2>Library updated</h2><p>' +
        summary.join('<br>') +
        '</p><p class="hint">Existing plays and names were kept.</p>',
    );
  } catch (error) {
    show(
      'Restore failed',
      '<h2>Couldn’t restore this file</h2><p>' +
        esc(error.message) +
        '</p><p class="hint">Your existing records are unchanged.</p><button class="primary" id="retry">Choose another file</button>',
    );
    $('#retry').onclick = restoreChoose;
  }
}
function placeholder(g) {
  return (
    '<span class="dummy"><span>' + icon('box') + '</span><strong>' + esc(g.name) + '</strong></span>'
  );
}
function installCustom() {
  for (let r of db.custom) {
    const x = M.toGame(r),
      rules = { ...x };
    const o = {
      ...x,
      rules,
      mine: true,
      guideId: x.id,
      aid: M.SECTIONS.some((k) => x[k].length),
      cover: x.art || '',
      color: '105 156 81',
      aspect: 0.74,
      minMinutes: r.minutes,
      maxMinutes: r.minutes,
    };
    const index = games.findIndex((y) => y.id === x.id);
    if (index >= 0) games[index] = o;
    else games.push(o);
    searchIndex.delete(o.id);
  }
  for (let g of games) if (!Object.hasOwn(g, 'originalCover')) g.originalCover = g.cover;
  for (let g of games) if (db.covers[g.guideId || g.id]) g.cover = db.covers[g.guideId || g.id];
  standalone = games.filter((g) => g.mine || (g.aid && !g.extra));
  indexGames();
}
function newGame(name = '', record = null) {
  const r = record || { name, min: 2, max: 4 };
  show(
    record ? 'Edit game' : 'Add a game',
    '<form id="gameForm"><label>Title<input id="newTitle" class="entry" required maxlength="60"></label><label>Edition<input id="printing" class="entry" maxlength="60" placeholder="Optional"></label><div id="duplicate"></div><div class="trio">' +
      ['Min players', 'Max players', 'Minutes']
        .map(
          (label, i) =>
            '<label>' +
            label +
            '<input type="number" class="entry" min="1" max="' +
            (i === 2 ? 1440 : 20) +
            '" name="' +
            ['min', 'max', 'minutes'][i] +
            '" ' +
            (i < 2 ? 'required' : 'placeholder="—"') +
            '></label>',
        )
        .join('') +
      '</div><details><summary>Add rule notes by chapter</summary>' +
      M.SECTIONS.map(
        (k, i) =>
          '<label>' +
          titles[i] +
          '<textarea name="' +
          k +
          '" maxlength="12000" rows="2" placeholder="One step per line"></textarea></label>',
      ).join('') +
      '</details><p class="warning" role="alert"></p><button class="primary" type="submit">Save game</button></form>',
  );
  const form = $('#gameForm'),
    title = $('#newTitle'),
    ed = $('#printing'),
    duplicate = $('#duplicate');
  draftTools(form, r);
  title.value = r.name;
  ed.value = r.edition || '';
  for (let k of ['min', 'max', 'minutes', ...M.SECTIONS]) form.elements[k].value = r[k] ?? '';
  function check() {
    let similar = games.filter((g) => r.id !== g.id && norm(g.name) === norm(title.value));
    let exact = similar.find(
      (g) =>
        !ed.value.trim() ||
        norm(g.edition || '') === norm(ed.value) ||
        (g.mine && g.edition === 'Added by you' && !ed.value.trim()),
    );
    duplicate.replaceChildren();
    if (exact) {
      duplicate.innerHTML =
        '<p class="hint">Already in your library. Open it or enter a different edition.</p><button type="button" class="menuRow">' +
        icon('book') +
        '<span>' +
        esc(exact.name) +
        ' · ' +
        esc(exact.edition) +
        '</span>' +
        icon('right') +
        '</button>';
      duplicate.querySelector('button').onclick = () => {
        panel.close();
        detail(exact);
      };
    }
    form.querySelector('[type=submit]').disabled = !!exact;
    return !exact;
  }
  title.oninput = ed.oninput = check;
  check();
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!check()) return;
    try {
      const mem = buffer(),
        o = M.save(
          mem,
          { ...r, ...Object.fromEntries(new FormData(form)), name: title.value, edition: ed.value },
          new Set(games.map((g) => g.id)),
        );
      const old = db.custom;
      db.custom = M.list(mem);
      db.changes++;
      if (!store()) {
        db.custom = old;
        db.changes--;
        throw Error('Could not save. Free some storage and try again.');
      }
      installCustom();
      panel.close();
      apply(emptyFilter());
      library('Mine');
      confirmSave(o.name + ' saved');
    } catch (e) {
      form.querySelector('.warning').textContent = e.message;
    }
  };
  if (!name) title.focus();
}
const lightQuery = matchMedia('(prefers-color-scheme:light)');
function theme() {
  const light = db.theme === 'light' || (db.theme === 'system' && lightQuery.matches);
  native.appearance(light ? 'classic' : 'equal');
  document.documentElement.classList.toggle('light', light);
}
lightQuery.onchange = theme;
function preferences() {
  show(
    'Settings',
    '<h3>Appearance</h3><div class="chips" id="mode"></div><h3>Reading</h3><label class="menuRow"><input type="checkbox" id="txtSize">Larger text</label><label class="menuRow"><input type="checkbox" id="stayAwake">Keep awake in guides</label><h3>Backup & restore</h3><p class="hint">Back up plays, names, custom games, notes and saved titles. Data stays on this device until you export it.</p><button class="menuRow" id="export">' +
      icon('backup') +
      'Back up data</button><button class="menuRow" id="restore">' +
      icon('restore') +
      'Restore from file</button><details><summary>Advanced</summary><p class="hint">Turn Card Night · 1.30<br>Offline guide library · ' +
      games.filter((g) => g.aid).length +
      ' aids<br>' +
      esc(persistent ? 'On-device storage enabled' : 'Session storage only') +
      '</p><button class="menuRow" id="syncPack">Update signed guides</button><button class="menuRow" id="resetRows">Reset shelf order</button></details>',
  );
  const styles = () => {
    $('#mode').replaceChildren();
    for (let t of ['dark', 'light', 'system']) {
      let b = document.createElement('button');
      b.textContent = t[0].toUpperCase() + t.slice(1);
      b.classList.toggle('sel', db.theme === t);
      b.setAttribute('aria-pressed', db.theme === t);
      b.onclick = () => {
        db.theme = t;
        theme();
        flushProgress();
        styles();
      };
      $('#mode').append(b);
    }
  };
  styles();
  $('#txtSize').checked = db.big;
  $('#txtSize').onchange = (e) => {
    db.big = e.target.checked;
    flushProgress();
  };
  $('#stayAwake').checked = db.awake;

  $('#stayAwake').onchange = (e) => {
    db.awake = e.target.checked;
    flushProgress();
  };
  if (native?.wizHub) {
    const cloud = document.createElement('button');
    cloud.className = 'menuRow';
    cloud.textContent = 'WizHub · Favorites and bookmarks';
    cloud.onclick = openShelfCopy;
    $('#export').before(cloud);
  }
  $('#export').onclick = backup;
  $('#restore').onclick = restoreChoose;
  $('#syncPack').onclick = () => native.sync();
  $('#resetRows').onclick = () => {
    db.hidden = [];
    db.order = [];
    flushProgress();
    rails();
    panel.close();
    toast('Default shelves restored');
  };
}
