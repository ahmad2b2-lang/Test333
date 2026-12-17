// PDF Markup Review — demo presentation (DUMMY DATA, public site).
// A 5-slide business deck kept as structured content. Rev 0 is drawn in a deliberately messy style;
// the AI agent returns redesigned slides (diagrams and charts) and the app draws them in a clean
// corporate style as the next revision (the "After" copy).

export const DEMO_DECK = {
  company: 'Green Valley Agri Supplies',
  deckTitle: 'Q3 2026 Business Review',
  rev: '0',
  date: '2026-12-10',
  theme: 'messy',
  slides: [
    { layout: 'title', title: 'Q3 2026 business review for the management team of green valley agri supplies',
      subtitle: 'This presentation covers how we work, our sales numbers for the year so far, where we stand in the market against the competition and what we plan to do in 2027 so please read all of it carefully before the meeting.',
      lines: ['Prepared by: Sales & Operations', 'Date: 10/12/2026', 'CONFIDENTIAL!!!', 'Version: final_v2_FINAL (2)'] },
    { layout: 'text', title: 'How we fulfil customer orders',
      paras: ['When a customer places an order, either through the website or by calling the shop, the sales team first checks the stock in the warehouse system and confirms that the items are available. The order is then passed to the warehouse, where the items are picked and packed carefully. After packing, the logistics team books the delivery truck and plans the route, and the goods are delivered to the customer site, usually within 2 to 3 days. Finally, the accounts team issues the invoice, follows up the payment and asks the customer for feedback so we can improve next time.'] },
    { layout: 'table', title: 'Sales by quarter (SAR)',
      columns: ['Region', 'Q1', 'Q2', 'Q3', 'Q4 (forecast)'],
      rows: [['Riyadh', '410000', '380000', '520000', '470000'], ['Jeddah', '260000', '300000', '340000', '330000'],
        ['Dammam', '150000', '170000', '210000', '190000'], ['TOTAL', '820000', '850000', '1070000', '990000']] },
    { layout: 'bullets', title: 'Market share in the region',
      bullets: ['Green Valley Agri Supplies currently has about 34% of the regional market for agricultural hardware and tools.',
        'Competitor A is the second biggest with roughly 27% of the market.',
        'Competitor B holds around 18% of the market.',
        'All the other smaller shops together make up the remaining 21%.'] },
    { layout: 'bullets', title: 'Plan for 2027',
      bullets: ['In February 2027 we will open our second branch in Riyadh (north side) to serve the new farms there.',
        'The online store should launch in Q2 2027, maybe April, but this still depends on the marketing team.',
        'In June 2027 we will add a new product line of drip irrigation kits for small farms.',
        'By the end of 2027 (Q4) the target is to reach SAR 1.2 million of sales every quarter.'] },
  ],
};

const W = 960, H = 540;
const hex = (rgb, h) => { h = h.replace('#', ''); return rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255); };
const fmt = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });

function wrap(text, font, size, width) {
  const out = []; let line = '';
  for (const w of String(text ?? '').split(/\s+/).filter(Boolean)) {
    const t = line ? line + ' ' + w : w;
    if (font.widthOfTextAtSize(t, size) <= width || !line) line = t; else { out.push(line); line = w; }
  }
  if (line) out.push(line);
  return out;
}

// Returns { bytes, anchors }. anchors['s1.title'] etc = { page, x0, y0, x1, y1 } as fractions (top-left origin).
export async function renderDeck(PDFLib, deck) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const pdf = await PDFDocument.create();
  pdf.setTitle(deck.deckTitle + ' - Rev ' + deck.rev);
  const F = {
    h: await pdf.embedFont(StandardFonts.Helvetica), hb: await pdf.embedFont(StandardFonts.HelveticaBold),
    t: await pdf.embedFont(StandardFonts.TimesRoman), tb: await pdf.embedFont(StandardFonts.TimesRomanBold),
    c: await pdf.embedFont(StandardFonts.Courier), cb: await pdf.embedFont(StandardFonts.CourierBold),
  };
  const C = n => hex(rgb, n);
  const anchors = {};
  const total = deck.slides.length;
  deck.slides.forEach((s, i) => {
    const pg = pdf.addPage([W, H]), n = i + 1;
    const mark = (key, x0, y0, x1, y1) => { anchors[`s${n}.${key}`] = { page: n, x0: x0 / W, y0: y0 / H, x1: x1 / W, y1: y1 / H }; };
    // drawing helpers in top-left coordinates
    const rect = (x, y, w, h, o) => pg.drawRectangle({ x, y: H - y - h, width: w, height: h, ...o });
    const text = (t, x, y, size, font, color) => pg.drawText(String(t), { x, y: H - y, size, font, color: C(color) });
    const path = (d, o) => pg.drawSvgPath(d, { x: 0, y: H, ...o });
    const line = (x0, y0, x1, y1, th, col) => pg.drawLine({ start: { x: x0, y: H - y0 }, end: { x: x1, y: H - y1 }, thickness: th, color: C(col) });
    mark('slide', 0, 0, W, H);
    if (deck.theme === 'clean') drawClean(); else drawMessy();

    function drawMessy() {
      rect(0, 0, W, H, { color: C('#fff3a0') });
      const title = String(s.title || '').toUpperCase();
      const tf = F.tb, ts = s.layout === 'title' ? 30 : 26;
      const tl = wrap(title, tf, ts, 860);
      let y = s.layout === 'title' ? 120 : 62;
      tl.forEach(l => { const w = tf.widthOfTextAtSize(l, ts); const x = (W - w) / 2; text(l, x, y, ts, tf, '#d01818'); line(x, y + 4, x + w, y + 4, 2, '#d01818'); y += ts + 8; });
      mark('title', 40, (s.layout === 'title' ? 120 : 62) - ts, W - 40, y - ts + 8);
      const top = y + 6;
      if (s.layout === 'title') {
        wrap(s.subtitle, F.c, 13, 820).forEach(l => { text(l, 70, y + 14, 13, F.c, '#1d3fd1'); y += 17; });
        y += 18;
        const cols = ['#0a8a2a', '#7b1fa2', '#ff0000', '#333333'];
        (s.lines || []).forEach((l, k) => { const sz = k === 2 ? 22 : 15; const f = k === 2 ? F.hb : F.t; text(l, 70 + (k % 2) * 380, y + sz, sz, f, cols[k % 4]); mark('l' + k, 66 + (k % 2) * 380, y - 2, 74 + (k % 2) * 380 + f.widthOfTextAtSize(l, sz), y + sz + 6); if (k % 2) y += 34; });
        if ((s.lines || []).length % 2) y += 34;
      } else if (s.layout === 'text') {
        (s.paras || []).forEach(p => { wrap(p, F.t, 17, 860).forEach(l => { text(l, 50, y + 20, 17, F.t, '#222222'); y += 23; }); y += 10; });
      } else if (s.layout === 'table') {
        const cols = s.columns || [], rows = s.rows || [], x0 = 60, cw = (W - 120) / Math.max(1, cols.length), rh = 46;
        y += 18;
        rect(x0, y, cw * cols.length, rh, { color: C('#1f4fff') });
        cols.forEach((c, k) => text(c, x0 + 8 + k * cw, y + 29, 15, F.cb, '#ffffff'));
        rows.forEach((r, j) => { const yy = y + rh * (j + 1); r.forEach((v, k) => text(v, x0 + 8 + k * cw, yy + 29, 16, j === rows.length - 1 ? F.cb : F.c, j === rows.length - 1 ? '#d01818' : '#000000')); });
        for (let j = 0; j <= rows.length + 1; j++) line(x0, y + j * rh, x0 + cw * cols.length, y + j * rh, 2.5, '#000000');
        for (let k = 0; k <= cols.length; k++) line(x0 + k * cw, y, x0 + k * cw, y + rh * (rows.length + 1), 2.5, '#000000');
        y += rh * (rows.length + 1);
      } else {
        const cols = ['#000000', '#1d3fd1', '#0a8a2a', '#7b1fa2', '#c2410c'];
        (s.bullets || []).forEach((b, k) => {
          const t0 = y;
          wrap('* ' + b, F.c, 16, 850).forEach(l => { text(l, 55, y + 20, 16, F.c, cols[k % cols.length]); y += 21; });
          mark('b' + k, 50, t0 + 2, W - 50, y + 6); y += 14;
        });
      }
      mark('content', 40, top, W - 40, Math.min(H - 30, y + 10));
      text('Click to add notes', W - 170, H - 14, 10, F.t, '#9a9a9a');
      text(`slide ${n}`, 12, H - 12, 9, F.c, '#555555');
    }

    function drawClean() {
      const NAVY = '#1b2a4a', TEAL = '#0e9aa7', GRAY = '#6b7686', LIGHT = '#eef3f8';
      const footer = (dark) => {
        text(`${deck.company}  |  ${deck.deckTitle}`, 48, H - 22, 9, F.h, dark ? '#9fb3c8' : GRAY);
        const r = `${n} / ${total}   Rev ${deck.rev}`; text(r, W - 48 - F.h.widthOfTextAtSize(r, 9), H - 22, 9, F.h, dark ? '#9fb3c8' : GRAY);
      };
      if (s.layout === 'title') {
        rect(0, 0, W, H, { color: C(NAVY) });
        rect(0, 0, 14, H, { color: C(TEAL) });
        rect(64, 168, 70, 5, { color: C(TEAL) });
        let y = 230;
        const tl = wrap(s.title, F.hb, 40, 760);
        tl.forEach(l => { text(l, 64, y, 40, F.hb, '#ffffff'); y += 48; });
        mark('title', 60, 190, 830, y - 30);
        y += 6;
        wrap(s.subtitle, F.h, 18, 760).forEach(l => { text(l, 64, y, 18, F.h, '#bfe3e6'); y += 24; });
        if (s.note) text(s.note, 64, y + 26, 12, F.h, '#9fb3c8');
        mark('content', 60, 190, 830, y + 34);
        footer(true);
        return;
      }
      rect(0, 0, W, H, { color: C('#ffffff') });
      const tl = wrap(s.title, F.hb, 26, 860);
      let ty = 64; tl.forEach(l => { text(l, 48, ty, 26, F.hb, NAVY); ty += 32; });
      rect(48, ty - 18, 60, 4, { color: C(TEAL) });
      mark('title', 44, 34, 900, ty - 12);
      const top = ty + 6;
      let bottom = top;
      if (s.layout === 'process') {
        const st = (s.steps || []).slice(0, 6), k = Math.max(1, st.length), gap = 6, w = (W - 96 - gap * (k - 1)) / k, h = 110, y = 205;
        st.forEach((p, i2) => {
          const x = 48 + i2 * (w + gap), notch = 20;
          const d = i2 === 0 ? `M${x} ${y} L${x + w - notch} ${y} L${x + w} ${y + h / 2} L${x + w - notch} ${y + h} L${x} ${y + h} Z`
            : `M${x} ${y} L${x + w - notch} ${y} L${x + w} ${y + h / 2} L${x + w - notch} ${y + h} L${x} ${y + h} L${x + notch} ${y + h / 2} Z`;
          const t = k > 1 ? i2 / (k - 1) : 0;
          const col = rgb(0.106 + (0.055 - 0.106) * t, 0.165 + (0.604 - 0.165) * t, 0.29 + (0.655 - 0.29) * t);
          path(d, { color: col });
          text(String(i2 + 1).padStart(2, '0'), x + (i2 ? notch + 4 : 14), y + 20, 10, F.hb, '#cfe9ec');
          const ls = wrap(p.label, F.hb, 14, w - notch * 2 - 6);
          let ly = y + h / 2 - (ls.length - 1) * 8 + 5;
          ls.forEach(l => { const lw = F.hb.widthOfTextAtSize(l, 14); text(l, x + (w - lw) / 2 + (i2 ? notch / 4 : -notch / 4), ly, 14, F.hb, '#ffffff'); ly += 16; });
          let dy = y + h + 26;
          wrap(p.detail, F.h, 12, w - 10).forEach(l => { const lw = F.h.widthOfTextAtSize(l, 12); text(l, x + (w - lw) / 2, dy, 12, F.h, GRAY); dy += 15; });
          bottom = Math.max(bottom, dy);
        });
      } else if (s.layout === 'bar') {
        const ser = (s.series || []).slice(0, 8), vals = ser.map(v => Number(v.value) || 0), max = Math.max(1, ...vals);
        const step = Math.pow(10, Math.floor(Math.log10(max))), top2 = Math.ceil(max / step * 1.15) * step;
        const x0 = 96, x1 = 600, y0 = 150, y1 = 430, slot = (x1 - x0) / Math.max(1, ser.length), bw = slot * 0.56;
        if (s.unit) text(s.unit, x0 - 48, y0 - 16, 10, F.h, GRAY);
        for (let g = 0; g <= 4; g++) { const gy = y1 - (y1 - y0) * g / 4; line(x0, gy, x1, gy, g ? 0.5 : 1.2, g ? '#dde3ea' : '#9aa6b2'); const lab = fmt(top2 * g / 4); text(lab, x0 - 10 - F.h.widthOfTextAtSize(lab, 9), gy + 3, 9, F.h, GRAY); }
        const best = vals.indexOf(Math.max(...vals));
        ser.forEach((v, i2) => {
          const hi = v.highlight === true || (!ser.some(z => z.highlight) && i2 === best);
          const bh = (y1 - y0) * (Number(v.value) || 0) / top2, bx = x0 + slot * i2 + (slot - bw) / 2;
          rect(bx, y1 - bh, bw, bh, { color: C(hi ? TEAL : '#b8c7da') });
          const vl = fmt(v.value); text(vl, bx + (bw - F.hb.widthOfTextAtSize(vl, 13)) / 2, y1 - bh - 8, 13, F.hb, hi ? TEAL : NAVY);
          const cl = String(v.label); text(cl, bx + (bw - F.h.widthOfTextAtSize(cl, 12)) / 2, y1 + 20, 12, F.h, NAVY);
        });
        bottom = y1 + 30;
        takeaway(s.takeaway, 640, 170, 272, 230);
      } else if (s.layout === 'donut') {
        const sl = (s.slices || []).slice(0, 6), tot = sl.reduce((a, b) => a + (Number(b.value) || 0), 0) || 1;
        const cols = [TEAL, NAVY, '#7f93ad', '#c9d4e1', '#f2a541', '#5b7fa6'];
        const cx = 270, cy = 300, r = 125, ri = 72; let a = -Math.PI / 2;
        sl.forEach((p, i2) => {
          const v = (Number(p.value) || 0) / tot, a2 = a + v * Math.PI * 2, lg = v > 0.5 ? 1 : 0;
          const P = (rr, aa) => `${(cx + rr * Math.cos(aa)).toFixed(2)} ${(cy + rr * Math.sin(aa)).toFixed(2)}`;
          if (v > 0) path(`M${P(r, a)} A${r} ${r} 0 ${lg} 1 ${P(r, a2 - 0.0001)} L${P(ri, a2 - 0.0001)} A${ri} ${ri} 0 ${lg} 0 ${P(ri, a)} Z`, { color: C(cols[i2 % cols.length]), borderColor: C('#ffffff'), borderWidth: 2 });
          a = a2;
        });
        if (sl[0]) { const big = Math.round((Number(sl[0].value) || 0) / tot * 100) + '%'; text(big, cx - F.hb.widthOfTextAtSize(big, 30) / 2, cy + 6, 30, F.hb, NAVY); const lb = String(sl[0].label).slice(0, 18); text(lb, cx - F.h.widthOfTextAtSize(lb, 10) / 2, cy + 24, 10, F.h, GRAY); }
        let ly = 190;
        sl.forEach((p, i2) => { rect(480, ly - 12, 14, 14, { color: C(cols[i2 % cols.length]) }); text(p.label, 504, ly, 14, i2 ? F.h : F.hb, NAVY); const pc = Math.round((Number(p.value) || 0) / tot * 100) + '%'; text(pc, 720, ly, 14, F.hb, i2 ? GRAY : TEAL); ly += 32; });
        bottom = Math.max(cy + r + 10, ly);
        if (s.takeaway) takeaway(s.takeaway, 480, ly + 10, 432, 90, true);
      } else if (s.layout === 'timeline') {
        const it = (s.items || []).slice(0, 6), k = Math.max(1, it.length), x0 = 110, x1 = W - 110, ly = 290;
        line(x0 - 40, ly, x1 + 40, ly, 3, '#c9d4e1');
        it.forEach((p, i2) => {
          const x = k > 1 ? x0 + (x1 - x0) * i2 / (k - 1) : W / 2, tbc = p.tbc === true;
          pg.drawCircle({ x, y: H - ly, size: 13, color: C(tbc ? '#ffffff' : TEAL), borderColor: C(tbc ? '#f2a541' : '#ffffff'), borderWidth: 3 });
          const d = String(p.date); text(d, x - F.hb.widthOfTextAtSize(d, 15) / 2, ly - 30, 15, F.hb, tbc ? '#c77d12' : TEAL);
          if (tbc) { const tb = 'to be confirmed'; text(tb, x - F.h.widthOfTextAtSize(tb, 9) / 2, ly - 50, 9, F.h, '#c77d12'); }
          let yy = ly + 36; wrap(p.label, F.h, 12, (x1 - x0) / k + 30).forEach(l => { text(l, x - F.h.widthOfTextAtSize(l, 12) / 2, yy, 12, F.h, NAVY); yy += 15; });
          bottom = Math.max(bottom, yy);
        });
      } else if (s.layout === 'kpis') {
        const cs = (s.cards || []).slice(0, 4), k = Math.max(1, cs.length), gap = 18, w = (W - 96 - gap * (k - 1)) / k;
        cs.forEach((c2, i2) => { const x = 48 + i2 * (w + gap); rect(x, 180, w, 170, { color: C(LIGHT) }); rect(x, 180, 5, 170, { color: C(TEAL) });
          text(c2.value, x + 22, 260, 34, F.hb, NAVY); let yy = 290; wrap(c2.label, F.h, 13, w - 40).forEach(l => { text(l, x + 22, yy, 13, F.h, GRAY); yy += 16; }); });
        bottom = 360;
      } else if (s.layout === 'table') {
        const cols = s.columns || [], rows = s.rows || [], x0 = 60, cw = (W - 120) / Math.max(1, cols.length), rh = 40; let y = top + 20;
        cols.forEach((c2, k) => text(c2, x0 + 10 + k * cw, y + 24, 13, F.hb, NAVY)); line(x0, y + rh, W - 60, y + rh, 2, TEAL);
        rows.forEach((r, j) => { const yy = y + rh * (j + 1); if (j % 2) rect(x0, yy, W - 120, rh, { color: C(LIGHT) }); r.forEach((v, k) => text(isNaN(+v) ? v : fmt(v), x0 + 10 + k * cw, yy + 25, 13, F.h, NAVY)); });
        bottom = y + rh * (rows.length + 1);
      } else if (s.layout === 'text') {
        let y = top + 20; (s.paras || []).forEach(p => { wrap(p, F.h, 16, 820).forEach(l => { text(l, 48, y, 16, F.h, NAVY); y += 23; }); y += 10; }); bottom = y;
      } else {
        let y = top + 30;
        (s.bullets || []).slice(0, 6).forEach(b => { rect(50, y - 11, 9, 9, { color: C(TEAL) }); wrap(b, F.h, 18, 800).forEach(l => { text(l, 74, y, 18, F.h, NAVY); y += 25; }); y += 14; });
        bottom = y;
      }
      mark('content', 40, top, W - 40, Math.min(H - 34, bottom + 10));
      footer(false);
      function takeaway(t, x, y, w, h, small) {
        if (!t) return;
        rect(x, y, w, h, { color: C(LIGHT) }); rect(x, y, 5, h, { color: C(TEAL) });
        text('KEY TAKEAWAY', x + 20, y + 26, 10, F.hb, TEAL);
        let yy = y + 52; wrap(t, F.hb, small ? 14 : 17, w - 40).forEach(l => { text(l, x + 20, yy, small ? 14 : 17, F.hb, NAVY); yy += small ? 18 : 22; });
      }
    }
  });
  return { bytes: await pdf.save(), anchors };
}

// The layouts the agent may use when it redesigns a slide.
const LAYOUTS = ['title', 'process', 'bar', 'donut', 'timeline', 'kpis', 'bullets', 'text', 'table'];
const str = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = v => { const x = Number(String(v).replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; };
export function cleanSlide(s, old) {
  if (!s || !LAYOUTS.includes(s.layout)) return old;
  const o = { layout: s.layout, title: str(s.title || old.title, 90) };
  if (s.layout === 'title') { o.subtitle = str(s.subtitle, 140); if (s.note) o.note = str(s.note, 100); }
  if (s.layout === 'process') o.steps = (s.steps || []).slice(0, 6).map(p => ({ label: str(p.label, 40), detail: str(p.detail, 90) }));
  if (s.layout === 'bar') { o.unit = str(s.unit, 40); o.takeaway = str(s.takeaway, 140); o.series = (s.series || []).slice(0, 8).map(p => ({ label: str(p.label, 20), value: num(p.value), highlight: p.highlight === true })); }
  if (s.layout === 'donut') { o.takeaway = str(s.takeaway, 140); o.slices = (s.slices || []).slice(0, 6).map(p => ({ label: str(p.label, 30), value: num(p.value) })); }
  if (s.layout === 'timeline') o.items = (s.items || []).slice(0, 6).map(p => ({ date: str(p.date, 20), label: str(p.label, 80), tbc: p.tbc === true }));
  if (s.layout === 'kpis') o.cards = (s.cards || []).slice(0, 4).map(p => ({ value: str(p.value, 14), label: str(p.label, 60) }));
  if (s.layout === 'bullets') o.bullets = (s.bullets || []).slice(0, 6).map(b => str(b, 120));
  if (s.layout === 'text') o.paras = (s.paras || []).slice(0, 4).map(b => str(b, 700));
  if (s.layout === 'table') { o.columns = (s.columns || []).slice(0, 7).map(c => str(c, 20)); o.rows = (s.rows || []).slice(0, 10).map(r => (r || []).slice(0, 7).map(c => str(c, 20))); }
  return o;
}
// Apply the agent's redesigned slides. Returns { deck, changed: [slide numbers] }.
export function applySlides(deck0, slides, corporate) {
  const deck = JSON.parse(JSON.stringify(deck0)), changed = [];
  for (const s of slides || []) {
    const i = Number(s.slide) - 1;
    if (!(i >= 0 && i < deck.slides.length)) continue;
    const c = cleanSlide(s, deck.slides[i]);
    if (c !== deck.slides[i]) { deck.slides[i] = c; changed.push(i + 1); }
  }
  if (corporate || changed.length) deck.theme = 'clean';
  return { deck, changed };
}
// The deck as text for the agent.
export function deckForAgent(deck) {
  return JSON.stringify({ company: deck.company, deck: deck.deckTitle, slides: deck.slides.map((s, i) => ({ slide: i + 1, ...s })) });
}
