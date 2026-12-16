'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const NOW = Date.UTC(2026, 11, 16);

function fixture(name) {
  return fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
}

/** A jsdom document. Pass a full page or just body markup. */
function makeDom(html) {
  const markup = /<html/i.test(html) ? html : `<!doctype html><html><body>${html}</body></html>`;
  return new JSDOM(markup, { url: 'https://example.com/' });
}

module.exports = { NOW, fixture, makeDom };
