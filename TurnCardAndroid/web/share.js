const shareBase = 'https://turncard-player-aids.devotedbuttercup32.chatgpt.site/';
const pen = (path) =>
  '<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' +
  path +
  '</svg>';
icons.send = pen(
  '<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="6" cy="12" r="3"/><path d="m9 10 6-4M9 14l6 4"/>',
);
icons.file = pen('<path d="M5 3h9l5 5v13H5zM14 3v5h5M9 12h6m-6 4h4"/>');
icons.copyLink = pen('<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16V5q0-2 2-2h9"/>');
const personalFields = ['name', 'edition', 'min', 'max', 'minutes', 'aiDraft', ...chapters];
function cleanAid(record) {
  const copy = Object.fromEntries(personalFields.map((x) => [x, record[x]]));
  const normalized = M.normalize(copy);
  if (!chapters.some((ch) => normalized[ch])) throw Error('Add some guide text first.');
  return Object.fromEntries(personalFields.map((x) => [x, normalized[x]]));
}
function envelope(g, n, k) {
  const item = { v: 1, n, k };
  if (!g.mine) item.id = g.id;
  else item.guide = cleanAid(g.shared || db.custom.find((r) => r.id === g.id));
  return item;
}
function parseAid(x) {
  if (x?.v !== 1 || !Number.isInteger(x.k) || x.k < 0 || x.k >= 5 || !Number.isInteger(x.n))
    throw Error('Invalid player aid.');
  let g = typeof x.id === 'string' && games.find((t) => !t.mine && t.aid && t.id === x.id);
  if (!g && x.guide) {
    let raw = cleanAid(x.guide);
    const m = M.toGame({ ...raw, id: 'my-shared' });
    g = {
      ...m,
      shared: raw,
      aid: true,
      rules: m,
      credit: raw.aiDraft ? 'AI draft · Check against the rulebook.' : 'Shared player aid',
    };
  } else if (!g) throw Error('This guide isn’t available in this edition.');
  if (!g.counts.includes(x.n)) throw Error('Unsupported player count.');
  return { g, n: x.n, k: x.k };
}
async function makeURL(a) {
  if (a.id) return shareBase + '#aid/' + a.id + '/' + a.n + '/' + a.k;
  const data = new Blob([JSON.stringify(a)]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(data).arrayBuffer());
  if (bytes.length > 10500) throw Error('Use the player aid file for this longer guide.');
  return (
    shareBase +
    '#custom/' +
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  );
}
async function decodeLink(raw) {
  let hash = raw.includes('#') ? raw.slice(raw.indexOf('#') + 1) : raw;
  const found = hash.match(/^aid\/([a-z0-9-]{1,100})\/(\d{1,2})\/([0-4])$/);
  if (found) return parseAid({ v: 1, id: found[1], n: +found[2], k: +found[3] });
  if (!/^custom\/[a-zA-Z0-9_-]{1,14500}$/.test(hash))
    throw Error('Check that the full link was copied.');
  let bytes = Uint8Array.from(atob(hash.slice(7).replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  );
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let data = [],
    size = 0;
  for (;;) {
    let { value, done } = await stream.read();
    if (done) break;
    size += value.length;
    if (size > 420000) {
      stream.cancel();
      throw Error('Guide too large.');
    }
    data.push(value);
  }
  return parseAid(JSON.parse(await new Blob(data).text()));
}
function drawCode(el, url) {
  const matrix = qrcode(0, 'M');
  matrix.addData(url);
  matrix.make();
  let n = matrix.getModuleCount(),
    p = n + 8,
    scale = Math.max(5, Math.floor(820 / p));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = scale * p;
  const c = canvas.getContext('2d');
  c.fillStyle = 'white';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#101411';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (matrix.isDark(y, x)) c.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
  el.classList.toggle('dense', n > 63);
  el.replaceChildren(canvas);
  el.hidden = false;
}
function shareAid() {
  const { g, n, k } = reading,
    a = envelope(g, n, k),
    filename = 'turncard-' + (M.slug(g.name) || 'game') + '-' + n + 'p';
  show(
    'Share player aid',
    '<div id="sharePanel"><div class="shareIntro">' +
      (g.cover ? '<img alt="">' : '') +
      '<div><h2>' +
      esc(g.name) +
      '</h2><p>' +
      atTable(n) +
      ' · ' +
      titles[k] +
      '</p></div></div><div id="qrbox" role="img" aria-label="Scan to open this player aid" hidden></div><p class="shareHint" id="scan">Preparing link…</p><div class="shareLinkActions" hidden><button id="sendLink" class="primary">' +
      icon('send') +
      'Share link</button><button id="copyLink" class="round" aria-label="Copy link">' +
      icon('copyLink') +
      '</button></div><div id="shareInfo" role="status"></div><button class="menuRow" id="makePDF">' +
      icon('file') +
      'Download PDF</button><button class="menuRow" id="makeAid">' +
      icon('backup') +
      'Download player aid file</button><p class="hint">' +
      (g.mine ? 'Anyone with this link can read the game details and rules you entered. ' : '') +
      'Includes all five chapters. Private notes, photos and play history stay on this device.</p></div>',
  );
  const panelRoot = $('#sharePanel'),
    status = $('#shareInfo'),
    scan = $('#scan');
  if (panelRoot.querySelector('img')) panelRoot.querySelector('img').src = g.cover;
  $('#makeAid').onclick = () =>
    saveBlob(new Blob([JSON.stringify(a)], { type: 'application/json' }), filename + '.turncard.json');
  $('#makePDF').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    status.textContent = 'Preparing PDF…';
    try {
      const pdf = await guidePDF(g, n);
      if (!panelRoot.isConnected) return;
      saveBlob(pdf, filename + '.pdf');
      status.textContent = 'PDF ready. Choose where to save it.';
    } catch (err) {
      console.error(err);
      status.textContent = 'Couldn’t make the PDF. Try the player aid file.';
    } finally {
      btn.disabled = false;
    }
  };
  makeURL(a)
    .then(async (url) => {
      if (!panelRoot.isConnected) return;
      let qr = false;
      if (url.length < 900) {
        try {
          await script('/qrcode.js');
          if (!panelRoot.isConnected) return;
          drawCode($('#qrbox'), url);
          qr = true;
        } catch {}
      }
      scan.textContent = qr
        ? 'Scan to read on another phone. No sign-in required.'
        : 'Use the link or file for this longer guide.';
      $('.shareLinkActions').hidden = false;
      $('#copyLink').onclick = () => native.share(url, true);
      $('#sendLink').onclick = () => native.share(url, false);
    })
    .catch(
      () =>
        (scan.textContent = 'This custom guide needs file sharing. Send the PDF or player aid file.'),
    );
}

const requestedScripts = new Map();
function script(path) {
  if (!requestedScripts.has(path)) {
    requestedScripts.set(
      path,
      new Promise((resolve, reject) => {
        const node = document.createElement('script');
        node.src = path;
        node.onload = resolve;
        node.onerror = () => {
          requestedScripts.delete(path);
          node.remove();
          reject(Error('Unavailable: ' + path));
        };
        document.head.append(node);
      }),
    );
  }
  return requestedScripts.get(path);
}
async function guidePDF(game, n) {
  const { name, edition, mine, rules } = game;
  const { aiDraft, workedExample, officialCorrections, source, sourceNote } = rules;
  const job = {
    g: {
      name,
      edition,
      mine,
      rules: { aiDraft, workedExample, officialCorrections, source, sourceNote },
    },
    n,
    playerLabel: atTable(n),
    chapters,
    headings,
    steps: chapters.map((ch) => rowsFor(game, n, ch)),
  };
  try {
    return await new Promise((resolve, reject) => {
      const worker = new Worker('/export-worker.js');
      const stop = () => {
        clearTimeout(timer);
        worker.terminate();
      };
      const timer = setTimeout(() => {
        stop();
        reject(Error('PDF worker timed out'));
      }, 20000);
      worker.onmessage = ({ data }) => {
        stop();
        if (data.blob) resolve(data.blob);
        else reject(Error(data.error));
      };
      worker.onerror = (e) => {
        e.preventDefault();
        stop();
        reject(Error('WebView worker unavailable'));
      };
      worker.postMessage(job);
    });
  } catch {
    // Some Android WebViews do not intercept local worker requests.
    await Promise.all(['/fontkit.umd.min.js', '/pdf-lib.min.js', '/pdf.js'].map(script));
    return window.renderPDF(job);
  }
}
