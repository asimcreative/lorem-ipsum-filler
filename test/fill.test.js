'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fill = require('../extension/lib/fill.js');
const { NOW, fixture, makeDom } = require('./helpers.js');

function setup(html = fixture('form.html')) {
  const dom = makeDom(html);
  const { window } = dom;
  const doc = window.document;
  const log = { submitEvents: 0, submitCalls: 0, requestSubmitCalls: 0, keys: 0, buttonClicks: 0 };
  doc.addEventListener('submit', (e) => {
    log.submitEvents++;
    e.preventDefault();
  }, true);
  window.HTMLFormElement.prototype.submit = () => log.submitCalls++;
  window.HTMLFormElement.prototype.requestSubmit = () => log.requestSubmitCalls++;
  doc.addEventListener('keydown', () => log.keys++, true);
  doc.addEventListener('click', (e) => {
    if (e.target.matches('button, [type=submit], [type=button], [type=image]')) log.buttonClicks++;
  }, true);
  return { window, doc, log, $: (id) => doc.getElementById(id) };
}

const PK = { locale: 'pk', sameData: true, seed: 'fill' };

test('fill page: every field gets a sensible value', () => {
  const { $, doc } = setup();
  const result = fill.run(doc, { scope: 'page' }, PK, { now: NOW });
  assert.equal(result.scope, 'page');
  assert.ok(result.filled >= 30, `filled ${result.filled}`);
  assert.match($('email').value, /@example\.com$/);
  assert.match($('phone').value, /^03\d{2} \d{7}$/);
  assert.equal($('first').value + ' ' + $('last').value, doc.querySelector('[name=name]').value, 'one consistent persona');
  assert.equal($('email').value, $('outside').value);
  assert.ok($('address').value.split('\n').length === 3);
  assert.equal($('country').value, 'PK', 'country select matches the persona');
  assert.ok(['Sindh', 'Punjab'].includes($('state').value) || $('state').value !== '');
  assert.match($('zip').value, /^\d{5}$/);
  assert.ok($('username').value.length <= 12);
  assert.ok($('bio').value.length >= 200);
  assert.ok($('short').value.length <= 40);
  assert.match($('code').value, /^[A-Z]{3}-\d{4}$/);
  assert.ok(['2', '4', '6'].includes($('qty').value));
  assert.ok(['10:00', '10:30', '11:00'].includes($('start').value));
  assert.ok($('title').value.length <= 30);
  assert.ok($('editor').querySelectorAll('p').length >= 2, 'contenteditable gets paragraphs');
  assert.ok(!$('editor').textContent.includes('old'));
});

test('fill page leaves protected fields untouched', () => {
  const { $, doc } = setup();
  fill.run(doc, { scope: 'page' }, PK, { now: NOW });
  for (const id of ['pw', 'card', 'cvv', 'otp', 'dis', 'honeypot', 'file']) assert.equal($(id).value, '', id);
  assert.equal($('ro').value, 'keep');
  assert.equal($('hid').value, 't');
  assert.equal($('submit2').value, 'Go');
  assert.equal($('terms').checked, false, 'checkboxes are left alone by default');
});

test('radios: one per empty group by default, existing choices kept', () => {
  const { doc } = setup();
  fill.run(doc, { scope: 'page' }, PK, { now: NOW });
  assert.equal(doc.querySelectorAll('input[name=plan]:checked').length, 1);
  assert.equal(doc.querySelector('input[name=size]:checked').value, 's');
  const second = setup();
  fill.run(second.doc, { scope: 'page' }, { ...PK, radios: 'leave' }, { now: NOW });
  assert.equal(second.doc.querySelectorAll('input[name=plan]:checked').length, 0);
});

test('checkbox options: check all or random', () => {
  const { $, doc } = setup();
  fill.run(doc, { scope: 'page' }, { ...PK, checkboxes: 'check' }, { now: NOW });
  assert.equal($('terms').checked, true);
});

test('NEVER submits: no submit event, no submit()/requestSubmit(), no keys, no button clicks', () => {
  const { doc, log, window } = setup();
  let changes = 0;
  doc.addEventListener('change', () => changes++, true);
  for (const scope of ['page', 'form', 'field']) {
    doc.getElementById('first').focus();
    fill.run(doc, { scope }, { ...PK, checkboxes: 'random', fillPasswords: true }, { now: NOW });
  }
  doc.getElementById('submit').focus();
  fill.run(doc, { scope: 'field', kind: 'paragraph' }, PK, { now: NOW });
  assert.deepEqual(log, { submitEvents: 0, submitCalls: 0, requestSubmitCalls: 0, keys: 0, buttonClicks: 0 });
  assert.ok(changes > 30, 'change events were sent');
  assert.equal(window.location.href, 'https://example.com/');
});

test('the source contains no submit calls', () => {
  const src = require('node:fs').readFileSync(require.resolve('../extension/lib/fill.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.doesNotMatch(src, /\.submit\(|requestSubmit|KeyboardEvent|keydown|keypress/);
});

test('values go through the native setter and fire input + change', () => {
  const { doc, $ } = setup('<input id="a" name="email">');
  const input = $('a');
  let ownSetterCalls = 0;
  const events = [];
  // Mimic a framework that shadows the value property on the element.
  Object.defineProperty(input, 'value', {
    configurable: true,
    get() {
      return Object.getOwnPropertyDescriptor(Object.getPrototypeOf(this), 'value').get.call(this);
    },
    set(v) {
      ownSetterCalls++;
    }
  });
  input.addEventListener('input', (e) => events.push(e.type + ':' + e.bubbles));
  input.addEventListener('change', (e) => events.push(e.type + ':' + e.bubbles));
  input.focus();
  fill.run(doc, { scope: 'field' }, PK, { now: NOW });
  assert.match(input.value, /@example\.com$/);
  assert.equal(ownSetterCalls, 0);
  assert.deepEqual(events, ['input:true', 'change:true']);
});

test('fill field uses the focused element and the chosen kind', () => {
  const { doc, $ } = setup();
  $('misc').focus();
  let r = fill.run(doc, { scope: 'field', kind: 'email' }, PK, { now: NOW });
  assert.equal(r.filled, 1);
  assert.match($('misc').value, /@example\.com$/);
  r = fill.run(doc, { scope: 'field', kind: 'phone' }, { locale: 'intl', sameData: true, seed: 'z' }, { now: NOW });
  assert.match($('misc').value, /^(\(\d{3}\) 555-01\d{2}|07700 900\d{3})$/);
  fill.run(doc, { scope: 'field', kind: 'sentence' }, PK, { now: NOW });
  assert.match($('misc').value, /^[A-Z].+\.$/);
  $('bio').focus();
  fill.run(doc, { scope: 'field', kind: 'address' }, PK, { now: NOW });
  assert.equal($('bio').value.split('\n').length, 3);
  $('age').focus();
  fill.run(doc, { scope: 'field', kind: 'email' }, PK, { now: NOW });
  assert.match($('age').value, /^\d+$/, 'typed inputs keep their own format');
  assert.equal($('first').value, '', 'other fields untouched');
});

test('fill field without focus reports an error', () => {
  const { doc } = setup();
  assert.equal(fill.run(doc, { scope: 'field' }, PK).error, 'no-field');
  doc.getElementById('pw').focus();
  assert.equal(fill.run(doc, { scope: 'field' }, PK).error, 'not-fillable');
});

test('fill form only touches the focused field\'s form and its form="" controls', () => {
  const { doc, $ } = setup();
  $('first').focus();
  const r = fill.run(doc, { scope: 'form' }, PK, { now: NOW });
  assert.equal(r.scope, 'form');
  assert.notEqual($('first').value, '');
  assert.notEqual($('outside').value, '');
  assert.equal($('other-name').value, '', 'second form untouched');
});

test('fill form works when a field of the form is named "id"', () => {
  const { doc, $ } = setup('<form id="edit"><input type="hidden" name="id" value="7"><input id="city" name="city"></form><input id="out" name="email" form="edit">');
  // Browsers return the field named "id" for form.id; jsdom does not, so imitate it.
  Object.defineProperty(doc.forms[0], 'id', { value: doc.querySelector('[name=id]') });
  $('city').focus();
  const result = fill.run(doc, { scope: 'form' }, PK, { now: NOW });
  assert.notEqual($('city').value, '');
  assert.match($('out').value, /@example\.com$/, 'form="edit" controls are still found');
  assert.equal(doc.querySelector('[name=id]').value, '7');
  assert.equal(result.scope, 'form');
});

test('fill form without a focused field falls back to the page when there are several forms', () => {
  const { doc, $ } = setup();
  const r = fill.run(doc, { scope: 'form' }, PK, { now: NOW });
  assert.equal(r.scope, 'page');
  assert.notEqual($('other-name').value, '');
});

test('skipFilled keeps existing values', () => {
  const { doc, $ } = setup();
  $('first').value = 'Existing';
  fill.run(doc, { scope: 'page' }, { ...PK, skipFilled: true }, { now: NOW });
  assert.equal($('first').value, 'Existing');
  assert.notEqual($('last').value, '');
});

test('selects skip placeholders and disabled options', () => {
  const { doc, $ } = setup('<select id="s"><option value="">-- Select --</option><option disabled>Off</option><option value="x">X</option></select>');
  for (let i = 0; i < 5; i++) {
    fill.run(doc, { scope: 'page' }, {}, { now: NOW });
    assert.equal($('s').value, 'x');
  }
});

test('placeholder options with a value and leading punctuation are never chosen', () => {
  for (const text of ['-- Select city --', '- Choose -', '---', '—', '[Select]', '(none)', '… please select']) {
    const { doc, $ } = setup(`<select id="s"><option value="0">${text}</option><option value="x">Karachi</option></select>`);
    for (let i = 0; i < 6; i++) {
      fill.run(doc, { scope: 'page' }, {}, { now: NOW });
      assert.equal($('s').value, 'x', text);
    }
  }
});

test('indented child options such as "--Phones" are real choices', () => {
  const { doc, $ } = setup('<select id="s"><option value="0">Select</option><option value="1">--Phones</option><option value="2">— موبائل</option></select>');
  const chosen = new Set();
  for (let i = 0; i < 40; i++) {
    fill.run(doc, { scope: 'page' }, {}, { now: NOW });
    chosen.add($('s').value);
  }
  assert.deepEqual([...chosen].sort(), ['1', '2']);
});

test('fields inside open shadow roots and focused inside a shadow root', () => {
  const { doc, window } = setup('<div id="host"></div>');
  const shadow = doc.getElementById('host').attachShadow({ mode: 'open' });
  shadow.innerHTML = '<input id="inner" name="city">';
  fill.run(doc, { scope: 'page' }, PK, { now: NOW });
  const inner = shadow.getElementById('inner');
  assert.notEqual(inner.value, '');
  inner.value = '';
  inner.focus();
  assert.equal(fill.activeField(doc), inner);
  fill.run(doc, { scope: 'field' }, PK, { now: NOW });
  assert.notEqual(inner.value, '');
  assert.ok(window);
});

test('Urdu text sets dir=auto on fields that have no direction', () => {
  const { doc, $ } = setup('<textarea id="t"></textarea><textarea id="u" dir="ltr"></textarea>');
  fill.run(doc, { scope: 'page' }, { textLang: 'urdu' }, { now: NOW });
  assert.equal($('t').getAttribute('dir'), 'auto');
  assert.equal($('u').getAttribute('dir'), 'ltr');
  assert.match($('t').value, /[؀-ۿ]/);
});

test('a click inside a rich text editor fills the whole editing host', () => {
  const { doc, $ } = setup('<div id="ed" contenteditable="true"><p id="p" tabindex="-1">old</p></div>');
  $('ed').focus();
  fill.run(doc, { scope: 'field', kind: 'sentence' }, PK, { now: NOW });
  assert.match($('ed').textContent, /\.$/);
  assert.equal(fill.collect(doc).length, 1, 'nested editable nodes are not separate fields');
});
