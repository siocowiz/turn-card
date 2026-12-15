function importAid() {
  show(
    'Save a player aid',
    '<h2>Import a guide</h2><p>Paste a Turn Card link or choose a player aid file.</p><input class="entry" id="shareUrl" type="text" placeholder="Paste link" aria-label="Player aid link"><button class="primary" id="inspect">Review guide</button><button id="loadFile" class="menuRow">' +
      icon('file') +
      'Choose player aid file</button><p id="importError" role="alert"></p>',
  );
  const err = $('#importError');
  async function review(src) {
    try {
      let result;
      if (typeof src === 'string') result = await decodeLink(src.trim());
      else {
        if (!src || src.size > 420000) throw Error();
        result = parseAid(JSON.parse(await src.text()));
      }
      if (!err.isConnected) return;
      let { g, n, k } = result;
      const same =
        g.mine &&
        db.custom.find(
          (x) =>
            chapters.some((ch) => x[ch]) && JSON.stringify(cleanAid(x)) === JSON.stringify(g.shared),
        );
      show(
        'Save a player aid',
        slot(g) +
          '<p>' +
          atTable(n) +
          ' · ' +
          titles[k] +
          '</p><p>' +
          (g.mine
            ? 'This shared guide was written by a player. Check it against the rulebook.'
            : 'This edition is in your collection.') +
          '</p><button id="addAid" class="primary">Save and open</button><p role="alert" id="saveWarning"></p>',
      );
      $('#addAid').onclick = async () => {
        const original = db.custom;
        try {
          let id = g.id;
          if (g.mine) {
            if (same) id = same.id;
            else {
              const mem = buffer(),
                rec = M.save(mem, g.shared, new Set(games.map((v) => v.id)));
              db.custom = M.list(mem);
              id = rec.id;
            }
          }
          if (!saved.has(id) || original !== db.custom) {
            const wasSaved = saved.has(id);
            saved.add(id);
            db.changes++;
            if (!store()) {
              if (!wasSaved) saved.delete(id);
              db.pins = [...saved];
              db.changes--;
              db.custom = original;
              throw Error('Could not import the guide. Check available storage.');
            }
            if (original !== db.custom) installCustom();
            updateUI();
            updateSave();
          }
          g = byId(id);
          panel.close();
          if (await openReader(g, n, k)) confirmSave('Saved to Library');
        } catch (e) {
          if (panel.open) $('#saveWarning').textContent = e.message;
          else toast('Could not open the guide.');
        }
      };
    } catch {
      err.textContent = 'Choose a valid Turn Card player aid file or paste the full link.';
    }
  }
  $('#inspect').onclick = () => review($('#shareUrl').value);
  $('#loadFile').onclick = () => pickJson(review);
}
function addMenu() {
  show(
    'Add to Library',
    '<button class="menuRow" id="createNew">' +
      icon('plus') +
      'Add a game</button><button class="menuRow" id="importAid">' +
      icon('file') +
      'Import a shared guide</button>',
  );
  $('#createNew').onclick = () => newGame();
  $('#importAid').onclick = importAid;
}
$('#add').onclick = addMenu;
