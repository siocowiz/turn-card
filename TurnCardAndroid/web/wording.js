// Rewritten guide wording shipped in the APK (assets/guide-text.json). It changes titles and details only.
// Each entry is tied to a fingerprint of the pack text it was written from, so a newer signed pack is never shadowed.
const guideTextFields = [
  'teach',
  'setup',
  'turn',
  'finish',
  'rulings',
  'byCount',
  'workedExample',
  'setupQuick',
  'endQuick',
  'scoreAtGlance',
];
function guideFingerprint(g) {
  const text = JSON.stringify(guideTextFields.map((k) => g[k] ?? null));
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0') + ':' + text.length;
}
function rewordRows(rows, next) {
  if (!Array.isArray(rows) || !Array.isArray(next) || rows.length !== next.length) return null;
  const out = rows.map((row, i) => {
    const n = next[i];
    return Array.isArray(n) && typeof n[0] === 'string' && typeof n[1] === 'string'
      ? [n[0], n[1], ...row.slice(2)]
      : null;
  });
  return out.every(Boolean) ? out : null;
}
function rewordGame(g, t) {
  const done = {};
  for (const tab of chapters) {
    const r = rewordRows(g[tab], t[tab]);
    if (!r) return false;
    done[tab] = r;
  }
  let byCount = g.byCount;
  if (g.byCount) {
    byCount = {};
    for (const [n, opts] of Object.entries(g.byCount)) {
      byCount[n] = {};
      for (const [k, v] of Object.entries(opts)) {
        const nv = t.byCount?.[n]?.[k];
        if (Array.isArray(v)) {
          const r = rewordRows(v, nv);
          if (!r) return false;
          byCount[n][k] = r;
          continue;
        }
        byCount[n][k] = {};
        for (const [i, row] of Object.entries(v)) {
          const r = rewordRows([row], [nv?.[i]]);
          if (!r) return false;
          byCount[n][k][i] = r[0];
        }
      }
    }
  }
  let ex = g.workedExample;
  if (ex && t.workedExample) {
    const s = t.workedExample.steps;
    if (!Array.isArray(s) || s.length !== ex.steps.length || !s.every((x) => typeof x === 'string'))
      return false;
    ex = { ...ex, title: String(t.workedExample.title || ex.title), steps: s };
  }
  const quick = {};
  for (const k of ['setupQuick', 'endQuick']) {
    if (!g[k] || !t[k]) continue;
    quick[k] = {};
    for (const [n, rows] of Object.entries(g[k])) {
      const r = rewordRows(rows, t[k][n]);
      if (!r) return false;
      quick[k][n] = r;
    }
  }
  const glance =
    g.scoreAtGlance && t.scoreAtGlance ? rewordRows(g.scoreAtGlance, t.scoreAtGlance) : g.scoreAtGlance;
  if (!glance && g.scoreAtGlance) return false;
  // Ruling search aliases are keyed by the question, so they follow it to its new wording.
  // The original wording joins them, so any word that used to find a ruling still finds it.
  const old = g.rulingAliases || {},
    moved = {};
  const keep = (row, now) => {
    moved[now[0]] = [moved[now[0]], old[row[0]], row[0], row[1]].filter(Boolean).join(' ');
  };
  g.rulings.forEach((row, i) => keep(row, done.rulings[i]));
  for (const [n, opts] of Object.entries(g.byCount || {}))
    (opts.extra || []).forEach((row, i) => keep(row, byCount[n].extra[i]));
  g.rulingAliases = moved;
  Object.assign(g, done, quick);
  if (g.byCount) g.byCount = byCount;
  if (ex) g.workedExample = ex;
  if (glance) g.scoreAtGlance = glance;
  return true;
}
async function applyGuideText(games) {
  let pack;
  try {
    const r = await fetch('guide-text.json', { cache: 'no-store' });
    if (!r.ok) return;
    pack = await r.json();
  } catch {
    return;
  }
  const entries = pack && typeof pack.games === 'object' ? pack.games : {};
  for (const g of games) {
    const t = entries[g?.id];
    if (!t || t.fp !== guideFingerprint(g)) continue;
    try {
      rewordGame(g, t);
    } catch {}
  }
}
