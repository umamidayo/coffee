'use strict';
// node scripts/test-print.js
const assert = require('assert');
const print = require('../src/main/print');

assert.deepStrictEqual(print.parseRanges('1-3, 5'), [{ from: 1, to: 3 }, { from: 5, to: 5 }]);
for (const bad of ['', 'abc', '3-1', '0', '1-', '1;2']) assert.strictEqual(print.parseRanges(bad), null, bad);

const o = print.clean({ dest: 'Office', pages: 'some', range: '2-3', copies: '500', paper: 'nope', margins: 'toString' }, 'A4');
assert.strictEqual(o.copies, 99);
assert.strictEqual(o.paper, 'A4');
assert.strictEqual(o.margins, 'normal');
assert.strictEqual(print.pdfOptions(o).pageRanges, '2-3');
assert.deepStrictEqual(print.printerOptions(o, {}).pageRanges, [{ from: 1, to: 2 }]);
assert.strictEqual(print.clean({ pages: 'some', range: 'x' }).ranges, null);
assert.strictEqual(print.pdfOptions(print.clean({})).pageRanges, '');
assert.strictEqual(print.countPages(Buffer.from('/Type /Pages /Type /Page\n/Type /Page ')), 2);
console.log('print: ok');
