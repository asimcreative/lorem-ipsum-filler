'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const extDir = path.join(root, 'extension');
const manifest = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'));
const pkg = require('../package.json');
const runner = require('../extension/lib/runner.js');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const read = (rel) => fs.readFileSync(path.join(extDir, rel), 'utf8');

test('manifest is MV3 with exactly four permissions and no host access', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual([...manifest.permissions].sort(), ['activeTab', 'contextMenus', 'scripting', 'storage']);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.optional_permissions, undefined);
  assert.equal(manifest.optional_host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined, 'no always-on content scripts');
  assert.equal(manifest.web_accessible_resources, undefined);
});

test('manifest metadata matches package.json and the changelog', () => {
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.author, 'Muhammad Asim Saleem');
  assert.equal(manifest.homepage_url, 'https://github.com/asimcreative/lorem-ipsum-filler');
  assert.ok(manifest.description.length <= 132, 'Web Store description limit');
  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  assert.ok(changelog.includes(`## ${pkg.version} - `), 'changelog has an entry for this version');
});

test('commands have suggested keys and the documented ones match', () => {
  const keys = Object.fromEntries(Object.entries(manifest.commands).map(([k, v]) => [k, v.suggested_key.default]));
  assert.deepEqual(keys, { 'fill-field': 'Alt+Shift+F', 'fill-form': 'Alt+Shift+U', 'fill-page': 'Alt+Shift+Y' });
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  for (const key of Object.values(keys)) assert.ok(readme.includes(key), `README mentions ${key}`);
});

test('every file the manifest, pages and runner reference exists', () => {
  const files = [
    manifest.background.service_worker,
    manifest.action.default_popup,
    manifest.options_ui.page,
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon),
    ...runner.LIB_FILES
  ];
  for (const file of files) assert.ok(fs.existsSync(path.join(extDir, file)), `missing ${file}`);
  for (const page of ['popup/popup.html', 'options/options.html']) {
    const html = read(page);
    const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]);
    assert.ok(refs.length >= 4);
    for (const ref of refs) assert.ok(fs.existsSync(path.join(extDir, path.dirname(page), ref)), `${page}: missing ${ref}`);
  }
  assert.match(read('background.js'), /importScripts\('lib\/runner\.js'\)/);
});

test('the demo page loads the fill scripts by relative path', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  for (const file of runner.LIB_FILES) assert.ok(scripts.includes('extension/' + file), `index.html loads ${file}`);
  for (const src of scripts) assert.ok(fs.existsSync(path.join(root, src)));
  assert.doesNotMatch(html, /(src|href)="(https?:)?\/\/(?!www\.asimsaleem\.dev|github\.com|asimcreative\.github\.io)/, 'no CDNs or trackers');
  assert.match(html, /<link rel="canonical" href="https:\/\/asimcreative\.github\.io\/lorem-ipsum-filler\/"/);
  assert.match(html, /Built by <a href="https:\/\/www\.asimsaleem\.dev">Asim Saleem<\/a>/);
});

test('popup and options credit the developer', () => {
  for (const page of ['popup/popup.html', 'options/options.html']) {
    assert.match(read(page), /Developed by <a href="https:\/\/www\.asimsaleem\.dev"[^>]*>Asim Saleem<\/a>/, page);
  }
});

test('extension code makes no network requests, loads no remote code and avoids innerHTML', () => {
  const code = walk(extDir).filter((f) => /\.(js|html|css)$/.test(f));
  for (const file of code) {
    const src = fs.readFileSync(file, 'utf8');
    const name = path.relative(extDir, file);
    assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|\beval\s*\(|new Function\b/, name);
    assert.doesNotMatch(src, /<script[^>]+src="https?:|<link[^>]+href="https?:|@import\s+url\(/, name);
    assert.doesNotMatch(src, /\.innerHTML\s*=|insertAdjacentHTML|document\.write/, name);
  }
});
