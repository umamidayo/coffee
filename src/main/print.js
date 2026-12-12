'use strict';
// The print page's choices, turned into what Chromium's PDF writer and the
// printer each expect. (The window part is openPrint in main.js.)

const PAPERS = ['Letter', 'A4', 'Legal', 'A3', 'A5', 'Tabloid'];
const INCHES = { normal: 0.4, narrow: 0.2, none: 0 };

/** "1-3, 5" → [{ from: 1, to: 3 }, { from: 5, to: 5 }]; null when it isn't a list of pages. */
function parseRanges(text) {
  const out = [];
  for (const part of String(text || '').split(',').map((x) => x.trim()).filter(Boolean)) {
    const m = /^(\d{1,5})(?:\s*-\s*(\d{1,5}))?$/.exec(part);
    const from = m && Number(m[1]);
    const to = m && Number(m[2] || m[1]);
    if (!from || to < from) return null;
    out.push({ from, to });
  }
  return out.length ? out : null;
}

/** The page's choices with anything unexpected replaced by the default. */
function clean(o = {}, paper = 'Letter') {
  return {
    dest: String(o.dest || 'pdf'),
    ranges: o.pages === 'some' ? parseRanges(o.range) : [],
    copies: Math.min(99, Math.max(1, Math.floor(Number(o.copies)) || 1)),
    landscape: !!o.landscape,
    gray: !!o.gray,
    paper: PAPERS.includes(o.paper) ? o.paper : paper,
    margins: Object.hasOwn(INCHES, o.margins) ? o.margins : 'normal',
    background: o.background !== false,
    header: !!o.header,
  };
}

const LINE = 'font:8px sans-serif;color:#555;width:100%;padding:0 24px;display:flex;justify-content:space-between;gap:24px';

function pdfOptions(o) {
  const m = INCHES[o.margins];
  // The title and page number need room, even with no margins.
  const edge = o.header ? Math.max(m, 0.4) : m;
  return {
    landscape: o.landscape,
    pageSize: o.paper,
    printBackground: o.background,
    margins: { top: edge, bottom: edge, left: m, right: m },
    pageRanges: o.ranges.map((r) => `${r.from}-${r.to}`).join(', '),
    displayHeaderFooter: o.header,
    headerTemplate: `<div style="${LINE}"><span class="title"></span><span class="date"></span></div>`,
    footerTemplate: `<div style="${LINE}"><span class="url"></span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  };
}

function printerOptions(o, { title, url }) {
  const pt = INCHES[o.margins] * 72;
  return {
    silent: true,
    deviceName: o.dest,
    copies: o.copies,
    color: !o.gray,
    landscape: o.landscape,
    pageSize: o.paper,
    printBackground: o.background,
    margins: o.margins === 'none' ? { marginType: 'none' } : { marginType: 'custom', top: pt, bottom: pt, left: pt, right: pt },
    ...(o.ranges.length ? { pageRanges: o.ranges.map((r) => ({ from: r.from - 1, to: r.to - 1 })) } : {}), // counted from 0
    ...(o.header ? { header: title, footer: url } : {}),
  };
}

/** How many pages a PDF made by Chromium has. */
const countPages = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length;

module.exports = { PAPERS, parseRanges, clean, pdfOptions, printerOptions, countPages };
