function options(g) {
  if (!g.aid && !g.mine) {
    detail(g);
    return;
  }
  show('Game options', slot(g) + '<div class="meta">' + stats(g) + '</div><div id="choices"></div>');
  const list = $('#choices');
  function entry(name, glyph, run) {
    const btn = document.createElement('button');
    btn.className = 'menuRow';
    btn.innerHTML = icon(glyph) + '<span>' + esc(name) + '</span>' + icon('right');
    btn.onclick = run;
    list.append(btn);
  }
  if (g.mine && !reading)
    entry('Edit game', 'log', () =>
      newGame(
        g.name,
        db.custom.find((r) => r.id === g.id),
      ),
    );
  if (reading) entry('Share player aid', 'send', shareAid);
  if (!reading && g.aid)
    entry(db.bookmarks[g.id] ? 'Resume guide' : 'Open guide', 'book', () => {
      panel.close();
      detail(g);
    });
  entry(saveLabel(g), 'bookmark', () => {
    panel.close();
    toggle(g);
  });
  entry('Log play', 'log', () => logPlay(g));
  entry('History', 'history', () => historyFor(g));
  entry('Change box photo', 'box', () => editPhoto(g));
  if (db.covers[g.guideId || g.id]) entry('Restore original photo', 'box', () => editPhoto(g, true));
  entry('My notes', 'cards', () => editNote(g));
  if (reading) {
    entry('Keep screen awake · ' + (db.awake ? 'On' : 'Off'), 'clock', () => {
      db.awake = !db.awake;
      flushProgress();
      panel.close();
      wake();
      toast(db.awake ? 'Screen kept awake in guides' : 'Screen timeout restored');
    });
  }
  if (!persistent)
    list.insertAdjacentHTML(
      'afterend',
      '<p class="hint">Storage is blocked. Changes last for this session only.</p>',
    );
}
function editNote(g) {
  show(
    'Private notes',
    slot(g) +
      '<label for="note">House rules and reminders</label><textarea id="note" rows="6" maxlength="3000" placeholder="Write a note for your table…"></textarea><p class="hint">Only shown in this game’s guide. Separate from the published rules.</p><button id="storeNote" class="primary">Save note</button>',
  );
  $('#note').value = db.notes[g.id] || '';
  $('#storeNote').onclick = () => {
    let t = $('#note').value.trim();
    if (t !== (db.notes[g.id] || '')) db.changes++;
    if (t) db.notes[g.id] = t;
    else delete db.notes[g.id];
    store();
    panel.close();
    if (reading) {
      remember();
      renderGuide();
    }
    confirmSave(t ? 'Note saved' : 'Note cleared');
  };
}
function dateNow() {
  let d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function historyFor(g) {
  const records = playIndex().byGame.get(g.id) || [];
  show(
    'Play history',
    slot(g) +
      (records.length
        ? records
            .map(
              (x) =>
                '<h3>' +
                esc(x.date) +
                '</h3><p>' +
                x.people
                  .map(
                    (p) =>
                      esc(p.name) +
                      (p.score !== '' ? ' · ' + esc(p.score) : '') +
                      (p.win ? ' · Winner' : ''),
                  )
                  .join('<br>') +
                '</p>',
            )
            .join('')
        : '<p>No plays recorded for this game yet.</p>') +
      '<button class="primary" id="again">Log play</button>',
  );
  $('#again').onclick = () => logPlay(g);
}
function logPlay(g) {
  const last = playIndex().byGame.get(g.id)?.[0];
  const n =
    [reading?.n, filters.players, last?.people.length, db.bookmarks[g.id]?.n].find((c) =>
      g.counts.includes(c),
    ) || g.counts[0];
  show(
    'Log play',
    slot(g) +
      '<form id="logForm"><div class="between"><label for="playedOn">Played on</label><input id="playedOn" type="date" value="' +
      dateNow() +
      '" max="' +
      dateNow() +
      '" required></div><div class="between" style="margin:16px 0"><label for="howMany">Players</label><select id="howMany">' +
      g.counts.map((v) => '<option ' + (v === n ? 'selected' : '') + '>' + v + '</option>').join('') +
      '</select></div><div class="logline label"><span>Name</span><span>Score</span><span>Won</span></div><div id="roster"></div><datalist id="names"></datalist><div id="reuse"></div><p class="hint">Scores are optional. Mark each winner, including ties.</p><div id="problem" role="alert"></div><button class="primary" type="submit">Save play</button></form>',
  );
  const roster = $('#roster');
  const namesList = [
    ...new Set([
      ...(session.names || []),
      ...db.logs.flatMap((r) => r.people.map((p) => p.name)),
      ...db.roster,
    ]),
  ];
  for (const name of namesList) $('#names').append(new Option(name, name));

  function names() {
    let size = Number($('#howMany').value);
    while (roster.children.length > size) roster.lastElementChild.remove();
    while (roster.children.length < size) {
      const i = roster.children.length,
        row = document.createElement('div');
      row.className = 'logline';
      row.innerHTML =
        '<input class="entry" maxlength="45" list="names" required aria-label="Player ' +
        (i + 1) +
        '" placeholder="Player ' +
        (i + 1) +
        '"><input class="entry" type="number" step="any" aria-label="Score ' +
        (i + 1) +
        '" placeholder="—"><input type="checkbox" aria-label="Winner ' +
        (i + 1) +
        '">';
      row.firstChild.value = last?.people[i]?.name || '';
      roster.append(row);
    }
  }
  const reuse = $('#reuse');
  if (
    session.names?.length &&
    g.counts.includes(session.names.length) &&
    session.names.join('|') !== last?.people.map((p) => p.name).join('|')
  ) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'label';
    b.textContent = 'Use tonight’s group';
    b.onclick = () => {
      $('#howMany').value = session.names.length;
      names();
      session.names.forEach((name, i) => (roster.children[i].firstChild.value = name));
    };
    reuse.append(b);
  }
  let focusedName = null;
  const savedPlayers = document.createElement('div');
  savedPlayers.id = 'savedPlayers';
  savedPlayers.ariaLabel = 'Previously used names';
  roster.previousElementSibling.before(savedPlayers);
  function suggestions() {
    const fields = [...roster.children].map((row) => row.firstChild);
    const empty = fields.find((input) => !input.value.trim());
    const active = fields.includes(focusedName) ? focusedName : empty;
    const used = new Set(fields.map((input) => input.value.trim().toLowerCase()));
    savedPlayers.replaceChildren();
    if (!active) return;
    for (let name of namesList.filter((x) => !used.has(x.toLowerCase())).slice(0, 12)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.onclick = () => {
        active.value = name;
        focusedName = null;
        suggestions();
      };
      savedPlayers.append(b);
    }
  }
  roster.addEventListener('focusin', (e) => {
    focusedName = e.target.hasAttribute('list') ? e.target : null;
    suggestions();
  });
  roster.addEventListener('input', suggestions);
  reuse.addEventListener('click', () => {
    focusedName = null;
    suggestions();
  });
  names();
  suggestions();
  $('#howMany').onchange = () => {
    names();
    suggestions();
  };
  $('#logForm').onsubmit = (e) => {
    e.preventDefault();
    const people = [...roster.children].map((el) => ({
      name: el.children[0].value.trim(),
      score: el.children[1].value,
      win: el.children[2].checked,
    }));
    if (
      people.some((p) => !p.name) ||
      new Set(people.map((p) => p.name.toLocaleLowerCase())).size !== people.length
    ) {
      $('#problem').textContent = 'Give each player a different name.';
      return;
    }
    try {
      const uid = Date.now() + '-' + Math.random().toString(36).slice(2, 12);
      const draft = { uid, id: g.id, saved: Date.now(), date: $('#playedOn').value, people };
      if (db.logs.length >= P.LIMIT) throw Error('Your play history is full. Back up your data.');
      const record = localLog(P.normalize(exportLog(draft)));
      const oldNames = session.names;
      const before = db.logs;
      db.logs = [record, ...before];
      session.names = record.people.map((p) => p.name);
      keepTable();
      db.changes++;
      if (!store()) {
        db.logs = before;
        db.changes--;
        session.names = oldNames;
        keepTable();
        throw Error('Play not saved. Free up storage and try again.');
      }
      panel.close();
      updateUI();
      confirmSave('Play saved', () => {
        const current = db.logs,
          group = session.names;
        db.logs = db.logs.filter((x) => x.uid !== uid);
        session.names = oldNames;
        keepTable();
        db.changes = Math.max(0, db.changes - 1);
        if (!store()) {
          db.logs = current;
          db.changes++;
          session.names = group;
          keepTable();
          toast('Undo failed. Your play is still saved.');
          return;
        }
        updateUI();
        confirmSave('Play undone');
      });
    } catch (error) {
      $('#problem').textContent = error.message;
    }
  };
}
