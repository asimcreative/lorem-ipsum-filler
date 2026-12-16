'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const detect = require('../extension/lib/detect.js');
const { fixture, makeDom } = require('./helpers.js');

const doc = makeDom(fixture('form.html')).window.document;
const kindOf = (id, options) => {
  const r = detect.classify(doc.getElementById(id), options);
  return r.skip ? 'skip:' + r.skip : r.kind;
};

test('people, contact and company fields', () => {
  assert.equal(kindOf('first'), 'firstName');
  assert.equal(kindOf('last'), 'lastName');
  assert.equal(kindOf('email'), 'email');
  assert.equal(kindOf('outside'), 'email');
  assert.equal(kindOf('phone'), 'phone');
  assert.equal(kindOf('company'), 'company', '"Company name" is a company, not a person');
  assert.equal(kindOf('job'), 'jobTitle');
  assert.equal(kindOf('username'), 'username');
  assert.equal(kindOf('website'), 'website');
});

test('address fields', () => {
  assert.equal(kindOf('address'), 'address');
  assert.equal(kindOf('street'), 'street', 'autocomplete section tokens are ignored');
  assert.equal(kindOf('line2'), 'addressLine2');
  assert.equal(kindOf('city'), 'city');
  assert.equal(kindOf('state'), 'state');
  assert.equal(kindOf('zip'), 'postalCode');
  assert.equal(kindOf('country'), 'country');
});

test('typed inputs keep their type', () => {
  assert.equal(kindOf('age'), 'age');
  assert.equal(kindOf('qty'), 'quantity');
  assert.equal(kindOf('rating'), 'number');
  assert.equal(kindOf('dob'), 'birthdate');
  assert.equal(kindOf('meeting'), 'datetime-local');
  assert.equal(kindOf('start'), 'time');
  assert.equal(kindOf('month'), 'month');
  assert.equal(kindOf('week'), 'week');
  assert.equal(kindOf('color'), 'color');
});

test('text content fields', () => {
  assert.equal(kindOf('title'), 'title');
  assert.equal(kindOf('slug'), 'slug');
  assert.equal(kindOf('bio'), 'paragraphs');
  assert.equal(kindOf('short'), 'paragraphs');
  assert.equal(kindOf('misc'), 'text');
  assert.equal(kindOf('editor'), 'paragraphs');
});

test('fields that must never be filled are skipped with a reason', () => {
  assert.equal(kindOf('pw'), 'skip:password');
  assert.equal(kindOf('pw', { fillPasswords: true }), 'password');
  assert.equal(kindOf('card'), 'skip:payment');
  assert.equal(kindOf('cvv'), 'skip:payment');
  assert.equal(kindOf('otp'), 'skip:one-time code');
  assert.equal(kindOf('dis'), 'skip:disabled');
  assert.equal(kindOf('ro'), 'skip:read-only');
  assert.equal(kindOf('hid'), 'skip:hidden');
  assert.equal(kindOf('honeypot'), 'skip:hidden');
  assert.equal(kindOf('file'), 'skip:file field');
  assert.equal(kindOf('submit2'), 'skip:submit field');
  assert.equal(kindOf('submit'), 'skip:not a form field');
});

test('hint words split camelCase, snake_case and brackets', () => {
  assert.equal(detect.words('billingFirst_name[0]'), 'billing first name 0');
  assert.equal(detect.words('  Post-Code: '), 'post code');
});

test('labels come from <label for>, wrapping labels and aria-labelledby', () => {
  const d = makeDom('<span id="lbl">Your phone</span><input id="a" aria-labelledby="lbl"><label>E-mail <input id="b"></label>').window.document;
  assert.equal(detect.classify(d.getElementById('a')).kind, 'phone');
  assert.equal(detect.classify(d.getElementById('b')).kind, 'email');
  assert.equal(detect.fieldLabel(d.getElementById('a')), 'Your phone');
});

test('a hidden ancestor hides the field', () => {
  const d = makeDom('<div hidden><input id="a" name="city"></div><div style="visibility:hidden"><input id="b"></div>').window.document;
  assert.equal(detect.classify(d.getElementById('a')).skip, 'hidden');
  assert.equal(detect.classify(d.getElementById('b')).skip, 'hidden');
  assert.equal(detect.classify(d.getElementById('a'), { ignoreVisibility: true }).kind, 'city');
});

test('describe reads constraints', () => {
  const field = detect.describe(doc.getElementById('qty'));
  assert.deepEqual(
    { type: field.type, min: field.min, max: field.max, step: field.step, multiline: field.multiline },
    { type: 'number', min: '2', max: '6', step: '2', multiline: false }
  );
  assert.equal(detect.describe(doc.getElementById('username')).maxLength, 12);
  assert.equal(detect.describe(doc.getElementById('bio')).minLength, 200);
  assert.equal(detect.describe(doc.getElementById('editor')).multiline, true);
});
