async function pdfFont(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error('Missing PDF font');
  return response.arrayBuffer();
}
async function renderPDF({ g, n, chapters, headings, playerLabel, steps }) {
  const doc = await PDFLib.PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(await pdfFont('/body.ttf')),
    bold = await doc.embedFont(await pdfFont('/bold.ttf'));
  const ink = PDFLib.rgb(0.065, 0.095, 0.077),
    muted = PDFLib.rgb(0.28, 0.36, 0.31),
    lime = PDFLib.rgb(0.8, 0.98, 0.36),
    green = PDFLib.rgb(0.15, 0.36, 0.1);
  const text = (t) =>
    String(t ?? '')
      .normalize('NFC')
      .replace(/\s+/g, ' ')
      .trim();
  doc.setTitle(g.name + ' · ' + playerLabel);
  doc.setAuthor('Turn Card');
  let p,
    y,
    num = 0;
  function draw(t, x, b, size, font = regular, color = ink) {
    p.drawText(t, { x, y: b, size, font, color });
  }
  function rule(h) {
    p.drawLine({ start: { x: 40, y: h }, end: { x: 555, y: h }, thickness: 0.55, color: muted });
  }
  function wrap(t, font, size, w = 515) {
    let out = [],
      s = '';
    for (let word of text(t).split(' ')) {
      let next = s ? s + ' ' + word : word;
      if (font.widthOfTextAtSize(next, size) <= w) {
        s = next;
        continue;
      }
      if (s) out.push(s);
      s = '';
      for (let c of word) {
        if (font.widthOfTextAtSize(s + c, size) > w) {
          out.push(s);
          s = '';
        }
        s += c;
      }
    }
    if (s) out.push(s);
    return out;
  }
  function sheet() {
    p = doc.addPage([595, 842]);
    num++;
    p.drawRectangle({ x: 40, y: 772, width: 110, height: 30, color: lime });
    draw('turncard', 52, 779, 19, bold);
    draw(playerLabel.toUpperCase(), 460, 782, 11, bold);
    y = 741;
    let titleSize = num === 1 ? 24 : 15;
    for (const line of wrap(g.name, bold, titleSize)) {
      draw(line, 40, y, titleSize, bold);
      y -= titleSize + 4;
    }
    y -= 6;
    rule(47);
    draw('PLAYER AID    /    ' + playerLabel.toUpperCase(), 40, 28, 9, bold, muted);
    draw(String(num).padStart(2, '0'), 534, 28, 10, bold);
  }
  function room(h) {
    if (y - h < 55) sheet();
  }
  function paragraph(t, size = 11.5, font = regular, color = ink, gap = 4, more = 0) {
    if (!t) return;
    let lines = String(t)
      .split('\n')
      .flatMap((v) => wrap(v, font, size));
    const h = size * 1.38;
    room(Math.min(3, lines.length) * h + more);
    for (let line of lines) {
      room(h);
      draw(line, 40, y, size, font, color);
      y -= h;
    }
    y -= gap;
  }
  sheet();
  paragraph(g.edition, 11, regular, muted);
  if (g.rules.aiDraft) paragraph('AI draft · Check the rules before play.', 12, bold);
  chapters.forEach((ch, k) => {
    const rows = steps[k];
    const estimate = ([t, b]) =>
      wrap(t, bold, 12.5).length * 18 + wrap(b, regular, 11.5).length * 16 + 28;
    room(55 + (rows.length ? Math.min(245, estimate(rows[0].text)) : 36));
    y -= 8;
    rule(y + 11);
    y -= 13;
    draw('0' + (k + 1) + '    ' + headings[k], 40, y, 17, bold, green);
    y -= 25;
    if (!rows.length) paragraph('No instructions for this chapter.', 11, regular, muted);
    for (const {
      text: [title, body, ref],
    } of rows) {
      const estimate = wrap(title, bold, 12.5).length * 18 + wrap(body, regular, 11.5).length * 16 + 28;
      room(Math.min(estimate, 245));
      paragraph(title, 12.5, bold, ink, 1, body ? 31 : 0);
      paragraph(body);
      if (ref) paragraph('Rulebook · ' + ref, 9, regular, muted);
      y -= 6;
    }
    if (k === 2 && g.rules.workedExample) {
      paragraph(g.rules.workedExample.title, 12, bold, ink, 4, 30);
      for (const line of g.rules.workedExample.steps) paragraph(line);
    }
  });
  if (g.rules.officialCorrections?.length)
    for (const item of g.rules.officialCorrections) paragraph(item.text, 11, regular, muted);
  if (!g.mine) {
    paragraph(g.rules.sourceNote, 10, regular, muted);
    paragraph(g.rules.source, 10, regular, muted);
  }
  return new Blob([await doc.save()], { type: 'application/pdf' });
}
