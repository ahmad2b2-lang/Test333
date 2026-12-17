// PDF Markup Review — demo document (DUMMY DATA, public site).
// A small pump datasheet kept as structured content, so the AI agent can edit fields
// and the app can rebuild the PDF as the next revision (the "After" copy).
// Used by the app in the browser and by the build script that made demo/Pump_Datasheet_Rev0.pdf.

export const DEMO_SOURCE = {
  docNo: 'DEMO-PMP-DS-001',
  title: 'Seawater Lift Pumps P-101 A/B - Technical Datasheet',
  project: 'Demo Project (dummy data for testing only)',
  rev: '0',
  date: '2026-12-10',
  revisions: [{ rev: '0', date: '2026-12-10', desc: 'Issued for review' }],
  sections: [
    { id: 'scope', heading: '1. Scope', paras: [
      'This datasheet defines the requirements for two seawater lift pumps, P-101 A/B (one duty, one standby), supplying cooling water to the plate heat exchangers.',
      'The vendor shall supply each pump complete with motor, coupling, coupling guard and common baseplate.'] },
    { id: 'data', heading: '2. Operating and design data', table: [
      ['Service', 'Seawater lift'], ['Rated flow', '120 m3/h'], ['Rated head', '85 m'], ['NPSH available', '6.5 m'],
      ['Design pressure', '16'], ['Design temperature', '45 C'], ['Pumped fluid', 'Seawater, 35,000 ppm chlorides']] },
    { id: 'mat', heading: '3. Materials', table: [
      ['Casing', 'Carbon steel'], ['Impeller', 'Stainless steel 316 impeler'], ['Shaft', 'Duplex stainless steel'], ['Baseplate', 'Carbon steel, painted']] },
    { id: 'drv', heading: '4. Driver', table: [
      ['Type', 'Electric motor, TEFC'], ['Rating', '75 kW'], ['Supply', '400 V / 3 ph / 60 Hz']] },
    { id: 'notes', heading: '5. Notes', list: [
      'All dimensions are in mm.', 'Nozzle loads per API 610.', 'Baseplate to be grouted after alignment.'] },
  ],
};

const A4 = [595.28, 841.89], M = 50;

function wrap(text, font, size, width) {
  const out = []; let line = '';
  for (const w of String(text).split(/\s+/)) {
    const t = line ? line + ' ' + w : w;
    if (font.widthOfTextAtSize(t, size) <= width) line = t; else { if (line) out.push(line); line = w; }
  }
  out.push(line); return out;
}

// Returns { bytes, anchors } — anchors[target] = { page, x0, y0, x1, y1 } as fractions of the page (top-left origin).
export async function renderDatasheet(PDFLib, src) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const pdf = await PDFDocument.create();
  pdf.setTitle(src.docNo + ' Rev ' + src.rev);
  const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.1, 0.1, 0.12), mut = rgb(0.42, 0.45, 0.5), line = rgb(0.72, 0.74, 0.78), band = rgb(0.92, 0.94, 0.97);
  const [PW, PH] = A4, anchors = {};
  let page, y, pageNo = 0;
  const mark = (key, x0, yTop, x1, yBot) => { anchors[key] = { page: pageNo, x0: x0 / PW, y0: (PH - yTop) / PH, x1: x1 / PW, y1: (PH - yBot) / PH }; };
  const newPage = () => {
    page = pdf.addPage(A4); pageNo++; y = PH - M;
    // header block
    page.drawRectangle({ x: M, y: y - 62, width: PW - 2 * M, height: 62, borderColor: ink, borderWidth: 1 });
    page.drawText(src.title, { x: M + 10, y: y - 20, size: 12.5, font: bold, color: ink });
    page.drawText(src.project, { x: M + 10, y: y - 37, size: 9, font, color: mut });
    page.drawLine({ start: { x: M, y: y - 44 }, end: { x: PW - M, y: y - 44 }, thickness: 0.8, color: ink });
    const cells = [['Doc No.', src.docNo, 'doc'], ['Rev', src.rev, 'rev'], ['Date', src.date, 'date'], ['Sheet', String(pageNo), 'sheet']];
    const cw = [200, 70, 110, (PW - 2 * M) - 380]; let x = M;
    cells.forEach(([k, v, id], i) => {
      page.drawText(k + ':', { x: x + 8, y: y - 57, size: 8.5, font, color: mut });
      page.drawText(v, { x: x + 10 + font.widthOfTextAtSize(k + ':', 8.5), y: y - 57, size: 9, font: bold, color: ink });
      if (pageNo === 1) mark('tb.' + id, x, y - 44, x + cw[i], y - 62);
      x += cw[i]; if (i < 3) page.drawLine({ start: { x, y: y - 44 }, end: { x, y: y - 62 }, thickness: 0.6, color: ink });
    });
    page.drawText('DEMO - DUMMY DATA', { x: PW - M - bold.widthOfTextAtSize('DEMO - DUMMY DATA', 8), y: y - 37, size: 8, font: bold, color: rgb(0.8, 0.2, 0.2) });
    y -= 84;
  };
  const need = h => { if (y - h < M + 20) newPage(); };
  newPage();
  for (const s of src.sections) {
    need(40);
    page.drawText(s.heading, { x: M, y: y - 12, size: 11.5, font: bold, color: ink }); y -= 22;
    (s.paras || []).forEach((p, i) => {
      const ls = wrap(p, font, 10, PW - 2 * M); need(ls.length * 14 + 6);
      const top = y + 2;
      ls.forEach(l => { page.drawText(l, { x: M, y: y - 10, size: 10, font, color: ink }); y -= 14; });
      mark(s.id + '.p' + i, M - 3, top, PW - M, y - 2); y -= 6;
    });
    if (s.table) {
      const kw = 170, rh = 19;
      s.table.forEach(([k, v], i) => {
        need(rh);
        if (i % 2 === 0) page.drawRectangle({ x: M, y: y - rh, width: PW - 2 * M, height: rh, color: band });
        page.drawText(k, { x: M + 8, y: y - 13, size: 10, font: bold, color: ink });
        page.drawText(v, { x: M + kw + 8, y: y - 13, size: 10, font, color: ink });
        page.drawLine({ start: { x: M, y: y - rh }, end: { x: PW - M, y: y - rh }, thickness: 0.5, color: line });
        mark(s.id + '.' + k, M, y, PW - M, y - rh);
        mark(s.id + '.' + k + '#value', M + kw, y, Math.min(PW - M, M + kw + 16 + font.widthOfTextAtSize(v, 10)), y - rh);
        y -= rh;
      });
      y -= 6;
    }
    (s.list || []).forEach((t, i) => {
      const ls = wrap(t, font, 10, PW - 2 * M - 22); need(ls.length * 14 + 4);
      const top = y + 2;
      page.drawText((i + 1) + '.', { x: M + 4, y: y - 10, size: 10, font, color: ink });
      ls.forEach(l => { page.drawText(l, { x: M + 22, y: y - 10, size: 10, font, color: ink }); y -= 14; });
      mark(s.id + '.n' + i, M + 18, top, M + 28 + font.widthOfTextAtSize(ls[0], 10), y - 2); y -= 4;
    });
    y -= 6;
  }
  // revision table
  need(30 + src.revisions.length * 18);
  page.drawText('Revision history', { x: M, y: y - 12, size: 11.5, font: bold, color: ink }); y -= 22;
  const top = y;
  [['Rev', 'Date', 'Description'], ...src.revisions.map(r => [r.rev, r.date, r.desc])].forEach((r, i) => {
    const f = i ? font : bold;
    page.drawText(r[0], { x: M + 8, y: y - 13, size: 9.5, font: f, color: ink });
    page.drawText(r[1], { x: M + 60, y: y - 13, size: 9.5, font: f, color: ink });
    page.drawText(String(r[2]).slice(0, 80), { x: M + 150, y: y - 13, size: 9.5, font: f, color: ink });
    page.drawLine({ start: { x: M, y: y - 18 }, end: { x: PW - M, y: y - 18 }, thickness: 0.5, color: line });
    y -= 18;
  });
  mark('revisions', M, top, PW - M, y);
  return { bytes: await pdf.save(), anchors };
}

// Field list the AI agent may edit, as "target = value" lines.
export function fieldList(src) {
  const out = [];
  for (const s of src.sections) {
    (s.paras || []).forEach((p, i) => out.push(`${s.id}.p${i} = ${p}`));
    if (s.paras) out.push(`${s.id}.p+ = (add a new paragraph to "${s.heading}")`);
    (s.table || []).forEach(([k, v]) => out.push(`${s.id}.${k} = ${v}`));
    (s.list || []).forEach((t, i) => out.push(`${s.id}.n${i} = ${t}`));
    if (s.list) out.push(`${s.id}.n+ = (add a new note to "${s.heading}")`);
  }
  return out.join('\n');
}

// Apply [{target, value}] edits. Returns { src, applied: [target...] }.
export function applyEdits(src0, edits) {
  const src = JSON.parse(JSON.stringify(src0)), applied = [];
  for (const e of edits || []) {
    const t = String(e.target || ''), v = String(e.value || '').trim(), dot = t.indexOf('.');
    if (dot < 0 || !v) continue;
    const s = src.sections.find(x => x.id === t.slice(0, dot)); if (!s) continue;
    const key = t.slice(dot + 1);
    let m;
    if (key === 'p+' && s.paras) { s.paras.push(v); applied.push(t); }
    else if ((m = key.match(/^p(\d+)$/)) && s.paras && s.paras[+m[1]] != null) { s.paras[+m[1]] = v; applied.push(t); }
    else if (key === 'n+' && s.list) { s.list.push(v); applied.push(t); }
    else if ((m = key.match(/^n(\d+)$/)) && s.list && s.list[+m[1]] != null) { s.list[+m[1]] = v; applied.push(t); }
    else if (s.table) { const row = s.table.find(r => r[0] === key); if (row) { row[1] = v; applied.push(t); } }
  }
  return { src, applied };
}
