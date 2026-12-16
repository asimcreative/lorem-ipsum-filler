/*
 * Lorem ipsum (and Urdu placeholder) text: words, sentences, paragraphs and
 * titles, with helpers that make text fit minlength / maxlength.
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  ns.lorem = factory();
  if (typeof module === 'object' && module.exports) module.exports = ns.lorem;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LATIN = (
    'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore ' +
    'magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo ' +
    'consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint ' +
    'occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium ' +
    'tincidunt lacus nunc pulvinar sapien ligula fusce vulputate eleifend mauris pharetra viverra integer mattis ' +
    'facilisis suspendisse potenti vivamus feugiat morbi tristique senectus netus malesuada fames ac turpis egestas ' +
    'pellentesque habitant donec ultrices auctor augue vestibulum ante primis faucibus orci luctus posuere cubilia ' +
    'curae aenean commodo rhoncus nibh praesent blandit placerat quam vitae porttitor sagittis cras semper massa ' +
    'mi lobortis dignissim condimentum hendrerit libero gravida accumsan sodales neque volutpat odio aliquam erat ' +
    'tellus maecenas sollicitudin scelerisque purus faucibus nam at lectus urna duis convallis'
  ).split(' ');

  var URDU = (
    'اور کے میں ہے یہ ایک کہ سے پر کو نے بھی تھا لیے ہم آپ وقت دن کام شہر پانی روشنی کتاب خواب دل زندگی ' +
    'راستہ خوشی علم دنیا لوگ گھر بات نیا پرانا اچھا خوبصورت سفر ہوا بارش سورج چاند رنگ آواز خیال صبح شام رات ' +
    'دوست باغ پھول دریا پہاڑ سمندر منزل امید کہانی لفظ قلم سچ محنت ہمیشہ آج کل یہاں وہاں'
  ).split(' ');

  var LANGS = {
    latin: { words: LATIN, stop: '.', comma: ',', capitalize: true },
    urdu: { words: URDU, stop: '۔', comma: '،', capitalize: false }
  };

  var CLASSIC = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

  function lang(opts) {
    return LANGS[(opts && opts.lang) === 'urdu' ? 'urdu' : 'latin'];
  }

  function capitalize(word) {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  function words(rng, count, opts) {
    var l = lang(opts);
    var out = [];
    for (var i = 0; i < count; i++) {
      var w = rng.pick(l.words);
      // Avoid the same word twice in a row; it reads like a typo.
      if (out.length && out[out.length - 1] === w) w = rng.pick(l.words);
      out.push(w);
    }
    return out.join(' ');
  }

  function sentence(rng, opts) {
    opts = opts || {};
    var l = lang(opts);
    var count = rng.int(opts.wordsMin || 6, opts.wordsMax || 12);
    var list = words(rng, count, opts).split(' ');
    if (count >= 7 && rng.chance(0.5)) {
      var at = rng.int(2, count - 3);
      list[at] += l.comma;
    }
    if (l.capitalize) list[0] = capitalize(list[0]);
    return list.join(' ') + l.stop;
  }

  function paragraph(rng, opts, startWithClassic) {
    opts = opts || {};
    var count = rng.int(opts.sentencesMin || 3, opts.sentencesMax || 5);
    var out = [];
    for (var i = 0; i < count; i++) out.push(sentence(rng, opts));
    if (startWithClassic && lang(opts) === LANGS.latin) out[0] = CLASSIC;
    return out.join(' ');
  }

  /** Array of `count` paragraphs. The first may start with the classic line. */
  function paragraphs(rng, count, opts) {
    opts = opts || {};
    var out = [];
    for (var i = 0; i < Math.max(1, count); i++) {
      out.push(paragraph(rng, opts, i === 0 && opts.startWithLorem));
    }
    return out;
  }

  /** Headline in Title Case without a full stop, e.g. "Pretium Lacus Viverra". */
  function title(rng, opts) {
    var l = lang(opts);
    var list = words(rng, rng.int(3, 6), opts).split(' ');
    return (l.capitalize ? list.map(capitalize) : list).join(' ');
  }

  /**
   * Shortens text to at most `max` characters, cutting at a word boundary and
   * dropping a dangling comma. Very small limits fall back to a hard cut.
   */
  function fit(text, max) {
    if (!(max >= 0) || text.length <= max) return text;
    if (max === 0) return '';
    var cut = text.slice(0, max);
    var space = cut.lastIndexOf(' ');
    // The cut is clean when the next character ends a word.
    if (!/[\s,.;:،۔]/.test(text.charAt(max)) && space > 0) cut = cut.slice(0, space);
    cut = cut.replace(/[\s,،;:]+$/, '');
    return cut || text.slice(0, max);
  }

  /** Text that is at least `min` and at most `max` characters long. */
  function textBetween(rng, min, max, opts) {
    var target = Math.max(min || 0, 1);
    var text = sentence(rng, opts);
    while (text.length < target) text += ' ' + sentence(rng, opts);
    text = fit(text, max);
    // A word-boundary cut can land below the minimum; pad with letters.
    while (min && text.length < min) text += lang(opts) === LANGS.urdu ? 'ا' : 'a';
    return text;
  }

  return {
    LATIN: LATIN,
    URDU: URDU,
    CLASSIC: CLASSIC,
    words: words,
    sentence: sentence,
    paragraph: paragraph,
    paragraphs: paragraphs,
    title: title,
    fit: fit,
    textBetween: textBetween
  };
});
