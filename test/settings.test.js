'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const settings = require('../extension/lib/settings.js');

test('defaults are valid and complete', () => {
  assert.deepEqual(settings.normalize(undefined), settings.DEFAULTS);
  assert.deepEqual(settings.normalize({}), settings.DEFAULTS);
  assert.equal(settings.DEFAULTS.locale, 'intl');
  assert.equal(settings.DEFAULTS.fillPasswords, false);
  assert.equal(settings.DEFAULTS.checkboxes, 'leave');
});

test('invalid values fall back to defaults', () => {
  const s = settings.normalize({ locale: 'fr', length: 'huge', emailDomain: 'gmail.com', checkboxes: 1, sameData: 'yes', seed: '   ' });
  assert.equal(s.locale, 'intl');
  assert.equal(s.length, 'medium');
  assert.equal(s.emailDomain, 'example.com');
  assert.equal(s.checkboxes, 'leave');
  assert.equal(s.sameData, false);
  assert.equal(s.seed, 'lorem');
});

test('custom counts are clamped and min never exceeds max', () => {
  const s = settings.normalize({ custom: { wordsMin: 50, wordsMax: 3, sentencesMin: -1, sentencesMax: 'x', paragraphs: 99 } });
  assert.deepEqual(s.custom, { wordsMin: 40, wordsMax: 40, sentencesMin: 1, sentencesMax: 5, paragraphs: 10 });
});

test('textOptions uses the preset or the custom values', () => {
  assert.equal(settings.textOptions({ length: 'short' }).paragraphs, 1);
  assert.equal(settings.textOptions({ length: 'long' }).paragraphs, 4);
  const custom = settings.textOptions({ length: 'custom', custom: { paragraphs: 7 }, textLang: 'urdu', startWithLorem: false });
  assert.equal(custom.paragraphs, 7);
  assert.equal(custom.lang, 'urdu');
  assert.equal(custom.startWithLorem, false);
});

test('long seeds are trimmed', () => {
  assert.equal(settings.normalize({ seed: 'x'.repeat(100) }).seed.length, 64);
  assert.equal(settings.normalize({ seed: 123 }).seed, '123');
});
