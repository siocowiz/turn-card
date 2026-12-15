let featured = [],
  posters = [],
  pos = 0,
  target = 0,
  active = -1,
  anim,
  drag,
  repeat = 0;
let shuffled = [],
  picking = false,
  picked = null,
  shortlist = false;
function pickLabel() {
  let fromSaved = category === 'Saved' || (category === 'Shelf' && shortlist);
  let available = matches().filter((g) => !fromSaved || saved.has(g.id));
  $('#pick').disabled = !available.length;
  const label = [shortlist && 'Saved', labelFor(filters)].filter(Boolean).join(' · ');
  $('#filter').innerHTML = icon('settings') + '<span>' + (label || 'Set your table') + '</span>';
  $('#filter').classList.toggle('active', !!label);
  $('#unfilter').hidden = !label;
  $('#pick').innerHTML =
    icon('die') +
    (picked && shortlist === fromSaved && available.length > 1 ? 'Pick again' : 'Pick for us');
}
function pick(fresh = false) {
  let fromSaved = category === 'Saved' || (category === 'Shelf' && shortlist),
    pool = matches().filter((g) => !fromSaved || saved.has(g.id));
  if (!pool.length || picking) return;
  if (shortlist !== fromSaved) shuffled = [];
  shortlist = fromSaved;
  const current = featured[active];
  if (!shuffled.length) shuffled = [...pool];
  let choices = shuffled.filter((g) => pool.includes(g) && (fresh || g !== current));
  if (!choices.length) choices = shuffled.filter((g) => pool.includes(g));
  if (!choices.length) choices = pool;
  let game = choices[Math.floor(Math.random() * choices.length)];
  shuffled = shuffled.filter((g) => g !== game);
  picked = game;
  if (fromSaved) {
    mount([game, ...pool.filter((g) => g !== game)].slice(0, 7));
    rails();
  }
  go('Shelf', true);
  window.scrollTo(0, 0);
  if (current !== game && (!fromSaved || pool.includes(current))) {
    let nextSet = [
      ...new Set([current, game, ...featured.filter((g) => g !== game && g !== current)]),
    ].slice(0, 7);
    mount(nextSet);
    picking = true;
    requestAnimationFrame(() => {
      if (picking) settle(1);
    });
  }
  pickLabel();
  toast(pool.length === 1 ? 'Only one match · ' + game.name : 'Tonight’s pick · ' + game.name);
}
function lineup() {
  const available = matches().filter((g) => !shortlist || saved.has(g.id));
  const { byGame, ids } = playIndex();
  const frequent = ids
    .slice()
    .sort((a, b) => byGame.get(b).length - byGame.get(a).length)
    .map(byId);
  return [
    ...new Set(
      [byId(session.center), byId(db.center), byId(db.last), ...frequent, ...seed, ...available].filter(
        (g) => available.includes(g),
      ),
    ),
  ].slice(0, 7);
}
let offsets, dragFrame;
function mount(set) {
  offsets = null;
  cancelAnimationFrame(dragFrame);
  dragFrame = null;
  cancelAnimationFrame(anim);
  picking = false;
  drag = null;
  target = pos = 0;
  active = -1;
  swallow = false;
  stage.replaceChildren();
  $('#glow').replaceChildren();
  $('.pages').replaceChildren();
  $('#noPick').hidden = !!set.length;
  $('#feature').hidden = !set.length;
  featured = set;
  repeat = featured.length;
  if (!repeat) {
    posters = [];
    return;
  }
  // Keep wraparound copies outside the center for short result lists.
  while (featured.length < 7 && repeat > 1) featured = featured.concat(set);
  $('.arrows').hidden = $('.pages').hidden = repeat === 1;
  posters = featured.map((g, i) => {
    let el = document.createElement('button');
    el.className = 'poster';
    el.innerHTML = '<img draggable="false" alt="' + esc(g.name) + '">';
    if (g.cover) el.firstChild.src = g.cover;
    else el.innerHTML = placeholder(g);
    el.style.setProperty('--ratio', g.aspect);
    stage.append(el);
    let bg = document.createElement('div');
    bg.className = 'wash';
    bg.style.setProperty('--t', g.color);
    if (g.cover) bg.style.setProperty('--img', 'url(' + g.cover + ')');
    $('#glow').append(bg);
    let dot = document.createElement('i');
    if (i < repeat) $('.pages').append(dot);
    return { el, bg, dot };
  });
  paint(0);
}
function caption() {
  let g = featured[active];
  if (!g) return;
  $('#title').textContent = g.name;
  $('#title').classList.toggle('long', g.name.length > 20);
  $('#metadata').innerHTML = stats(g);
  $('#open').innerHTML =
    icon('go') +
    (g.mine && !g.aid ? 'Game details' : db.bookmarks[g.id] ? 'Resume guide' : 'Open guide');
  updateSave();
}
const mod = (n) => ((n % featured.length) + featured.length) % featured.length;
function distance(n) {
  return mod(n + featured.length / 2) - featured.length / 2;
}
// Compute layout only when the lineup or viewport changes.
function measureSlots() {
  const w = stage.clientWidth,
    h = stage.clientHeight - 36;
  if (!w || h <= 0) return null;
  const size = (i) => Math.min(h * featured[mod(i)].aspect, w * 0.57, w >= 640 ? 350 : 999);
  function slot(j, i) {
    let delta = distance(i - j),
      step = Math.sign(delta),
      x = 0;
    for (let a = 0; a < Math.abs(delta); a++) {
      let z = j + step * a;
      x += Math.max(
        a === 0 ? Math.min(w * 0.402, h * 0.72) : 0,
        size(z) * (a ? 0.36 : 0.5) + size(z + step) * (a ? 0.32 : 0.36) + Math.min(w * 0.05, 24),
      );
    }
    return x * step;
  }
  return posters.map((_, j) => posters.map((_, i) => slot(j, i)));
}
function paint(p) {
  if (!featured.length) return;
  pos = p;
  const idx = mod(Math.round(p)),
    base = Math.floor(p),
    f = p - base;
  offsets ??= measureSlots();
  if (!offsets) {
    active = idx;
    caption();
    return;
  }
  const from = offsets[mod(base)],
    to = offsets[mod(base + 1)];
  posters.forEach(({ el, bg, dot }, i) => {
    let d = distance(i - p),
      v = Math.abs(d),
      q = Math.min(v, 1),
      r = Math.max(0, v - 1);
    dot.classList.toggle('active', idx % repeat === i);
    if (v >= 2.5 && el.style.visibility === 'hidden') return;
    el.style.transform =
      'translate(-50%,-50%) translateX(' +
      (from[i] * (1 - f) + to[i] * f) +
      'px) rotateY(' +
      -Math.sign(d) * q * 19 +
      'deg) scale(' +
      (1 - 0.255 * q - 0.125 * r) +
      ')';
    el.style.zIndex = 100 - Math.round(24 * v);
    el.style.filter = 'brightness(' + (1 - 0.38 * q - 0.1 * r) + ')';
    el.style.opacity = Math.max(0, 1 - 2 * Math.max(v - 2, 0));
    bg.style.opacity = Math.max(0, 1 - v);
    el.tabIndex = idx === i ? 0 : -1;
    el.style.visibility = v < 2.5 ? 'visible' : 'hidden';
    el.setAttribute('aria-hidden', String(v >= Math.min(2.5, (repeat + 1) / 2)));
  });
  if (idx !== active) {
    active = idx;
    caption();
  }
}
function settle(t) {
  if (repeat < 2) return;
  cancelAnimationFrame(anim);
  target = t;
  let start = pos,
    ts = performance.now();
  function frame(now) {
    let a = pref.matches ? 1 : Math.min(1, (now - ts) / 340);
    paint(start + (t - start) * (1 - (1 - a) ** 3));
    if (a < 1) anim = requestAnimationFrame(frame);
    else {
      picking = false;
      centered();
    }
  }
  frame(ts);
}
let swallow = false;
stage.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  if (repeat < 2 || drag) return;
  picking = false;
  swallow = false;
  cancelAnimationFrame(anim);
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    p: pos,
    width: Math.min(245, stage.clientWidth * 0.5),
    time: performance.now(),
  };
};
stage.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  let dx = e.clientX - drag.x;
  if (!swallow && Math.abs(dx) < 6) return;
  if (!swallow && Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
    drag = null;
    settle(target);
    return;
  }
  swallow = true;
  stage.setPointerCapture(e.pointerId);
  stage.classList.add('drag');
  drag.next = drag.p - dx / drag.width;
  if (dragFrame == null)
    dragFrame = requestAnimationFrame(() => {
      dragFrame = null;
      if (drag) paint(drag.next);
    });
};
window.onpointerup = window.onpointercancel = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  if (dragFrame != null) {
    cancelAnimationFrame(dragFrame);
    dragFrame = null;
    if (drag.next != null) paint(drag.next);
  }
  stage.classList.remove('drag');
  let moved = pos - drag.p,
    speed = (Math.abs(moved) * 1000) / Math.max(40, performance.now() - drag.time),
    quick = performance.now() - drag.time < 280 && Math.abs(moved) > 0.16;
  if (swallow)
    settle(
      quick && Math.abs(moved) < 0.5
        ? Math.round(drag.p) + Math.sign(moved)
        : Math.round(pos + Math.sign(moved) * Math.min(1.8, Math.max(0, speed - 2.8) * 0.25)),
    );
  else settle(target);
  drag = null;
};
stage.onclick = (e) => {
  if (swallow && e.detail) {
    swallow = false;
    return;
  }
  let i = posters.findIndex((o) => o.el.contains(e.target));
  if (i < 0) return;
  if (active === i) detail(featured[i]);
  else settle(Math.round(pos) + distance(i - active));
};
stage.onkeydown = (e) => {
  if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
    e.preventDefault();
    stage.focus();
    settle(target + (e.key === 'ArrowRight' ? 1 : -1));
  }
  if (e.key === 'Enter' && e.target === stage) detail(featured[active]);
};
$('#prev').innerHTML = icon('back');
$('#next').innerHTML = icon('next');
$('#prev').onclick = () => settle(target - 1);
$('#next').onclick = () => settle(target + 1);
let lastWheel = -500;
stage.addEventListener(
  'wheel',
  (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault();
      if (performance.now() - lastWheel > 400) {
        lastWheel = performance.now();
        settle(target + Math.sign(e.deltaX));
      }
    }
  },
  { passive: false },
);
new ResizeObserver(() => {
  offsets = null;
  if (category === 'Shelf') paint(pos);
}).observe(stage);
$('#open').onclick = () => detail(featured[active]);
$('#favorite').onclick = () => toggle(featured[active]);
$('#options').onclick = () => options(featured[active]);
$('#options').innerHTML = icon('more');
$('#pick').onclick = () => pick();
