const stage = $('#carousel'),
  panel = $('#panel'),
  pref = matchMedia('(prefers-reduced-motion:reduce)');
let standalone = games.filter((g) => g.aid && !g.extra);
const seed = list('sky-team jaipur sea-salt-paper high-society castle-combo harvest lost-cities');
let toastTimer;
function toast(t, undo) {
  const label = $('#toast');
  label.textContent = t;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = 'Undo';
    b.onclick = () => {
      label.hidden = true;
      undo();
    };
    label.append(b);
  }
  label.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (label.hidden = true), undo ? 8500 : 2100);
}
function confirmSave(t, undo) {
  toast(persistent ? t : t + ' · This session only', undo);
}
const emptyFilter = () => ({ players: 0, minutes: 0, level: '' });
let filters = emptyFilter(),
  category = 'Shelf';
const complexity = (g) => (!g.weight ? '' : g.weight < 2 ? 'Light' : g.weight < 3 ? 'Medium' : 'Heavy');
function fits(g, f = filters) {
  return (
    (!f.players || g.counts?.includes(f.players)) &&
    (!f.minutes || g.maxMinutes <= f.minutes) &&
    (!f.level || complexity(g) === f.level)
  );
}
const matches = () => standalone.filter((g) => fits(g)),
  atTable = (n) => n + ' player' + (n === 1 ? '' : 's');
const labelFor = (f) =>
  [f.players && atTable(f.players), f.minutes && '≤ ' + f.minutes + ' min', f.level]
    .filter(Boolean)
    .join('  ·  ');
icons.die =
  '<svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none" stroke-width="1.8"><g transform="rotate(-12 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M12 12h.01M16 16h.01" stroke-linecap="round" stroke-width="3.1"/></g></svg>';
function show(title, html) {
  cancelGuide();
  $('#toast').hidden = true;
  $('#panelTitle').textContent = title;
  $('.inside').innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
$('#closePanel').onclick = () => panel.close();
panel.onclick = (e) => {
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)
      panel.close();
  }
};
function stats(g) {
  let p = g.counts || [],
    a = g.minMinutes,
    b = g.maxMinutes,
    values = [];
  if (p.length)
    values.push([
      'players',
      p.at(-1) - p[0] + 1 === p.length ? p[0] + (p.length > 1 ? '–' + p.at(-1) : '') : p.join(' or '),
      'Players',
    ]);
  if (a) values.push(['clock', a + (b && a !== b ? '–' + b : '') + ' min', 'Play time']);
  if (g.weight) values.push(['stats', complexity(g), 'Complexity ' + g.weight + ' / 5']);
  if (g.score) values.push(['star', g.score.toFixed(1), 'BoardGameGeek rating']);
  return values
    .map(
      ([k, t, l]) =>
        '<span title="' + l + '" aria-label="' + l + ' ' + t + '">' + icon(k) + t + '</span>',
    )
    .join('');
}
function saveLabel(g) {
  return saved.has(g.id) ? 'Remove from saved' : 'Save for tonight';
}
function updateSave() {
  const g = featured[active];
  if (!g) return;
  const b = $('#favorite');
  b.classList.toggle('on', saved.has(g.id));
  b.innerHTML = icon(saved.has(g.id) ? 'check' : 'bookmark');
  b.setAttribute('aria-label', saveLabel(g));
  b.setAttribute('aria-pressed', saved.has(g.id));
}
function toggle(g) {
  const pin = !saved.has(g.id);
  if (pin) saved.add(g.id);
  else saved.delete(g.id);
  if (!store()) {
    if (pin) saved.delete(g.id);
    else saved.add(g.id);
    db.pins = [...saved];
    toast('Could not update Saved. Check device storage.');
    return;
  }
  updateSave();
  if (shortlist) {
    let pool = matches().filter((m) => saved.has(m.id));
    if (!pool.length) shortlist = false;
    shuffled = [];
    mount(lineup());
    rails();
  }
  if (category === 'Saved') renderGrid();
  pickLabel();
  confirmSave(pin ? 'Saved for tonight' : 'Removed from saved');
}
function tiles(el, items, grid = false) {
  const frag = document.createDocumentFragment();
  for (let g of items) {
    let btn = document.createElement('button');
    btn.className = 'tile';
    btn.dataset.game = g.id;
    btn.setAttribute('aria-label', g.name);
    btn.innerHTML =
      '<span class="cover">' +
      (g.cover ? '<img loading="lazy" alt="">' : icon('box')) +
      '</span><strong>' +
      esc(g.name) +
      '</strong>' +
      (grid
        ? '<small>' +
          (g.mine
            ? 'Added by you'
            : g.extra
              ? 'Expansion'
              : !g.aid
                ? g.accessory
                  ? 'Accessory'
                  : 'No guide'
                : g.minMinutes
                  ? g.minMinutes + (g.maxMinutes > g.minMinutes ? '–' + g.maxMinutes : '') + ' min'
                  : 'Player aid') +
          '</small>'
        : '');
    if (g.cover) {
      let img = btn.querySelector('img');
      img.decoding = 'async';
      img.src = g.cover;
    } else btn.querySelector('.cover').innerHTML = placeholder(g);
    btn.onclick = () => detail(g);
    hold(btn, () => options(g));
    frag.append(btn);
  }
  el.replaceChildren(frag);
}
// The release of a touch hold can produce a new click on the dialog underneath it.
let ignoreRelease = false;
document.addEventListener(
  'pointerdown',
  () => {
    ignoreRelease = false;
  },
  true,
);
document.addEventListener(
  'click',
  (e) => {
    if (ignoreRelease && e.detail) {
      e.stopImmediatePropagation();
      e.preventDefault();
      ignoreRelease = false;
    }
  },
  true,
);
function hold(el, fn) {
  let timer,
    x,
    y,
    held = false;
  function cancel() {
    clearTimeout(timer);
  }
  el.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button) return;
    cancel();
    x = e.clientX;
    y = e.clientY;
    held = false;
    timer = setTimeout(() => {
      held = true;
      ignoreRelease = true;
      fn(e);
    }, 550);
  });
  el.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - x, e.clientY - y) > 8) cancel();
  });
  for (let evt of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(evt, cancel);
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    cancel();
    if (!held) {
      held = true;
      ignoreRelease = true;
      fn(e);
    }
  });
  el.addEventListener(
    'click',
    (e) => {
      if (held && e.detail) {
        e.stopImmediatePropagation();
        e.preventDefault();
        held = false;
      }
    },
    true,
  );
}
hold(stage, (e) => {
  let i = posters.findIndex((x) => x.el.contains(e.target));
  if (i >= 0) {
    drag = null;
    stage.classList.remove('drag');
    options(featured[i]);
  }
});
function shelfData() {
  const pool = matches().filter((g) => !shortlist || saved.has(g.id)),
    scored = pool.filter((g) => g.score).sort((a, b) => b.score - a.score);
  const { byGame, ids } = playIndex();
  const recent = ids.map(byId).filter((g) => pool.includes(g));
  const played = (g) => byGame.get(g.id)?.length || 0;
  let tag = (t) => pool.filter((g) => g.tags?.includes(t));
  return [
    ['Perfect for tonight', labelFor(filters) || shortlist ? pool : []],
    ['Recently played', recent],
    ['Recently viewed', db.views.map(byId).filter((g) => pool.includes(g))],
    ['Top rated', scored.slice(0, 15)],
    ['Made for two', pool.filter((g) => g.counts.length === 1 && g.counts[0] === 2)],
    ['30 minutes or less', pool.filter((g) => g.maxMinutes <= 30)],
    ['Party games', tag('Party')],
    ['Cooperative games', tag('Co-op')],
    ['Easy to teach', tag('Gateway')],
    ['Heavy strategy', pool.filter((g) => g.weight >= 3)],
    ['Crowd favorites', recent.filter((g) => played(g) > 1).sort((a, b) => played(b) - played(a))],
    [
      'Haven’t played lately',
      recent.filter((g) => Date.now() - Date.parse(byGame.get(g.id)[0].date) > 30 * 86400000).reverse(),
    ],
    ['Hidden gems', scored.filter((g) => g.score >= 7.5 && played(g) < 2).slice(0, 12)],
    ['Unplayed', ids.length ? pool.filter((g) => !played(g)) : []],
    ['Added by you', pool.filter((g) => g.mine)],
  ];
}
window.addEventListener(
  'scroll',
  () => {
    if (!reading && viewsChanged && category === 'Shelf' && scrollY < 2) rails();
  },
  { passive: true },
);
function rails() {
  viewsChanged = false;
  let prior = new Set(),
    shown = 0;
  const rows = shelfData(),
    map = new Map(rows);
  const order = [...new Set([...db.order, ...map.keys()])].filter((k) => map.has(k));
  const visible = (n) =>
    map.get(n).length > 0 && (n === 'Perfect for tonight' || map.get(n).length >= 3);
  let previous = Object.fromEntries(
    [...document.querySelectorAll('#rows section')].map((s) => [
      s.querySelector('h2').textContent,
      s.querySelector('.rail').scrollLeft,
    ]),
  );
  $('#rows').replaceChildren();
  $('#organize').replaceChildren();
  for (let name of order) {
    let items = map.get(name),
      i = order.indexOf(name);
    if (!visible(name)) continue;
    let control = document.createElement('div');
    control.innerHTML =
      '<label><input type="checkbox">' +
      name +
      '</label><button class="round" aria-label="Move ' +
      name +
      ' up">' +
      icon('up') +
      '</button><button class="round" aria-label="Move ' +
      name +
      ' down">' +
      icon('down') +
      '</button>';
    control.querySelector('input').checked = !db.hidden.includes(name);
    control.querySelector('input').onchange = () => {
      db.hidden = db.hidden.includes(name) ? db.hidden.filter((n) => n !== name) : [...db.hidden, name];
      progress();
      rails();
    };
    control.querySelectorAll('button').forEach((b, j) => {
      let step = j ? 1 : -1,
        next = i + step;
      while (next >= 0 && next < order.length && !visible(order[next])) next += step;
      b.disabled = next < 0 || next >= order.length;
      b.onclick = () => {
        [order[i], order[next]] = [order[next], name];
        db.order = order;
        progress();
        rails();
      };
    });
    $('#organize').append(control);
    if (db.hidden.includes(name) || shown >= 5) continue;
    let unique = items
      .filter(
        (g) =>
          !prior.has(g.id) &&
          !(name === 'Recently viewed' && (g.id === db.last || g === featured[active])),
      )
      .slice(0, 10);
    if (
      !unique.length ||
      (unique.length < 3 && name !== 'Perfect for tonight') ||
      (name === 'Perfect for tonight' && unique.length <= repeat)
    )
      continue;
    prior = new Set(unique.map((g) => g.id));
    shown++;

    let s = document.createElement('section');
    s.innerHTML =
      '<div class="heading"><h2>' +
      name +
      '</h2><button>See all ' +
      icon('right') +
      '</button></div><div class="rail"></div>';
    s.querySelector('button').onclick = () => library('Collection', name);
    let rail = s.querySelector('.rail');
    tiles(rail, unique);
    let down = null;
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') down = { x: e.clientX, s: rail.scrollLeft, id: e.pointerId };
    });
    rail.addEventListener('pointermove', (e) => {
      if (!down || !e.buttons) return;
      if (Math.abs(e.clientX - down.x) > 5) {
        rail.setPointerCapture(e.pointerId);
        rail.style.scrollSnapType = 'none';
        rail.scrollLeft = down.s + down.x - e.clientX;
      }
    });
    rail.addEventListener('lostpointercapture', () => {
      rail.style.scrollSnapType = '';
      down = null;
    });
    $('#rows').append(s);
    if (previous[name]) rail.scrollLeft = previous[name];
  }
  $('#custom').hidden = !$('#organize').childElementCount;
  resumeSlot();
}
const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
function settings() {
  const savedOnly = category === 'Saved' || shortlist;
  let f = { ...filters };
  show(
    'Tonight’s table',
    '<h3>Players</h3><div class="chips" id="people"></div><h3>Time available</h3><div class="chips" id="duration"></div><h3>Complexity</h3><div class="chips" id="level"></div><p class="hint">Uses the longest listed playtime. Picks exclude expansions. Your table stays set in this tab until you clear it.</p><div id="applyArea"><div class="between"><span id="matchCount" aria-live="polite"></span><button id="reset" class="label" style="margin:0">Reset</button></div><div class="between"><button class="primary secondary" id="apply">Apply</button><button class="primary" id="choose">' +
      icon('die') +
      'Pick for us</button></div></div>',
  );
  function count() {
    let n = standalone.filter((g) => fits(g, f) && (!savedOnly || saved.has(g.id))).length;
    $('#matchCount').textContent = n + (savedOnly ? ' saved' : '') + (n === 1 ? ' match' : ' matches');
    $('#choose').disabled = !n;
  }
  function fill() {
    for (const [id, key, opts] of [
      ['people', 'players', [0, 1, 2, 3, 4, 5]],
      ['duration', 'minutes', [0, 15, 30, 45, 60, 90, 120]],
      ['level', 'level', ['', 'Light', 'Medium', 'Heavy']],
    ]) {
      let box = $('#' + id);
      box.replaceChildren();
      for (let v of opts) {
        let b = document.createElement('button');
        b.textContent = v ? (id === 'duration' ? v + 'm' : v) : 'Any';
        b.classList.toggle('sel', f[key] === v);
        b.setAttribute('aria-pressed', f[key] === v);
        b.onclick = () => {
          f[key] = v;
          fill();
          $('#' + id + ' button.sel')?.focus({ preventScroll: true });
        };
        box.append(b);
      }
      if (id === 'people') {
        let select = document.createElement('select');
        select.setAttribute('aria-label', 'Six or more players');
        select.add(new Option('6+', ''));
        select.options[0].disabled = true;
        for (let i = 6; i <= (db.custom.some((r) => r.max > 18) ? 20 : 18); i++)
          select.add(new Option(i, i));
        if (f.players >= 6) {
          select.value = f.players;
          select.className = 'sel';
        }
        select.onchange = () => {
          f.players = +select.value;
          fill();
        };
        box.append(select);
      }
    }
    count();
  }
  fill();
  $('#reset').onclick = () => {
    f = emptyFilter();
    fill();
  };
  $('#apply').onclick = () => {
    panel.close();
    apply(f, savedOnly);
  };
  $('#choose').onclick = () => {
    panel.close();
    apply(f, savedOnly);
    pick(true);
  };
}
$('#changeFilters').onclick = $('#filter').onclick = settings;
$('#unfilter').onclick = () => {
  session = {};
  apply(emptyFilter());
  toast('Game night cleared');
};
