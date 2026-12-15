const nameOrder = new Intl.Collator('en', { sensitivity: 'base' });
function rebuildIndex(list) {
  gameIndex.clear();
  guideIndex.clear();
  for (const g of list) {
    gameIndex.set(g.id, g);
    if (g.guideId && !guideIndex.has(g.guideId)) guideIndex.set(g.guideId, g);
  }
}
async function fetchGames() {
  const response = await fetch('/guides.json', { cache: 'no-store' });
  if (!response.ok) throw Error('Signed guides unavailable');
  const data = await response.json();
  if (!data.split) await applyGuideText(data.games);
  const byGuide = new Map(data.games.map((g) => [g.id, g]));
  const library = data.collection.slice();
  for (const g of data.games)
    if (!library.some((x) => x.guide === g.id || x.id === g.id))
      library.push({ id: g.id, guide: g.id, name: g.name });
  const out = library.map((row) => {
    const guide = byGuide.get(row.guide);
    const id = row.id,
      b = data.bggStats?.[id] || data.bggStats?.[row.guide] || {},
      meta = decor[id] || {};
    let result = {
      ...b,
      ...row,
      id,
      edition: row.edition || guide?.edition || '',
      aid: !!guide,
      type: guide?.type,
      credit: guide?.credit,
      searchAliases: guide?.searchAliases,
      counts: guide?.counts,
      extra: !!(guide?.expansion || b.tags?.includes('Expansion')),
      guideId: guide?.id,
      color: meta.color || '119 155 89',
      aspect: meta.aspect || 0.8,
      cover: meta.cover || guide?.art || row.art || '',
    };
    if (guide && !data.split) result.rules = guide;
    return result;
  });
  rebuildIndex(out);
  return out;
}

// Retain only the most recently opened built-in guides. Reuse pending reads.
const recentRules = new Map();
async function rulesFor(game) {
  if (game.rules) return game.rules;
  const id = game.guideId;
  let work = recentRules.get(id);
  if (!work) {
    work = fetch('/rules/' + id + '.json').then(async (response) => {
      if (!response.ok) throw Error('Unavailable player aid');
      const { game: guide, text } = await response.json();
      if (guide.id !== id || !chapters.every((ch) => Array.isArray(guide[ch])))
        throw Error('Incorrect guide');
      if (text && text.fp === guideFingerprint(guide)) rewordGame(guide, text);
      return guide;
    });
  }
  recentRules.delete(id);
  recentRules.set(id, work);
  if (recentRules.size > 8) recentRules.delete(recentRules.keys().next().value);
  try {
    return await work;
  } catch (error) {
    recentRules.delete(id);
    throw error;
  }
}
