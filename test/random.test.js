'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const random = require('../extension/lib/random.js');

test('the same seed gives the same sequence', () => {
  const a = random.create('demo');
  const b = random.create('demo');
  const seqA = Array.from({ length: 20 }, () => a.next());
  const seqB = Array.from({ length: 20 }, () => b.next());
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, Array.from({ length: 20 }, random.create('other').next));
});

test('numbers and strings seed differently but deterministically', () => {
  assert.equal(random.create(42).next(), random.create(42).next());
  assert.equal(random.hashSeed('abc'), random.hashSeed('abc'));
  assert.notEqual(random.hashSeed('abc'), random.hashSeed('abd'));
});

test('no seed gives an unpredictable sequence', () => {
  assert.notEqual(random.create().next(), random.create().next());
});

test('int stays within inclusive bounds and reaches both ends', () => {
  const r = random.create('bounds');
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const n = r.int(3, 7);
    assert.ok(n >= 3 && n <= 7);
    seen.add(n);
  }
  assert.deepEqual([...seen].sort(), [3, 4, 5, 6, 7]);
  assert.ok(r.int(9, 2) >= 2, 'swapped bounds still work');
});

test('next is in [0, 1), digits and shuffle behave', () => {
  const r = random.create('x');
  for (let i = 0; i < 200; i++) {
    const v = r.next();
    assert.ok(v >= 0 && v < 1);
  }
  assert.match(r.digits(7), /^\d{7}$/);
  const list = [1, 2, 3, 4, 5];
  const shuffled = r.shuffle(list);
  assert.deepEqual([...shuffled].sort(), list);
  assert.deepEqual(list, [1, 2, 3, 4, 5], 'shuffle does not mutate');
  assert.ok(['a', 'b'].includes(r.pick(['a', 'b'])));
});
