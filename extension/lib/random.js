/*
 * Small seedable pseudo-random number generator (mulberry32) with helpers.
 * Works as a plain script (attaches to globalThis.LoremIpsumFiller) and as a
 * CommonJS module for tests.
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  ns.random = factory();
  if (typeof module === 'object' && module.exports) module.exports = ns.random;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /** Turns any string into a 32-bit seed (FNV-1a). */
  function hashSeed(text) {
    var h = 0x811c9dc5;
    var s = String(text);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function randomSeed() {
    var c = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    if (c && typeof c.getRandomValues === 'function') {
      return c.getRandomValues(new Uint32Array(1))[0];
    }
    return Math.floor(Math.random() * 0x100000000) >>> 0;
  }

  /**
   * Creates a generator. Pass a string or number seed for repeatable output,
   * or nothing for a fresh random sequence.
   */
  function create(seed) {
    var state =
      seed === undefined || seed === null || seed === ''
        ? randomSeed()
        : typeof seed === 'number'
          ? seed >>> 0
          : hashSeed(seed);

    function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    /** Integer in [min, max], both inclusive. */
    function int(min, max) {
      if (max < min) {
        var tmp = min;
        min = max;
        max = tmp;
      }
      return min + Math.floor(next() * (max - min + 1));
    }

    function pick(list) {
      return list[Math.floor(next() * list.length)];
    }

    function chance(probability) {
      return next() < probability;
    }

    /** String of `length` decimal digits (may start with 0). */
    function digits(length) {
      var out = '';
      for (var i = 0; i < length; i++) out += String(Math.floor(next() * 10));
      return out;
    }

    function shuffle(list) {
      var copy = list.slice();
      for (var i = copy.length - 1; i > 0; i--) {
        var j = Math.floor(next() * (i + 1));
        var t = copy[i];
        copy[i] = copy[j];
        copy[j] = t;
      }
      return copy;
    }

    return { next: next, int: int, pick: pick, chance: chance, digits: digits, shuffle: shuffle };
  }

  return { create: create, hashSeed: hashSeed };
});
