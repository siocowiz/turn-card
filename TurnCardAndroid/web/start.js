for (const [title, glyph, id] of [
  ['Home', 'home', 'Shelf'],
  ['Library', 'shelf', 'Collection'],
  ['History', 'history', 'History'],
]) {
  const b = document.createElement('button');
  b.innerHTML =
    (id === 'Shelf'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 10 12 3 21 10V21H15V14H9V21H3Z"/></svg>'
      : icon(glyph)) + title;
  b.onclick = () => {
    if (category === id || (id === 'Collection' && isLib(category))) {
      window.scrollTo({ top: 0, behavior: pref.matches ? 'instant' : 'smooth' });
      return;
    }
    go(id === 'Collection' ? lib : id);
  };
  $('nav').append(b);
}
for (let [s, k] of [
  ['find', 'search'],
  ['prefs', 'more'],
  ['add', 'plus'],
  ['clear', 'close'],
  ['searchIcon', 'search'],
  ['closePanel', 'close'],
  ['unfilter', 'close'],
])
  $('#' + s).innerHTML = icon(k);
$('#brand').onclick = () => {
  go('Shelf');
  window.scrollTo(0, 0);
};
$('#find').onclick = globalSearch;
$('#prefs').onclick = preferences;
try {
  history.replaceState({ view: 'Shelf' }, '');
} catch {}
window.addEventListener('popstate', (e) => {
  cancelGuide();
  if (reading) {
    closeReader(false);
    return;
  }
  if (panel.open) panel.close();
  if (e.state?.view) go(e.state.view, false, true);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || panel.open) return;
  if (reading) closeReader();
  else if (isLib(category) && queryOpen) library(lib);
  else if (category !== 'Shelf') go('Shelf');
});
theme();
installCustom();
bar();
apply(session.filters || emptyFilter());
