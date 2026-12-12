'use strict';
// Self-check: files are sorted by their last name ending. Run: node scripts/test-file-types.js
const assert = require('assert');
const { typeOf } = require('../src/main/file-types');

for (const [name, type] of [['a.JPG', 'image'], ['song.mp3', 'music'], ['clip.webm', 'video'], ['bill.pdf', 'document'], ['x.tar.gz', 'archive'],
  ['photo.jpg.exe', 'program'], ['setup.exe', 'program'], ['noending', ''], ['data.constructor', ''], ['', '']]) assert.strictEqual(typeOf(name), type, name);
console.log('file types: ok');
