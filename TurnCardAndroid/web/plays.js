((root, make) => {
  const api = make();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TurnCardPlays = api;
})(typeof globalThis === 'object' ? globalThis : this, () => {
  const KEY = 'turncard.plays.v1',
    ROSTER = 'turncard.players.v1',
    LIMIT = 5000,
    ROSTER_LIMIT = 1000;
  const idPattern = /^[a-z0-9-]{1,72}$/i;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const trim = (name) =>
    String(name || '')
      .trim()
      .replace(/\s+/gu, ' ');
  const day = (d = new Date()) =>
    String(d.getFullYear()).padStart(4, '0') +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0');
  // stored=true is for records already on the device or in a backup: a play logged "today" must
  // stay readable after a time-zone change makes that date look like tomorrow.
  function normalize(record, today = day(), stored = false) {
    if (!record || typeof record !== 'object') throw Error('This play could not be read.');
    if (!idPattern.test(record.id || '') || !idPattern.test(record.game || ''))
      throw Error('This game cannot be logged.');
    const date = String(record.date || '');
    if (!datePattern.test(date) || (!stored && date > today))
      throw Error('Enter a play date no later than today.');
    const parsed = new Date(date + 'T00:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date)
      throw Error('Enter a valid date.');
    if (!Array.isArray(record.players) || record.players.length < 1 || record.players.length > 24)
      throw Error('Choose who played.');
    const players = record.players.map(({ name, score, winner }) => {
      name = trim(name);
      if (!name || name.length > 45) throw Error('Enter a name for each player.');
      if (score === '' || score == null) score = null;
      else {
        const raw = String(score).trim();
        if (
          !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw) ||
          !Number.isFinite(Number(raw)) ||
          Math.abs(Number(raw)) > 999999
        )
          throw Error('Use a number for each final score, or leave it blank.');
        score = Number(raw);
      }
      return { name, score, winner: winner === true };
    });
    if (new Set(players.map((p) => p.name.toLowerCase())).size !== players.length)
      throw Error('Use a different name for each player.');
    return {
      id: record.id,
      game: record.game,
      date,
      players,
      saved: Number.isFinite(record.saved) ? record.saved : Date.now(),
    };
  }
  // Raw stored rows. Writes keep rows this version cannot read, so one odd record never
  // causes the rest of the log to be rewritten without it.
  function load(storage) {
    let text;
    try {
      text = storage.getItem(KEY);
    } catch {
      throw Error('This device is not allowing play history.');
    }
    if (!text) return [];
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      throw Error('This device could not read your play history.');
    }
    if (!Array.isArray(value) || value.length > LIMIT)
      throw Error('This device could not read your play history.');
    return value;
  }
  const readable = (record) => {
    try {
      return normalize(record, day(), true);
    } catch {
      return null;
    }
  };
  function read(storage) {
    return load(storage).map(readable).filter(Boolean);
  }
  function put(storage, record) {
    const records = load(storage),
      next = normalize(record);
    const found = records.findIndex((old) => old && old.id === next.id);
    if (found >= 0) {
      if (records[found].game !== next.game) throw Error('That play belongs to a different game.');
      records[found] = next;
    } else if (records.length >= LIMIT) {
      throw Error('Your play history is full. Delete an old record before saving another.');
    } else records.push(next);
    try {
      storage.setItem(KEY, JSON.stringify(records));
    } catch {
      throw Error('Your phone could not save this play.');
    }
    return next;
  }
  function remove(storage, game, id) {
    const entries = load(storage);
    try {
      storage.setItem(
        KEY,
        JSON.stringify(entries.filter((x) => !(x && x.id === id && x.game === game))),
      );
    } catch {
      throw Error('Your phone could not delete this play.');
    }
  }
  const recent = (records, limit = 12) => {
    const names = new Map();
    for (const record of [...records].sort((a, b) => b.saved - a.saved))
      for (const p of record.players) {
        const key = p.name.toLowerCase();
        if (!names.has(key)) names.set(key, p.name);
      }
    return [...names.values()].slice(0, limit);
  };
  const history = (records, g) =>
    records
      .filter((x) => x.game === g)
      .sort((a, b) => b.date.localeCompare(a.date) || b.saved - a.saved);
  const nameKey = (name) => trim(name).toLowerCase();
  const alphabet = new Intl.Collator('en', { sensitivity: 'base' });
  function uniqueNames(values) {
    const names = new Map();
    for (const value of values) {
      if (typeof value !== 'string') continue;
      const n = trim(value),
        k = nameKey(n);
      if (n && n.length <= 45 && !names.has(k)) names.set(k, n);
    }
    return [...names.values()].sort(alphabet.compare);
  }
  function writeRoster(storage, saved) {
    const names = uniqueNames(saved);
    if (names.length > ROSTER_LIMIT) throw Error('Your saved players list is full.');
    try {
      storage.setItem(ROSTER, JSON.stringify(names));
    } catch {
      throw Error('This device could not save your players.');
    }
    return names;
  }
  function readRoster(storage, records = []) {
    let raw;
    try {
      raw = storage.getItem(ROSTER);
    } catch {
      throw Error('This device cannot open saved players.');
    }
    if (raw != null) {
      let o;
      try {
        o = JSON.parse(raw);
      } catch {
        throw Error('This device could not read saved players.');
      }
      if (!Array.isArray(o) || o.length > ROSTER_LIMIT)
        throw Error('This device could not read saved players.');
      return uniqueNames(o);
    }
    // Import names from older logs once. Later deleting a log does not delete a saved player.
    const names = uniqueNames(records.flatMap((r) => r.players.map((p) => p.name))).slice(
      0,
      ROSTER_LIMIT,
    );
    try {
      writeRoster(storage, names);
    } catch {}
    return names;
  }
  function saveNames(storage, names, records = []) {
    const clean = names.map(trim);
    if (clean.some((n) => !n || n.length > 45)) throw Error('Enter a player name, up to 45 characters.');
    return writeRoster(storage, [...readRoster(storage, records), ...clean]);
  }
  function forgetName(storage, name, records = []) {
    return writeRoster(
      storage,
      readRoster(storage, records).filter((p) => nameKey(p) !== nameKey(name)),
    );
  }
  function lastGroup(records, game, saved) {
    const last = history(records, game)[0];
    if (!last) return [];
    const active = new Map(saved.map((n) => [nameKey(n), n]));
    return last.players.map((p) => ({
      name: active.get(nameKey(p.name)) || '',
      score: null,
      winner: false,
    }));
  }
  function defaultCount(counts, last) {
    if (counts.includes(last)) return last;
    return counts.includes(2) ? 2 : counts[0];
  }
  // Per-game wins and best score. Every tied winner gets a win.
  function summary(records) {
    const people = new Map();
    let best = null;
    for (const record of records) {
      for (const p of record.players) {
        const key = nameKey(p.name),
          row = people.get(key) || { name: p.name, plays: 0, wins: 0 };
        row.plays++;
        if (p.winner) row.wins++;
        people.set(key, row);
        if (
          p.score != null &&
          (!best || p.score > best.score || (p.score === best.score && record.date < best.date))
        )
          best = { name: p.name, score: p.score, date: record.date };
      }
    }
    const players = [...people.values()].sort(
      (a, b) => b.wins - a.wins || b.plays - a.plays || alphabet.compare(a.name, b.name),
    );
    return { players, best };
  }
  // Backup file: every play and saved player on this device, as plain JSON the user keeps.
  const BACKUP = 'turncard-plays-v1',
    BACKUP_LIMIT = 8 * 1024 * 1024;
  function backup(storage, now = new Date()) {
    const records = read(storage);
    return JSON.stringify(
      {
        format: BACKUP,
        exported: now.toISOString(),
        plays: records,
        players: readRoster(storage, records),
      },
      null,
      1,
    );
  }
  // Restore adds what is missing and never changes or deletes plays already on this device.
  function restore(storage, text) {
    if (typeof text !== 'string' || !text.trim() || text.length > BACKUP_LIMIT)
      throw Error('That is not a Turn Card play backup.');
    let file;
    try {
      file = JSON.parse(text);
    } catch {
      throw Error('That is not a Turn Card play backup.');
    }
    if (!file || file.format !== BACKUP || !Array.isArray(file.plays))
      throw Error('That is not a Turn Card play backup.');
    if (file.plays.length > LIMIT) throw Error('That backup has more plays than this app can hold.');
    const records = load(storage),
      known = new Set(records.filter(Boolean).map((r) => r.id));
    let added = 0,
      kept = 0,
      unreadable = 0;
    for (const raw of file.plays) {
      const record = readable(raw);
      if (!record) {
        unreadable++;
        continue;
      }
      if (known.has(record.id)) {
        kept++;
        continue;
      }
      if (records.length >= LIMIT) throw Error('Your play history would be full. Nothing was restored.');
      records.push(record);
      known.add(record.id);
      added++;
    }
    const names = [
      ...readRoster(storage, read(storage)),
      ...(Array.isArray(file.players) ? file.players : []),
      ...records
        .map(readable)
        .filter(Boolean)
        .flatMap((r) => r.players.map((p) => p.name)),
    ];
    if (uniqueNames(names).length > ROSTER_LIMIT)
      throw Error('Your saved players list would be full. Nothing was restored.');
    try {
      storage.setItem(KEY, JSON.stringify(records));
    } catch {
      throw Error('Your phone could not save the restored plays.');
    }
    try {
      writeRoster(storage, names);
    } catch {}
    return { added, kept, unreadable };
  }
  return {
    KEY,
    LIMIT,
    ROSTER,
    BACKUP,
    day,
    normalize,
    read,
    put,
    remove,
    recent,
    history,
    defaultCount,
    readRoster,
    saveNames,
    forgetName,
    lastGroup,
    summary,
    backup,
    restore,
  };
});
