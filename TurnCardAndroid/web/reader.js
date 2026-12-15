const reader = $('#reader'),
  page = $('#page'),
  chapters = ['teach', 'setup', 'turn', 'finish', 'rulings'],
  titles = ['Teach', 'Setup', 'Turn', 'Scoring', 'Rulings'],
  headings = ['Quick teach', 'Setup', 'Your turn', 'Scoring', 'Rulings'];
let reading = null,
  prevFocus = null,
  backTop = 0,
  positionTimer = null;
function wake() {
  native.awake(Boolean(reading && db.awake && !document.hidden));
}
document.addEventListener('visibilitychange', () => {
  wake();
  if (document.hidden) {
    remember();
    flushProgress();
  }
});
window.addEventListener('pagehide', () => {
  remember();
  flushProgress();
});
function rowsFor(g, n, ch) {
  const r = g.rules,
    changes = r.byCount?.[n],
    overrides = changes?.[ch] || {};
  let rows = r[ch].map((s, i) => ({ text: overrides[i] || s, changed: !!overrides[i], index: i }));
  if (ch === 'rulings' && changes?.extra)
    rows.push(...changes.extra.map((s, i) => ({ text: s, changed: true, index: rows.length + i })));
  return rows;
}
function slot(g) {
  return (
    '<div class="slot">' +
    (g.cover ? '<img alt="" src="' + g.cover + '">' : icon('box')) +
    '<div><h2>' +
    esc(g.name) +
    '</h2><p>' +
    esc(g.edition || g.type || 'Collection') +
    '</p></div></div>'
  );
}
function selectCount(g, now, go) {
  show(
    'Choose players',
    slot(g) + '<h3>How many players?</h3><div id="selectCount" class="chips"></div>',
  );
  for (let n of g.counts) {
    const b = document.createElement('button');
    b.textContent = n;
    b.className = n === now ? 'sel' : '';
    b.onclick = () => {
      panel.close();
      go(n);
    };
    $('#selectCount').append(b);
  }
}
function detail(g) {
  if (g.mine && !g.aid) {
    options(g);
    return;
  }
  if (!g.aid) {
    show(
      'Collection',
      slot(g) +
        '<h3>' +
        (g.accessory ? 'Accessory' : 'No guide for this edition') +
        '</h3><p>' +
        (g.accessory
          ? 'This item belongs to the collection.'
          : 'A verified player aid for this printing isn’t available.') +
        '</p><button class="primary" id="pin">' +
        saveLabel(g) +
        '</button>',
    );
    $('#pin').onclick = () => {
      panel.close();
      toggle(g);
    };
    return;
  }
  const past = db.bookmarks[g.id],
    n =
      filters.players ||
      past?.n ||
      db.logs.find((x) => x.id === g.id)?.people.length ||
      (g.counts.length === 1 ? g.counts[0] : 0);
  if (g.counts.includes(n)) openReader(g, n);
  else selectCount(g, null, (n) => openReader(g, n));
}
let pendingGuide = null;
function cancelGuide() {
  pendingGuide = null;
  document.body.removeAttribute('aria-busy');
}
async function openReader(game, n, initialChapter) {
  const request = {};
  pendingGuide = request;
  document.body.setAttribute('aria-busy', 'true');
  let rules;
  try {
    rules = await rulesFor(game);
  } catch (error) {
    if (pendingGuide === request) {
      cancelGuide();
      toast('Guide unavailable. Try opening it again.');
    }
    return false;
  } finally {
    if (pendingGuide === request) document.body.removeAttribute('aria-busy');
  }
  if (pendingGuide !== request) return false;
  pendingGuide = null;
  const g = { ...game, rules };
  viewsChanged = true;
  db.views = [g.id, ...db.views.filter((id) => id !== g.id)].slice(0, 16);
  if (panel.open) panel.close();
  $('#toast').hidden = true;
  backTop = window.scrollY;
  prevFocus = document.activeElement;
  const prev = db.bookmarks[g.id],
    recover = prev?.n === n;
  reading = {
    g,
    n,
    k: initialChapter ?? (recover && titles[prev.k] ? prev.k : 0),
    points: recover ? prev.points || {} : {},
    open: recover ? prev.open || {} : {},
  };
  reader.hidden = false;
  $('#app').inert = true;
  db.last = g.id;
  try {
    history.pushState({ turnCardGuide: true }, '');
  } catch {}
  renderGuide();
  wake();
  return true;
}
function remember() {
  clearTimeout(positionTimer);
  if (!reading) return;
  let { g, n, k, points, open } = reading;
  points[k] = Math.round(page.scrollTop);
  open[k] = [...page.querySelectorAll('details[open]')].map((el) => el.id).filter(Boolean);
  db.bookmarks[g.id] = { n, k, points, open };
  progress();
}
page.onscroll = () => {
  clearTimeout(positionTimer);
  positionTimer = setTimeout(remember, 130);
};
function closeReader(back = true) {
  if (!reading) return;
  if (panel.open) panel.close();

  remember();
  flushProgress();
  reading = null;
  reader.hidden = true;
  $('#app').inert = false;
  wake();
  caption();
  if (category === 'Shelf' && backTop < 32) rails();
  else if (category !== 'Shelf') resumeSlot();
  if (back && history.state?.turnCardGuide) history.back();
  prevFocus?.focus?.({ preventScroll: true });
  window.scrollTo(0, backTop);
}
function format(t) {
  return esc(t)
    .replace(/\b(\d+(?:[.,–-]\d+)?\+?)\b/g, '<b>$1</b>')
    .replace(
      /\b(never|cannot|must not|can't|don’t|except|only if|no\.)\b/gi,
      '<span class="exception">$1</span>',
    );
}
function reference(v) {
  return v ? '<div class="ref">Rulebook · ' + esc(v) + '</div>' : '';
}
function illustration(v, index) {
  if (!v?.images?.length || (v.only && !v.only.includes(reading.n))) return '';
  return (
    '<details id="art' +
    index +
    '"><summary>' +
    esc(v.heading || 'See diagram') +
    '</summary><figure>' +
    v.images
      .map(
        (img) =>
          '<button class="zoom" aria-label="Enlarge ' +
          esc(img.alt || img.label) +
          '"><img loading="lazy" src="' +
          img.src +
          '" alt="' +
          esc(img.alt || img.label) +
          '"></button>',
      )
      .join('') +
    '<figcaption>' +
    esc(v.caption) +
    '</figcaption><figcaption>' +
    esc(v.credit) +
    '</figcaption></figure></details>'
  );
}
function link(label, href) {
  return typeof href === 'string' && /^https?:\/\//.test(href)
    ? '<p><a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + label + ' ↗</a></p>'
    : '';
}
function sources(g) {
  let r = g.rules;
  return (
    '<details class="source" id="source"><summary>Edition & sources</summary><p>' +
    esc(g.edition) +
    '</p>' +
    [r.editionScope, r.sourceNote, r.verificationNote]
      .filter(Boolean)
      .map((t) => '<p>' + esc(t) + '</p>')
      .join('') +
    link('Rulebook online', r.source) +
    link('Publisher FAQ', r.faq) +
    '<p>' +
    esc(g.credit || '') +
    '</p>' +
    (g.score
      ? '<p>BoardGameGeek snapshot · ' +
        esc(g.asOf) +
        '<br>Rating ' +
        g.score +
        ' / 10' +
        (g.weight ? ' · Weight ' + g.weight + ' / 5' : '') +
        '</p>'
      : '') +
    '</details>'
  );
}
function renderGuide(jump = null) {
  const { g, n, k, points, open } = reading,
    r = g.rules,
    ch = chapters[k];
  reader.classList.toggle('big', db.big);
  $('#guidebar').innerHTML =
    '<button id="exitGuide" aria-label="Back to games" class="round">' +
    icon('back') +
    '</button><button id="gameHeading" aria-label="' +
    esc(g.name) +
    ', ' +
    atTable(n) +
    (g.counts.length > 1 ? ', change players' : '') +
    '"><img alt=""><span><strong>' +
    esc(g.name) +
    '</strong><small>' +
    atTable(n) +
    (g.counts.length > 1 ? icon('down') : '') +
    '</small></span></button><button class="round" id="size" aria-label="Large guide text" aria-pressed="' +
    db.big +
    '">Aa</button><button class="round" id="searchGuide" aria-label="Search rules">' +
    icon('search') +
    '</button><button class="round" id="moreGuide" aria-label="Game options">' +
    icon('more') +
    '</button>';
  if (g.cover) $('#gameHeading img').src = g.cover;
  $('#exitGuide').onclick = () => closeReader();
  $('#gameHeading').onclick = () => {
    if (g.counts.length === 1) {
      options(g);
      return;
    }
    selectCount(g, n, (count) => {
      if (count !== n) {
        reading.n = count;
        reading.points = {};
        reading.open = {};
        renderGuide();
        toast('Guide set for ' + atTable(count));
      }
    });
  };
  $('#size').classList.toggle('on', !!db.big);
  $('#size').onclick = () => {
    let anchor = [...page.querySelectorAll('article,.ruling')].find(
      (x) => x.getBoundingClientRect().bottom > page.getBoundingClientRect().top,
    );
    let y = anchor?.getBoundingClientRect().top;
    db.big = !db.big;
    reader.classList.toggle('big', db.big);
    $('#size').classList.toggle('on', db.big);
    $('#size').setAttribute('aria-pressed', db.big);
    if (anchor && page.scrollTop > 0) page.scrollTop += anchor.getBoundingClientRect().top - y;
    remember();
  };
  $('#moreGuide').onclick = () => options(g);
  $('#searchGuide').onclick = lookup;
  $('#tabs').innerHTML = titles
    .map((t, i) => '<button aria-current="' + (k === i ? 'page' : 'false') + '">' + t + '</button>')
    .join('');
  $('#tabs')
    .querySelectorAll('button')
    .forEach((b, i) => (b.onclick = () => chapter(i)));
  let s =
    '<div class="chapter">0' +
    (k + 1) +
    ' / 05 &nbsp; · &nbsp; ' +
    atTable(n) +
    (g.extra ? ' · Expansion' : '') +
    '</div><h1>' +
    headings[k] +
    '</h1><p class="edition">' +
    esc(g.edition) +
    '</p>';
  if (g.mine && r.aiDraft) s += '<p class="exception">AI draft · Check against the rulebook.</p>';
  if (k !== 4 && r.byCount?.[n]?.[ch])
    s += '<div class="adjusted">' + icon('players') + 'Adjusted for ' + atTable(n) + '</div>';
  if (k === 2 && r.turn.length) {
    const steps = rowsFor(g, n, ch);
    const lines =
      g.id === 'jaipur'
        ? [
            'Take cards from the market.',
            'Or sell one kind of good and collect your tokens.',
            'Keep at most 7 goods cards. Camels stay in your herd.',
          ]
        : steps.map((x) => x.text[0]);
    s +=
      '<section class="turnlist"><span class="label">Turn summary</span>' +
      lines
        .map(
          (line, i) =>
            '<button data-step="' +
            i +
            '"><span>' +
            String(i + 1).padStart(2, '0') +
            '</span><strong>' +
            format(line) +
            '</strong>' +
            icon('down') +
            '</button>',
        )
        .join('') +
      '</section>';
  }
  if (k === 4)
    s += '<button class="ruleLookup" id="findRule">' + icon('search') + 'Search this guide</button>';
  if (!r[ch].length) s += '<p>No instructions added for this chapter yet.</p>';
  let quick = k === 1 ? r.setupQuick : k === 3 ? r.endQuick : null;
  let entries = quick?.[n] || quick?.base || [];
  if (k === 3 && r.scoreAtGlance) entries = [...entries, ...r.scoreAtGlance];
  if (entries.length)
    s +=
      '<details id="quick"><summary>At a glance</summary>' +
      entries.map(([a, b]) => '<p><strong>' + esc(a) + '</strong> · ' + format(b) + '</p>').join('') +
      '</details>';
  for (let {
    text: [heading, body, ref],
    changed,
    index: i,
  } of rowsFor(g, n, ch)) {
    const note = changed && k === 4 ? '<div class="changed">For ' + atTable(n) + '</div>' : '';
    let extra = reference(ref) + illustration(r.visuals?.[ch + ':' + i], i);
    if (k === 4) {
      const [first, ...rest] = body.split('\n');
      s +=
        '<details id="step' +
        i +
        '" class="ruling"><summary>' +
        esc(heading) +
        '</summary>' +
        note +
        '<p><strong>' +
        esc(first) +
        '</strong>' +
        (rest.length ? '\n' + format(rest.join('\n')) : '') +
        '</p>' +
        extra +
        '</details>';
    } else
      s +=
        '<article id="step' +
        i +
        '">' +
        note +
        '<h2><span>' +
        String(i + 1).padStart(2, '0') +
        '</span>' +
        esc(heading) +
        '</h2><p>' +
        format(body) +
        '</p>' +
        extra +
        '</article>';
  }
  if (k === 2 && r.workedExample)
    s +=
      '<details id="example"><summary>Example · ' +
      esc(r.workedExample.title) +
      '</summary><ol>' +
      r.workedExample.steps.map((t) => '<li>' + format(t) + '</li>').join('') +
      '</ol></details>';
  if (r.officialCorrections?.length)
    s +=
      '<details id="corrections"><summary>Publisher notes</summary>' +
      r.officialCorrections
        .map(
          (x) =>
            '<p>' +
            esc(x.status === 'applied' ? 'Applied · ' : 'Separate note · ') +
            esc(x.text) +
            '</p>' +
            link('Publisher source', x.url),
        )
        .join('') +
      '</details>';
  if (db.notes[g.id])
    s +=
      '<details id="personal"><summary>My notes</summary><p style="white-space:pre-line">' +
      esc(db.notes[g.id]) +
      '</p></details>';
  s +=
    '<button class="primary" id="forward">' +
    (k < 4
      ? ['Set up the game', 'See turn rules', 'Check scoring', 'View rulings'][k] + icon('next')
      : icon('log') + 'Log play') +
    '</button>' +
    sources(g);
  s += '<button class="menuRow" id="sendAid">' + icon('send') + 'Share player aid</button>';
  page.innerHTML = s;
  $('#sendAid').onclick = shareAid;
  page.querySelectorAll('[data-step]').forEach(
    (b) =>
      (b.onclick = () => {
        let el = $('#step' + b.dataset.step);
        if (el)
          page.scrollBy({
            top: el.getBoundingClientRect().top - page.getBoundingClientRect().top - 8,
            behavior: pref.matches ? 'instant' : 'smooth',
          });
      }),
  );
  $('#forward').onclick = () => (k < 4 ? chapter(k + 1) : logPlay(g));
  if (k === 4) $('#findRule').onclick = lookup;
  for (let el of page.querySelectorAll('.zoom'))
    el.onclick = () => {
      show('Diagram', '<img id="zoomed" alt="' + esc(el.firstChild.alt) + '">');
      $('#zoomed').src = el.firstChild.src;
    };
  for (let id of open[k] || []) {
    let e = document.getElementById(id);
    if (e) e.open = true;
  }
  if (jump !== null) {
    let el = document.getElementById(jump);
    if (el) {
      if (el.tagName === 'DETAILS') el.open = true;
      el.classList.add('matched');
      page.scrollTop += el.getBoundingClientRect().top - page.getBoundingClientRect().top - 14;
    }
  } else page.scrollTop = points[k] || 0;
  page.focus({ preventScroll: true });
  remember();
}
function chapter(k, step = null) {
  remember();
  if (reading.k === k && step === null) reading.points[k] = 0;
  reading.k = k;
  renderGuide(step);
}
function lookup() {
  const { g, n } = reading,
    items = [];
  chapters.forEach((ch, k) =>
    rowsFor(g, n, ch).forEach(({ index, text: [a, b] }) => {
      items.push({ k, id: 'step' + index, a, b, aliases: g.rules.rulingAliases?.[a] || '' });
    }),
  );
  const ex = g.rules.workedExample;
  if (ex) items.push({ k: 2, id: 'example', a: ex.title, b: ex.steps.join(' ') });
  if (g.rules.officialCorrections?.length)
    items.push({
      k: 4,
      id: 'corrections',
      a: 'Publisher notes',
      b: g.rules.officialCorrections.map((x) => x.text).join(' '),
    });
  if (db.notes[g.id]) items.push({ k: reading.k, id: 'personal', a: 'My notes', b: db.notes[g.id] });
  show(
    'Search · ' + g.name,
    '<div class="searchbar" id="lookup">' +
      icon('search') +
      '<input id="term" autocomplete="off" aria-label="Search all chapters" placeholder="Search all chapters"><button id="clearTerm" class="round" aria-label="Clear search">' +
      icon('close') +
      '</button></div><div id="hits"></div>',
  );
  const input = $('#term'),
    hits = $('#hits');
  function fill() {
    let query = input.value.trim(),
      terms = norm(query).split(' '),
      past = db.searches?.[g.id] || [];
    panel.scrollTop = 0;
    hits.replaceChildren();
    if (!query && past.length) {
      hits.innerHTML = '<div class="label">Recent searches</div>';
      for (let t of past) {
        let btn = document.createElement('button');
        btn.className = 'menuRow';
        btn.innerHTML = icon('history') + esc(t);
        btn.onclick = () => {
          input.value = t;
          fill();
        };
        hits.append(btn);
      }
    }
    const popularity = db.popular[g.id] || {};
    if (!query) {
      const frequent = items
        .filter((x) => x.k === 4 && popularity[x.id] >= 2)
        .sort((a, b) => popularity[b.id] - popularity[a.id])
        .slice(0, 3);
      if (frequent.length) {
        const label = document.createElement('div');
        label.className = 'label';
        label.textContent = 'Often checked';
        hits.append(label);
        for (const item of frequent) {
          const b = document.createElement('button');
          b.className = 'menuRow';
          b.textContent = item.a;
          b.onclick = () => {
            popularity[item.id]++;
            panel.close();
            chapter(4, item.id);
          };
          hits.append(b);
        }
      }
    }
    let results = query
      ? items.filter((x) =>
          terms.every((t) =>
            (x.haystack ??= norm(x.a + ' ' + x.b + ' ' + (x.aliases || ''))).includes(t),
          ),
        )
      : items.filter((x) => x.k === 4);
    let info = document.createElement('div');
    info.className = 'label';
    info.textContent = query
      ? results.length + ' match' + (results.length === 1 ? '' : 'es')
      : 'Rulings';
    hits.append(info);
    if (!results.length)
      hits.insertAdjacentHTML('beforeend', '<p>Try a shorter phrase or a component name.</p>');
    for (let item of results) {
      let btn = document.createElement('button');
      btn.className = 'result';
      btn.innerHTML =
        '<span class="label">' +
        titles[item.k] +
        '</span><br><strong>' +
        esc(item.a) +
        '</strong><p>' +
        esc(item.b.slice(0, 150)) +
        (item.b.length > 150 ? '…' : '') +
        '</p>';
      btn.onclick = () => {
        if (item.k === 4) {
          db.popular[g.id] ??= {};
          let counts = db.popular[g.id];
          counts[item.id] = (counts[item.id] || 0) + 1;
        }
        if (query) {
          db.searches ??= {};
          db.searches[g.id] = [...new Set([query, ...past])].slice(0, 5);
        }
        panel.close();
        chapter(item.k, item.id);
      };
      hits.append(btn);
    }
  }
  input.oninput = fill;
  $('#clearTerm').onclick = () => {
    input.value = '';
    fill();
    input.focus();
  };
  fill();
  input.focus();
}

let finger;
page.addEventListener(
  'touchstart',
  (e) => {
    if (e.touches.length !== 1 || e.target.closest('button,a,summary,input,textarea')) {
      finger = null;
      return;
    }
    let p = e.touches[0];
    finger = { x: p.clientX, y: p.clientY, t: performance.now() };
  },
  { passive: true },
);
page.addEventListener('touchcancel', () => (finger = null));
page.addEventListener(
  'touchend',
  (e) => {
    if (!reading || !finger || e.touches.length || window.getSelection().toString()) return;
    const p = e.changedTouches[0],
      dx = p.clientX - finger.x,
      dy = p.clientY - finger.y;
    const ok =
      finger.x > 24 &&
      finger.x < innerWidth - 24 &&
      performance.now() - finger.t < 640 &&
      Math.abs(dx) > 62 &&
      Math.abs(dx) > Math.abs(dy) * 2;
    finger = null;
    if (ok) {
      let k = reading.k - Math.sign(dx);
      if (k >= 0 && k < 5) chapter(k);
    }
  },
  { passive: true },
);
