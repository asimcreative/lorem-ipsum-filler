/*
 * Settings: defaults, validation and the text length presets.
 * Stored in chrome.storage.sync under the "settings" key.
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  ns.settings = factory();
  if (typeof module === 'object' && module.exports) module.exports = ns.settings;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PRESETS = {
    short: { wordsMin: 4, wordsMax: 8, sentencesMin: 1, sentencesMax: 2, paragraphs: 1 },
    medium: { wordsMin: 6, wordsMax: 12, sentencesMin: 3, sentencesMax: 5, paragraphs: 2 },
    long: { wordsMin: 8, wordsMax: 16, sentencesMin: 5, sentencesMax: 8, paragraphs: 4 }
  };

  var DEFAULTS = {
    locale: 'intl', // 'intl' | 'pk'
    textLang: 'latin', // 'latin' | 'urdu'
    length: 'medium', // 'short' | 'medium' | 'long' | 'custom'
    custom: { wordsMin: 6, wordsMax: 12, sentencesMin: 3, sentencesMax: 5, paragraphs: 2 },
    startWithLorem: true,
    emailDomain: 'example.com', // example.com | example.org | example.net
    phoneFormat: 'local', // 'local' | 'international'
    checkboxes: 'leave', // 'leave' | 'check' | 'random'
    radios: 'pick', // 'pick' (one per group when none is chosen) | 'leave'
    selects: true,
    skipFilled: false,
    fillPasswords: false,
    sameData: false,
    seed: 'lorem'
  };

  var LIMITS = {
    wordsMin: [1, 40],
    wordsMax: [1, 40],
    sentencesMin: [1, 20],
    sentencesMax: [1, 20],
    paragraphs: [1, 10]
  };

  function oneOf(value, allowed, fallback) {
    return allowed.indexOf(value) !== -1 ? value : fallback;
  }

  function bool(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
  }

  function clampInt(value, range, fallback) {
    var n = Math.round(Number(value));
    if (!isFinite(n)) return fallback;
    return Math.min(range[1], Math.max(range[0], n));
  }

  /** Returns a complete, valid settings object from anything stored. */
  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var d = DEFAULTS;
    var c = raw.custom && typeof raw.custom === 'object' ? raw.custom : {};
    var custom = {};
    Object.keys(LIMITS).forEach(function (key) {
      custom[key] = clampInt(c[key], LIMITS[key], d.custom[key]);
    });
    if (custom.wordsMin > custom.wordsMax) custom.wordsMax = custom.wordsMin;
    if (custom.sentencesMin > custom.sentencesMax) custom.sentencesMax = custom.sentencesMin;

    var seed = typeof raw.seed === 'string' || typeof raw.seed === 'number' ? String(raw.seed).trim().slice(0, 64) : '';

    return {
      locale: oneOf(raw.locale, ['intl', 'pk'], d.locale),
      textLang: oneOf(raw.textLang, ['latin', 'urdu'], d.textLang),
      length: oneOf(raw.length, ['short', 'medium', 'long', 'custom'], d.length),
      custom: custom,
      startWithLorem: bool(raw.startWithLorem, d.startWithLorem),
      emailDomain: oneOf(raw.emailDomain, ['example.com', 'example.org', 'example.net'], d.emailDomain),
      phoneFormat: oneOf(raw.phoneFormat, ['local', 'international'], d.phoneFormat),
      checkboxes: oneOf(raw.checkboxes, ['leave', 'check', 'random'], d.checkboxes),
      radios: oneOf(raw.radios, ['pick', 'leave'], d.radios),
      selects: bool(raw.selects, d.selects),
      skipFilled: bool(raw.skipFilled, d.skipFilled),
      fillPasswords: bool(raw.fillPasswords, d.fillPasswords),
      sameData: bool(raw.sameData, d.sameData),
      seed: seed || d.seed
    };
  }

  /** Word, sentence and paragraph counts for the chosen length. */
  function textOptions(settings) {
    var s = normalize(settings);
    var base = s.length === 'custom' ? s.custom : PRESETS[s.length];
    return {
      wordsMin: base.wordsMin,
      wordsMax: base.wordsMax,
      sentencesMin: base.sentencesMin,
      sentencesMax: base.sentencesMax,
      paragraphs: base.paragraphs,
      lang: s.textLang,
      startWithLorem: s.startWithLorem
    };
  }

  return { DEFAULTS: DEFAULTS, PRESETS: PRESETS, LIMITS: LIMITS, normalize: normalize, textOptions: textOptions };
});
