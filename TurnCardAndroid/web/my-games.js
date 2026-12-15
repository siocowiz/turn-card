// Games the user adds on this device. They never go into a guide pack or a sharing link;
// they live in local storage and travel only in the user's own backup file.
(function (root) {
  'use strict';
  const KEY = 'turncard.my-games.v1',
    LIMIT = 30,
    PHOTO_LIMIT = 240 * 1024,
    TEXT_LIMIT = 12000;
  const SECTIONS = ['teach', 'setup', 'turn', 'finish', 'rulings'];
  const idPattern = /^my-[a-z0-9-]{1,68}$/;
  const photoPattern = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;
  const clean = (v, max) =>
    String(v ?? '')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
      .trim()
      .slice(0, max);
  const int = (v, lo, hi) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
  };
  function slug(name) {
    return (
      clean(name, 200)
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'game'
    );
  }
  function newId(name, taken = new Set()) {
    for (;;) {
      const id = 'my-' + slug(name) + '-' + Math.random().toString(36).slice(2, 6);
      if (!taken.has(id)) return id;
    }
  }
  // One step per line. "Short title: details" puts the title in bold; rulings split after the question mark.
  function lines(text, tab) {
    return String(text || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 40)
      .map((line) => {
        let m = tab === 'rulings' ? line.match(/^(.{2,160}?\?)\s+(.+)$/) : null;
        if (!m) m = line.match(/^(.{2,80}?)(?::\s+|\s+[–—-]\s+)(.+)$/);
        return m ? [m[1].trim(), m[2].trim(), null] : [line, '', null];
      });
  }
  // Returns a clean record or throws with a message the person can act on.
  function normalize(raw, now = Date.now()) {
    if (!raw || typeof raw !== 'object') throw Error('This game could not be read.');
    const name = clean(raw.name, 60);
    if (!name) throw Error('Enter the game’s name.');
    const min = int(raw.min, 1, 20),
      max = int(raw.max, 1, 20);
    if (min == null || max == null || min > max)
      throw Error('Choose the player count (from 1 to 20, lowest first).');
    const minutes = raw.minutes === '' || raw.minutes == null ? null : int(raw.minutes, 1, 1440);
    if (raw.minutes !== '' && raw.minutes != null && minutes == null)
      throw Error('Play time should be a number of minutes.');
    let source = clean(raw.source, 400);
    if (source) {
      try {
        const u = new URL(source);
        if (u.protocol !== 'https:') throw 0;
        source = u.href;
      } catch {
        throw Error('The rulebook link must start with https://');
      }
    }
    const art = typeof raw.art === 'string' && raw.art ? raw.art : '';
    if (art && (!photoPattern.test(art) || art.length > PHOTO_LIMIT * 1.4))
      throw Error('That photo could not be used. Try a smaller picture.');
    const id = idPattern.test(raw.id || '') ? raw.id : null;
    const record = {
      id,
      name,
      edition: clean(raw.edition, 60),
      min,
      max,
      minutes,
      source,
      art,
      added: Number.isFinite(raw.added) ? raw.added : now,
      updated: now,
      aiDraft: raw.aiDraft === true,
      aiNotes: clean(raw.aiNotes, 2000),
    };
    for (const s of SECTIONS) record[s] = clean(raw[s], TEXT_LIMIT);
    return record;
  }
  function readable(raw) {
    try {
      const r = normalize(raw, Number.isFinite(raw?.updated) ? raw.updated : Date.now());
      return r.id ? r : null;
    } catch {
      return null;
    }
  }
  function load(storage) {
    try {
      const v = JSON.parse(storage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  function list(storage) {
    return load(storage)
      .map(readable)
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  function write(storage, rows) {
    try {
      storage.setItem(KEY, JSON.stringify(rows));
    } catch {
      throw Error(
        'There’s no room left on this device for Turn Card. Try a smaller photo or remove a game you added.',
      );
    }
  }
  function save(storage, raw, taken = new Set()) {
    const rows = load(storage),
      record = normalize(raw);
    const at = record.id ? rows.findIndex((r) => r && r.id === record.id) : -1;
    if (at < 0) {
      if (rows.filter((r) => readable(r)).length >= LIMIT)
        throw Error('You can add up to ' + LIMIT + ' games. Remove one first.');
      record.id = newId(record.name, new Set([...taken, ...rows.map((r) => r && r.id)]));
      record.added = Date.now();
      rows.push(record);
    } else {
      record.added = rows[at].added || record.added;
      rows[at] = record;
    }
    write(storage, rows);
    return record;
  }
  function remove(storage, id) {
    const rows = load(storage),
      kept = rows.filter((r) => !r || r.id !== id);
    if (kept.length === rows.length) return false;
    write(storage, kept);
    return true;
  }
  // Backup files carry added games; restore adds the missing ones and never overwrites.
  function restore(storage, games) {
    if (!Array.isArray(games)) return { added: 0, kept: 0, unreadable: 0 };
    const rows = load(storage),
      known = new Set(rows.map((r) => r && r.id));
    let added = 0,
      kept = 0,
      unreadable = 0;
    for (const raw of games.slice(0, LIMIT * 2)) {
      const r = readable(raw);
      if (!r) {
        unreadable++;
        continue;
      }
      if (known.has(r.id)) {
        kept++;
        continue;
      }
      if (rows.filter((x) => readable(x)).length >= LIMIT) {
        unreadable++;
        continue;
      }
      rows.push(r);
      known.add(r.id);
      added++;
    }
    if (added) write(storage, rows);
    return { added, kept, unreadable };
  }
  // The shape the rest of the app expects from a guide-pack game.
  function toGame(r) {
    const counts = [];
    for (let n = r.min; n <= r.max; n++) counts.push(n);
    const g = {
      id: r.id,
      name: r.name,
      edition: r.edition || 'Added by you',
      type: '',
      counts,
      art: r.art || '',
      source: r.source || '',
      hue: 'mine',
      visuals: {},
      mine: true,
      minutes: r.minutes,
      aiDraft: r.aiDraft,
      aiNotes: r.aiNotes,
      credit:
        'You added this game on this device.' +
        (r.art ? ' Box photo: yours.' : '') +
        (r.aiDraft ? ' Player aid drafted with AI (Venice): check it against the rulebook.' : ''),
    };
    for (const s of SECTIONS) g[s] = lines(r[s], s);
    return g;
  }
  // Box photos the user picked for guide-pack games, by game id. Same rules as photos of added games.
  const COVERS = 'turncard.cover-overrides.v1',
    COVER_LIMIT = 40,
    coverId = /^[a-z0-9-]{1,72}$/;
  function covers(storage) {
    let v;
    try {
      v = JSON.parse(storage.getItem(COVERS) || '{}');
    } catch {
      v = {};
    }
    const out = {};
    if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
    for (const [id, url] of Object.entries(v))
      if (
        coverId.test(id) &&
        typeof url === 'string' &&
        photoPattern.test(url) &&
        url.length <= PHOTO_LIMIT * 1.4
      )
        out[id] = url;
    return out;
  }
  function setCover(storage, id, url) {
    if (!coverId.test(id || '')) throw Error('This game can’t have its own photo.');
    const all = covers(storage);
    if (url == null) delete all[id];
    else {
      if (typeof url !== 'string' || !photoPattern.test(url) || url.length > PHOTO_LIMIT * 1.4)
        throw Error('That photo could not be used. Try a smaller picture.');
      if (!all[id] && Object.keys(all).length >= COVER_LIMIT)
        throw Error(
          'You can change up to ' + COVER_LIMIT + ' box photos. Put one back to the original first.',
        );
      all[id] = url;
    }
    try {
      storage.setItem(COVERS, JSON.stringify(all));
    } catch {
      throw Error('There’s no room left on this device for Turn Card. Try a smaller photo.');
    }
    return all;
  }
  function restoreCovers(storage, given) {
    if (!given || typeof given !== 'object' || Array.isArray(given)) return 0;
    const all = covers(storage);
    let added = 0;
    for (const [id, url] of Object.entries(given)) {
      if (all[id] || Object.keys(all).length >= COVER_LIMIT) continue;
      if (
        coverId.test(id) &&
        typeof url === 'string' &&
        photoPattern.test(url) &&
        url.length <= PHOTO_LIMIT * 1.4
      ) {
        all[id] = url;
        added++;
      }
    }
    if (added)
      try {
        storage.setItem(COVERS, JSON.stringify(all));
      } catch {
        return 0;
      }
    return added;
  }
  const api = {
    KEY,
    LIMIT,
    SECTIONS,
    COVERS,
    lines,
    normalize,
    list,
    save,
    remove,
    restore,
    toGame,
    slug,
    covers,
    setCover,
    restoreCovers,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TurnCardMyGames = api;
})(typeof window !== 'undefined' ? window : globalThis);
