/*
 * Fake values: one consistent persona per run (name, email, phone, address,
 * company...) plus numbers, dates, colours and lorem text that respect the
 * field's min, max, step, minlength, maxlength and simple patterns.
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  if (typeof module === 'object' && module.exports) {
    require('./random.js');
    require('./lorem.js');
    require('./data.js');
    require('./settings.js');
  }
  ns.generators = factory(ns);
  if (typeof module === 'object' && module.exports) module.exports = ns.generators;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (ns) {
  'use strict';

  var DAY = 86400000;
  var UK_LETTERS = 'ABDEFGHJLNPQRSTUWXYZ';
  var LOREM_KINDS = ['paragraphs', 'sentence', 'text', 'title', 'search', 'tags', 'slug'];

  function pad(n, width) {
    var s = String(n);
    while (s.length < (width || 2)) s = '0' + s;
    return s;
  }

  /** "Tomás O'Brien" -> "tomasobrien": safe for email local parts and usernames. */
  function asciiSlug(text) {
    return String(text)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  }

  function isoDate(time) {
    var d = new Date(time);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  function parseDate(text) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text || '');
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  }

  function parseMonth(text) {
    var m = /^(\d{4})-(\d{2})$/.exec(text || '');
    return m ? Date.UTC(+m[1], +m[2] - 1, 1) : NaN;
  }

  function parseWeek(text) {
    var m = /^(\d{4})-W(\d{2})$/.exec(text || '');
    if (!m) return NaN;
    // Monday of ISO week 1 is the Monday on or before 4 January.
    var jan4 = Date.UTC(+m[1], 0, 4);
    var dow = (new Date(jan4).getUTCDay() + 6) % 7;
    return jan4 - dow * DAY + (+m[2] - 1) * 7 * DAY;
  }

  function isoWeek(time) {
    var d = new Date(time);
    var day = (d.getUTCDay() + 6) % 7;
    var thursday = time - day * DAY + 3 * DAY;
    var year = new Date(thursday).getUTCFullYear();
    var jan1 = Date.UTC(year, 0, 1);
    var week = 1 + Math.floor((thursday - jan1) / (7 * DAY));
    return year + '-W' + pad(week);
  }

  function parseTime(text) {
    var m = /^(\d{2}):(\d{2})/.exec(text || '');
    return m ? +m[1] * 60 + +m[2] : NaN;
  }

  /**
   * Builds a value for a simple regex pattern (literals, \d \w, [a-z0-9]
   * classes and {n,m} ? + * quantifiers). Returns null for anything with
   * groups or alternation.
   */
  function samplePattern(pattern, rng) {
    if (!pattern || /[()|]/.test(pattern)) return null;
    var out = '';
    var i = 0;
    var src = pattern.replace(/^\^/, '').replace(/\$$/, '');
    while (i < src.length) {
      var ch = src[i];
      var choices;
      if (ch === '\\') {
        var esc = src[i + 1];
        if (esc === 'd') choices = '0123456789';
        else if (esc === 'w') choices = 'abcdefghijklmnopqrstuvwxyz0123456789';
        else if (esc === 's') choices = ' ';
        else if (/[A-Za-z]/.test(esc)) return null;
        else choices = esc;
        i += 2;
      } else if (ch === '[') {
        var end = src.indexOf(']', i + 1);
        if (end === -1 || src[i + 1] === '^') return null;
        var body = src.slice(i + 1, end).replace(/\\d/g, '0-9').replace(/\\w/g, 'a-zA-Z0-9_');
        choices = '';
        for (var j = 0; j < body.length; j++) {
          if (body[j + 1] === '-' && body[j + 2]) {
            for (var c = body.charCodeAt(j); c <= body.charCodeAt(j + 2); c++) choices += String.fromCharCode(c);
            j += 2;
          } else if (body[j] !== '\\') {
            choices += body[j];
          }
        }
        if (!choices) return null;
        i = end + 1;
      } else if (ch === '.') {
        choices = 'abcdefghijklmnopqrstuvwxyz';
        i++;
      } else if (/[{}?*+]/.test(ch)) {
        return null;
      } else {
        choices = ch;
        i++;
      }
      var min = 1;
      var max = 1;
      var q = /^(\{(\d+)(,(\d*))?\}|\?|\*|\+)/.exec(src.slice(i));
      if (q) {
        if (q[1] === '?') {
          min = 0;
          max = 1;
        } else if (q[1] === '*') {
          min = 0;
          max = 3;
        } else if (q[1] === '+') {
          min = 1;
          max = 4;
        } else {
          min = +q[2];
          max = q[3] ? (q[4] ? +q[4] : min + 3) : min;
        }
        i += q[1].length;
      }
      var count = rng.int(min, max);
      for (var k = 0; k < count; k++) out += choices[rng.int(0, choices.length - 1)];
    }
    return out;
  }

  function matchesPattern(value, pattern) {
    if (!pattern) return true;
    try {
      return new RegExp('^(?:' + pattern + ')$', 'v').test(value);
    } catch (e) {
      try {
        return new RegExp('^(?:' + pattern + ')$', 'u').test(value);
      } catch (e2) {
        return true; // An invalid pattern is ignored by the browser too.
      }
    }
  }

  function makePersona(rng, locale, settings, now) {
    var gender = rng.chance(0.5) ? 'male' : 'female';
    var first = rng.pick(locale.firstNames[gender]);
    var last = rng.pick(locale.lastNames);
    var middle = rng.pick(locale.firstNames[gender].filter(function (n) {
      return n !== first;
    }));
    var place = rng.pick(locale.places);
    var intlFormat = settings.phoneFormat === 'international';
    var phone;
    var postal;
    var street;

    if (place.code === 'PK') {
      var prefix = rng.pick(locale.mobilePrefixes);
      var rest = rng.digits(7);
      phone = intlFormat ? '+92 ' + prefix + ' ' + rest : '0' + prefix + ' ' + rest;
      postal = rng.pick(place.postal);
      street = 'House ' + rng.int(1, 250) + ', Street ' + rng.int(1, 40) + ', ' + rng.pick(place.areas);
    } else if (place.code === 'GB') {
      // Ofcom reserves 07700 900000 to 900999 for drama: never a real line.
      var drama = '900' + pad(rng.int(0, 999), 3);
      phone = intlFormat ? '+44 7700 ' + drama : '07700 ' + drama;
      postal =
        rng.pick(place.outward) + ' ' + rng.int(1, 9) + UK_LETTERS[rng.int(0, UK_LETTERS.length - 1)] + UK_LETTERS[rng.int(0, UK_LETTERS.length - 1)];
      street = rng.int(1, 240) + ' ' + rng.pick(locale.streets);
    } else {
      // 555-0100 to 555-0199 are reserved for fictional use in every US area code.
      var line = '01' + pad(rng.int(0, 99));
      phone = intlFormat ? '+1 ' + place.area + ' 555 ' + line : '(' + place.area + ') 555-' + line;
      postal = place.zip + pad(rng.int(1, 99));
      street = rng.int(10, 9800) + ' ' + rng.pick(locale.streets);
    }

    var slugFirst = asciiSlug(first);
    var slugLast = asciiSlug(last);
    var number = rng.chance(0.5) ? String(rng.int(1, 99)) : '';
    var email = slugFirst + '.' + slugLast + number + '@' + settings.emailDomain;
    var username = slugFirst + (rng.chance(0.5) ? '_' : '') + slugLast + (number || String(rng.int(10, 99)));
    var age = rng.int(18, 65);
    var birth = now - age * 365.25 * DAY - rng.int(0, 364) * DAY;
    var line2 = rng.pick(locale.line2).replace('{n}', String(rng.int(1, 40)));

    var cityLine;
    if (place.code === 'US') cityLine = place.city + ', ' + place.stateCode + ' ' + postal;
    else if (place.code === 'GB') cityLine = place.city + ' ' + postal;
    else cityLine = place.city + ' ' + postal + ', ' + place.state;

    return {
      gender: gender,
      firstName: first,
      middleName: middle,
      lastName: last,
      fullName: first + ' ' + last,
      email: email,
      username: username,
      phone: phone,
      street: street,
      addressLine2: line2,
      city: place.city,
      state: place.state,
      stateCode: place.stateCode || '',
      postalCode: postal,
      country: place.country,
      countryCode: place.code,
      addressLines: [street, cityLine, place.country],
      company: rng.pick(locale.companyStart) + ' ' + rng.pick(locale.companyEnd) + rng.pick(locale.companySuffix),
      jobTitle: rng.pick(locale.jobTitles),
      website: 'https://' + settings.emailDomain + '/' + username.replace(/_/g, '-'),
      birthdate: isoDate(birth),
      age: age
    };
  }

  var NUMBER_DEFAULTS = {
    age: [18, 65],
    quantity: [1, 10],
    amount: [500, 50000],
    year: [1970, 2010],
    number: [1, 100]
  };

  function stepDecimals(step) {
    var s = String(step);
    return s.indexOf('.') === -1 ? 0 : s.length - s.indexOf('.') - 1;
  }

  function numberValue(rng, kind, field) {
    var range = NUMBER_DEFAULTS[kind] || NUMBER_DEFAULTS.number;
    var hasMin = field.min !== '' && field.min != null && isFinite(+field.min);
    var hasMax = field.max !== '' && field.max != null && isFinite(+field.max);
    var min = hasMin ? +field.min : range[0];
    var max = hasMax ? +field.max : range[1];
    if (hasMin && !hasMax && min >= range[1]) max = min + (range[1] - range[0]);
    if (hasMax && !hasMin && max <= range[0]) {
      min = max - (range[1] - range[0]);
      // A price or quantity with a low max must not turn negative.
      if (min < 0 && max >= 0) {
        var unit = +field.step > 0 ? +field.step : 1;
        min = unit <= max ? unit : 0;
      }
    }
    if (field.type === 'range') {
      if (!hasMin) min = 0;
      if (!hasMax) max = 100;
    }
    if (max < min) max = min;
    if (field.step === 'any') return String(Math.round((min + rng.next() * (max - min)) * 100) / 100);
    var step = field.step && +field.step > 0 ? +field.step : 1;
    var base = hasMin ? min : 0;
    var lo = Math.ceil((min - base) / step);
    var hi = Math.floor((max - base) / step);
    if (hi < lo) return String(min);
    var value = base + rng.int(lo, hi) * step;
    return String(Number(value.toFixed(stepDecimals(step))));
  }

  function dateValue(rng, field, now, fixed) {
    var min = parseDate(field.min);
    var max = parseDate(field.max);
    if (fixed && (isNaN(min) || parseDate(fixed) >= min) && (isNaN(max) || parseDate(fixed) <= max)) return fixed;
    var today = parseDate(isoDate(now));
    if (isNaN(min)) min = isNaN(max) ? today - 180 * DAY : Math.min(max, today) - 365 * DAY;
    if (isNaN(max)) max = Math.max(min, today) + 365 * DAY;
    return isoDate(min + rng.int(0, Math.round((max - min) / DAY)) * DAY);
  }

  function timeValue(rng, field) {
    var min = parseTime(field.min);
    var max = parseTime(field.max);
    // Default to office hours, but never start after an early max.
    if (isNaN(min)) min = isNaN(max) ? 9 * 60 : Math.min(9 * 60, max);
    if (isNaN(max) || max < min) max = Math.max(min, 17 * 60 + 45);
    var stepMin = field.step && +field.step >= 60 ? Math.round(+field.step / 60) : 15;
    var slots = Math.floor((max - min) / stepMin);
    var t = min + rng.int(0, slots) * stepMin;
    return pad(Math.floor(t / 60)) + ':' + pad(t % 60);
  }

  /**
   * Creates the context for one fill run. The persona and each field draw
   * from their own generator derived from one base seed, so with a fixed
   * seed a field gets the same value whatever the other fields looked like
   * (for example a radio group that was already chosen).
   */
  function create(rawSettings, options) {
    var settings = ns.settings.normalize(rawSettings);
    var now = options && typeof options.now === 'number' ? options.now : Date.now();
    var baseSeed = settings.sameData ? 'seed:' + settings.seed : 'run:' + ns.random.create().int(0, 0x7fffffff);
    var rng = ns.random.create(baseSeed);
    var locale = ns.data.get(settings.locale);
    var text = ns.settings.textOptions(settings);
    var persona = null;

    function getPersona() {
      if (!persona) persona = makePersona(ns.random.create(baseSeed + '#persona'), locale, settings, now);
      return persona;
    }

    /** Switches to the generator for one field, identified by a stable key. */
    function forField(key) {
      rng = ns.random.create(baseSeed + '#' + key);
    }

    /** Short phrase for a generic single-line field: "Pretium lacus viverra". */
    function phrase() {
      var w = ns.lorem.words(rng, rng.int(2, 4), text);
      return text.lang === 'latin' ? w.charAt(0).toUpperCase() + w.slice(1) : w;
    }

    function raw(kind, field) {
      var p;
      switch (kind) {
        case 'firstName':
        case 'middleName':
        case 'lastName':
        case 'fullName':
        case 'email':
        case 'username':
        case 'phone':
        case 'street':
        case 'addressLine2':
        case 'city':
        case 'state':
        case 'postalCode':
        case 'company':
        case 'jobTitle':
        case 'website':
          return getPersona()[kind];
        case 'country':
          p = getPersona();
          return field.maxLength > 0 && field.maxLength <= 3 ? p.countryCode : p.country;
        case 'address':
          p = getPersona();
          return field.multiline ? p.addressLines.join('\n') : p.street;
        case 'fullAddress':
          p = getPersona();
          return field.multiline ? p.addressLines.join('\n') : p.addressLines.join(', ');
        case 'birthdate':
          return getPersona().birthdate;
        case 'gender':
          return getPersona().gender === 'male' ? 'Male' : 'Female';
        case 'honorific':
          return getPersona().gender === 'male' ? 'Mr' : 'Ms';
        case 'url':
          return getPersona().website;
        case 'age': {
          var personaAge = getPersona().age;
          var tooLow = field.min !== '' && field.min != null && personaAge < +field.min;
          var tooHigh = field.max !== '' && field.max != null && personaAge > +field.max;
          return tooLow || tooHigh ? numberValue(rng, kind, field) : String(personaAge);
        }
        case 'quantity':
        case 'amount':
        case 'year':
        case 'number':
          return numberValue(rng, kind, field);
        case 'date':
          return dateValue(rng, field, now, null);
        case 'datetime-local': {
          // On the first or last allowed day, the time must respect the
          // time part of min or max as well.
          var day = dateValue(rng, field, now, null);
          var timeLimits = {
            min: String(field.min || '').slice(0, 10) === day ? String(field.min).slice(11, 16) : '',
            max: String(field.max || '').slice(0, 10) === day ? String(field.max).slice(11, 16) : ''
          };
          return day + 'T' + timeValue(rng, timeLimits);
        }
        case 'month': {
          var mf = { min: isNaN(parseMonth(field.min)) ? '' : isoDate(parseMonth(field.min)), max: isNaN(parseMonth(field.max)) ? '' : isoDate(parseMonth(field.max)) };
          return dateValue(rng, mf, now, null).slice(0, 7);
        }
        case 'week': {
          var wf = { min: isNaN(parseWeek(field.min)) ? '' : isoDate(parseWeek(field.min)), max: isNaN(parseWeek(field.max)) ? '' : isoDate(parseWeek(field.max) + 6 * DAY) };
          var week = isoWeek(parseDate(dateValue(rng, wf, now, null)));
          if (field.min && week < field.min) week = field.min;
          if (field.max && week > field.max) week = field.max;
          return week;
        }
        case 'time':
          return timeValue(rng, field);
        case 'color':
          return '#' + pad(rng.int(0, 0xffffff).toString(16), 6);
        case 'password':
          return 'Placeholder-' + rng.digits(4) + '!';
        case 'search':
          return ns.lorem.words(rng, rng.int(2, 3), text);
        case 'title':
          return ns.lorem.title(rng, text);
        case 'slug':
          return ns.lorem.words(rng, rng.int(2, 4), { lang: 'latin' }).replace(/ /g, '-');
        case 'tags':
          return ns.lorem.words(rng, 3, text).split(' ').join(', ');
        case 'sentence':
          return ns.lorem.sentence(rng, text);
        case 'paragraph':
          return ns.lorem.paragraph(rng, text, text.startWithLorem);
        case 'paragraphs':
          return field.multiline
            ? ns.lorem.paragraphs(rng, text.paragraphs, text).join('\n\n')
            : ns.lorem.sentence(rng, text);
        default:
          return phrase();
      }
    }

    /** Applies pattern, minlength and maxlength to a value. */
    function constrain(kind, value, field) {
      var isText = LOREM_KINDS.indexOf(kind) !== -1 || kind === 'paragraph';
      if (field.pattern && !matchesPattern(value, field.pattern)) {
        for (var attempt = 0; attempt < 5; attempt++) {
          var sample = samplePattern(field.pattern, rng);
          if (sample !== null && matchesPattern(sample, field.pattern)) return sample;
        }
      }
      if (isText && field.minLength > 0 && value.length < field.minLength) {
        value = ns.lorem.textBetween(rng, field.minLength, field.maxLength > 0 ? field.maxLength : Infinity, text);
      }
      if (field.maxLength > 0 && value.length > field.maxLength) {
        if (isText) value = ns.lorem.fit(value, field.maxLength);
        else if (kind === 'email') {
          var at = value.indexOf('@');
          var domain = value.slice(at);
          var local = value.slice(0, Math.max(1, field.maxLength - domain.length));
          value = (local + domain).slice(0, field.maxLength);
        } else value = value.slice(0, field.maxLength).trim();
      }
      return value;
    }

    function value(kind, field) {
      field = field || {};
      return constrain(kind, String(raw(kind, field)), field);
    }

    return {
      settings: settings,
      get rng() {
        return rng;
      },
      locale: locale,
      text: text,
      persona: getPersona,
      forField: forField,
      value: value
    };
  }

  return {
    create: create,
    asciiSlug: asciiSlug,
    samplePattern: samplePattern,
    matchesPattern: matchesPattern,
    isoWeek: isoWeek,
    LOREM_KINDS: LOREM_KINDS
  };
});
