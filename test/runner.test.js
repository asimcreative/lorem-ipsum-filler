'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const runner = require('../extension/lib/runner.js');

function fakeChrome({ stored = {}, inject } = {}) {
  const calls = { executeScript: [], menus: [], badge: [] };
  const listeners = {};
  const on = (name) => ({ addListener: (fn) => (listeners[name] = fn) });
  const chrome = {
    storage: { sync: { get: async () => stored } },
    scripting: {
      executeScript: async (details) => {
        calls.executeScript.push(details);
        if (inject) return inject(details);
        return details.files ? [] : [{ result: { scope: details.args[0].scope, filled: 3, skipped: 0, items: [] } }];
      }
    },
    contextMenus: {
      removeAll: (cb) => cb(),
      create: (item) => calls.menus.push(item),
      onClicked: on('menu')
    },
    commands: { onCommand: on('command') },
    runtime: { onInstalled: on('installed') },
    tabs: { query: async () => [{ id: 9 }] },
    action: {
      setBadgeBackgroundColor: () => {},
      setBadgeText: (d) => {
        calls.badge.push(d);
        return Promise.resolve();
      },
      setTitle: () => {}
    }
  };
  return { chrome, calls, listeners };
}

test('runInTab injects the libraries, then calls the fill with the stored settings', async () => {
  const { chrome, calls } = fakeChrome({ stored: { settings: { locale: 'pk' } } });
  const result = await runner.runInTab(chrome, 7, { scope: 'page' }, { frameIds: [2] });
  assert.equal(result.filled, 3);
  assert.equal(calls.executeScript.length, 2);
  assert.deepEqual(calls.executeScript[0], { target: { tabId: 7, frameIds: [2] }, files: runner.LIB_FILES });
  assert.deepEqual(calls.executeScript[1].args, [{ scope: 'page' }, { locale: 'pk' }]);
  assert.equal(typeof calls.executeScript[1].func, 'function');
});

test('errors become readable messages', async () => {
  const fail = (message) => fakeChrome({ inject: () => Promise.reject(new Error(message)) }).chrome;
  let r = await runner.runInTab(fail('Cannot access a chrome:// URL'), 1, { scope: 'page' });
  assert.equal(r.error, 'restricted');
  r = await runner.runInTab(fail('The extensions gallery cannot be scripted.'), 1, { scope: 'page' });
  assert.equal(r.error, 'restricted');
  r = await runner.runInTab(fail('Cannot access contents of the page. Extension manifest must request permission to access the respective host.'), 1, { scope: 'page' });
  assert.equal(r.error, 'no-access');
  r = await runner.runInTab(fail('boom'), 1, { scope: 'page' });
  assert.equal(r.error, 'failed');
  assert.ok(r.message);
  const noField = fakeChrome({ inject: (d) => (d.files ? [] : [{ result: { error: 'no-field', filled: 0 } }]) }).chrome;
  r = await runner.runInTab(noField, 1, { scope: 'field' });
  assert.equal(r.message, runner.MESSAGES['no-field']);
});

test('summary text', () => {
  assert.equal(runner.summary({ scope: 'page', filled: 1, skipped: 0, items: [] }), 'Filled 1 field');
  assert.equal(
    runner.summary({
      scope: 'form',
      filled: 5,
      skipped: 2,
      items: [{ status: 'skipped', reason: 'password' }, { status: 'skipped', reason: 'password' }]
    }),
    'Filled 5 fields in this form, skipped 2 (password)'
  );
  assert.equal(runner.summary({ error: 'no-field' }), runner.MESSAGES['no-field']);
});

test('pageEntry is self-contained so Chrome can serialise it', () => {
  const src = runner.pageEntry.toString();
  assert.match(src, /globalThis\.LoremIpsumFiller\.fill\.run\(document, action, settings\)/);
});

function loadBackground(fake) {
  const sandbox = { chrome: fake.chrome, setTimeout: () => 0, console };
  sandbox.globalThis = sandbox;
  sandbox.importScripts = (file) => {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'extension', file), 'utf8'), sandbox);
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'extension', 'background.js'), 'utf8'), sandbox);
  return sandbox;
}

test('service worker creates the right-click menu on install', () => {
  const fake = fakeChrome();
  loadBackground(fake);
  fake.listeners.installed();
  const ids = fake.calls.menus.map((m) => m.id);
  assert.deepEqual(ids, ['field', 'field:auto', 'field:sentence', 'field:paragraph', 'field:name', 'field:email', 'field:phone', 'field:address', 'form', 'page']);
  assert.ok(fake.calls.menus.filter((m) => m.parentId === 'field').every((m) => m.contexts.includes('editable')));
  assert.equal(JSON.stringify(fake.calls.menus.find((m) => m.id === 'page').contexts), '["page","editable"]');
});

test('menu clicks and shortcuts run the matching action in the right frame', async () => {
  const fake = fakeChrome();
  loadBackground(fake);
  fake.listeners.menu({ menuItemId: 'field:email', frameId: 4 }, { id: 11 });
  await new Promise((r) => setImmediate(r));
  let call = fake.calls.executeScript.at(-1);
  assert.equal(JSON.stringify(call.target), JSON.stringify({ tabId: 11, frameIds: [4] }));
  assert.equal(JSON.stringify(call.args[0]), JSON.stringify({ scope: 'field', kind: 'email' }));

  fake.listeners.command('fill-page', { id: 12 });
  await new Promise((r) => setImmediate(r));
  call = fake.calls.executeScript.at(-1);
  assert.equal(JSON.stringify(call.target), JSON.stringify({ tabId: 12 }));
  assert.equal(call.args[0].scope, 'page');
  assert.ok(fake.calls.badge.some((b) => b.tabId === 12 && b.text === '3'));

  const before = fake.calls.executeScript.length;
  fake.listeners.command('unknown', { id: 12 });
  fake.listeners.menu({ menuItemId: 'nope' }, { id: 12 });
  await new Promise((r) => setImmediate(r));
  assert.equal(fake.calls.executeScript.length, before);
});
