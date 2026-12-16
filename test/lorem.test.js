'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const random = require('../extension/lib/random.js');
const lorem = require('../extension/lib/lorem.js');

const wordCount = (s) => s.trim().split(/\s+/).length;

test('sentences are capitalised, end with a full stop and respect word counts', () => {
  const r = random.create('s');
  for (let i = 0; i < 50; i++) {
    const s = lorem.sentence(r, { wordsMin: 4, wordsMax: 8 });
    assert.match(s, /^[A-Z][a-z]/);
    assert.ok(s.endsWith('.'));
    assert.ok(wordCount(s) >= 4 && wordCount(s) <= 8, s);
    assert.doesNotMatch(s, /\b(\w+) \1\b/, 'no word twice in a row');
  }
});

test('paragraphs honour the count and sentence range', () => {
  const r = random.create('p');
  const paras = lorem.paragraphs(r, 3, { sentencesMin: 2, sentencesMax: 3 });
  assert.equal(paras.length, 3);
  for (const p of paras) {
    const sentences = p.split(/(?<=\.)\s/);
    assert.ok(sentences.length >= 2 && sentences.length <= 3, p);
  }
});

test('the classic opening is used only when asked, and only once', () => {
  const r = random.create('c');
  const withClassic = lorem.paragraphs(r, 2, { startWithLorem: true });
  assert.ok(withClassic[0].startsWith(lorem.CLASSIC));
  assert.ok(!withClassic[1].startsWith('Lorem ipsum dolor sit amet'));
  const without = lorem.paragraphs(r, 2, { startWithLorem: false });
  assert.ok(!without[0].startsWith(lorem.CLASSIC));
});

test('titles are Title Case without a full stop', () => {
  const t = lorem.title(random.create('t'));
  assert.match(t, /^([A-Z][a-z]+ ?){3,6}$/);
});

test('fit cuts at a word boundary and never exceeds the limit', () => {
  assert.equal(lorem.fit('Lorem ipsum dolor sit amet', 14), 'Lorem ipsum');
  assert.equal(lorem.fit('Lorem ipsum dolor, sit amet', 18), 'Lorem ipsum dolor');
  assert.equal(lorem.fit('Lorem ipsum dolor, sit amet', 17), 'Lorem ipsum dolor');
  assert.equal(lorem.fit('Lorem', 3), 'Lor');
  assert.equal(lorem.fit('short', 50), 'short');
  assert.equal(lorem.fit('anything', 0), '');
});

test('textBetween lands inside min and max', () => {
  const r = random.create('between');
  for (const [min, max] of [[10, 20], [150, 160], [300, 400], [1, 5]]) {
    const text = lorem.textBetween(r, min, max);
    assert.ok(text.length >= min && text.length <= max, `${min}-${max}: ${text.length}`);
  }
});

test('Urdu mode uses Urdu words and the Urdu full stop', () => {
  const r = random.create('u');
  const s = lorem.sentence(r, { lang: 'urdu' });
  assert.ok(s.endsWith('۔'));
  assert.match(s, /^[؀-ۿ\s،]+۔$/);
  const p = lorem.paragraphs(r, 1, { lang: 'urdu', startWithLorem: true })[0];
  assert.ok(!p.includes('Lorem'), 'no Latin opening in Urdu mode');
});
