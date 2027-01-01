'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const generators = require('../extension/lib/generators.js');
const random = require('../extension/lib/random.js');
const { NOW } = require('./helpers.js');

const RE = {
  email: /^[a-z]+\.[a-z]+\d{0,2}@example\.com$/,
  usPhone: /^\(\d{3}\) 555-01\d{2}$/,
  usPhoneIntl: /^\+1 \d{3} 555 01\d{2}$/,
  ukPhone: /^07700 900\d{3}$/,
  ukPhoneIntl: /^\+44 7700 900\d{3}$/,
  pkPhone: /^03[0-4]\d \d{7}$/,
  pkPhoneIntl: /^\+92 3[0-4]\d \d{7}$/,
  usZip: /^\d{5}$/,
  ukPostcode: /^[A-Z]{1,2}\d{1,2} \d[A-Z]{2}$/,
  pkPostal: /^\d{5}$/
};

function personas(settings, count = 60) {
  return Array.from({ length: count }, (_, i) =>
    generators.create({ ...settings, sameData: true, seed: `p${i}` }, { now: NOW }).persona()
  );
}

test('International personas use fictional US and UK phone ranges and matching postcodes', () => {
  const list = personas({ locale: 'intl' });
  const countries = new Set(list.map((p) => p.countryCode));
  assert.deepEqual([...countries].sort(), ['GB', 'US']);
  for (const p of list) {
    assert.match(p.email, RE.email);
    if (p.countryCode === 'US') {
      assert.match(p.phone, RE.usPhone);
      assert.match(p.postalCode, RE.usZip);
      assert.match(p.addressLines[1], /^[A-Za-z ]+, [A-Z]{2} \d{5}$/);
    } else {
      assert.match(p.phone, RE.ukPhone);
      assert.match(p.postalCode, RE.ukPostcode);
    }
    assert.equal(p.fullName, `${p.firstName} ${p.lastName}`);
    assert.ok(p.website.startsWith('https://example.com/'));
  }
});

test('international phone format option', () => {
  for (const p of personas({ locale: 'intl', phoneFormat: 'international' }, 30)) {
    assert.match(p.phone, p.countryCode === 'US' ? RE.usPhoneIntl : RE.ukPhoneIntl);
  }
  for (const p of personas({ locale: 'pk', phoneFormat: 'international' }, 30)) {
    assert.match(p.phone, RE.pkPhoneIntl);
  }
});

test('Pakistani personas: 03XX mobiles, real cities with their province, 5-digit postal codes', () => {
  const provinces = { Karachi: 'Sindh', Lahore: 'Punjab', Islamabad: 'Islamabad Capital Territory', Peshawar: 'Khyber Pakhtunkhwa', Quetta: 'Balochistan' };
  for (const p of personas({ locale: 'pk' })) {
    assert.match(p.phone, RE.pkPhone);
    assert.match(p.postalCode, RE.pkPostal);
    assert.match(p.email, RE.email);
    assert.equal(p.country, 'Pakistan');
    if (provinces[p.city]) assert.equal(p.state, provinces[p.city]);
    assert.match(p.street, /^House \d+, Street \d+, .+/);
  }
});

test('emails stay on reserved example domains', () => {
  for (const domain of ['example.com', 'example.org', 'example.net']) {
    const p = generators.create({ emailDomain: domain }, { now: NOW }).persona();
    assert.ok(p.email.endsWith('@' + domain));
    assert.ok(p.website.startsWith(`https://${domain}/`));
  }
  const bad = generators.create({ emailDomain: 'gmail.com' }, { now: NOW }).persona();
  assert.ok(bad.email.endsWith('@example.com'), 'unknown domains fall back to example.com');
});

test('asciiSlug folds accents and drops punctuation', () => {
  assert.equal(generators.asciiSlug("Tomás O'Brien"), 'tomasobrien');
});

test('same seed reproduces the whole run, no seed does not', () => {
  const a = generators.create({ sameData: true, seed: 'repeat' }, { now: NOW });
  const b = generators.create({ sameData: true, seed: 'repeat' }, { now: NOW });
  const kinds = ['fullName', 'email', 'phone', 'paragraphs', 'number', 'date'];
  assert.deepEqual(kinds.map((k) => a.value(k, {})), kinds.map((k) => b.value(k, {})));
  const c = generators.create({ sameData: false }, { now: NOW });
  const d = generators.create({ sameData: false }, { now: NOW });
  assert.notEqual(c.value('paragraphs', { multiline: true }), d.value('paragraphs', { multiline: true }));
});

test('numbers respect min, max and step', () => {
  const ctx = generators.create({ sameData: true, seed: 'n' }, { now: NOW });
  for (let i = 0; i < 100; i++) {
    const v = Number(ctx.value('number', { type: 'number', min: '2', max: '10', step: '2' }));
    assert.ok([2, 4, 6, 8, 10].includes(v), String(v));
    const d = Number(ctx.value('number', { type: 'number', min: '0.5', max: '1.5', step: '0.25' }));
    assert.ok([0.5, 0.75, 1, 1.25, 1.5].includes(d), String(d));
    const any = Number(ctx.value('amount', { type: 'number', step: 'any' }));
    assert.ok(any >= 500 && any <= 50000);
    const r = Number(ctx.value('number', { type: 'range' }));
    assert.ok(r >= 0 && r <= 100);
  }
  assert.equal(ctx.value('number', { type: 'number', min: '5', max: '5' }), '5');
  const qty = Number(ctx.value('quantity', { type: 'number' }));
  assert.ok(qty >= 1 && qty <= 10);
});

test('a low max without a min never produces a negative number', () => {
  const cases = [
    ['amount', { max: '100' }, 100],
    ['age', { max: '17' }, 17],
    ['quantity', { max: '1' }, 1],
    ['number', { max: '1' }, 1],
    ['quantity', { max: '3', step: '5' }, 3],
    ['amount', { max: '0.5', step: '0.1' }, 0.5]
  ];
  for (let i = 0; i < 40; i++) {
    const ctx = generators.create({ sameData: true, seed: `low${i}` }, { now: NOW });
    for (const [kind, limits, max] of cases) {
      const v = Number(ctx.value(kind, { type: 'number', ...limits }));
      assert.ok(v >= 0 && v <= max, `${kind} ${JSON.stringify(limits)} gave ${v}`);
    }
    const below = Number(ctx.value('number', { type: 'number', max: '-5' }));
    assert.ok(below <= -5, `negative max gave ${below}`);
  }
});

test('age follows the persona and stays inside min/max', () => {
  const ctx = generators.create({ sameData: true, seed: 'age' }, { now: NOW });
  assert.equal(ctx.value('age', { type: 'number' }), String(ctx.persona().age));
  const limited = Number(ctx.value('age', { type: 'number', min: '18', max: '19' }));
  assert.ok(limited === 18 || limited === 19);
});

test('dates, times, months, weeks and colours use the input formats and limits', () => {
  const ctx = generators.create({ sameData: true, seed: 'd' }, { now: NOW });
  for (let i = 0; i < 50; i++) {
    assert.match(ctx.value('date', {}), /^\d{4}-\d{2}-\d{2}$/);
    const ranged = ctx.value('date', { min: '2027-01-01', max: '2027-01-03' });
    assert.ok(['2027-01-01', '2027-01-02', '2027-01-03'].includes(ranged), ranged);
    const time = ctx.value('time', { min: '10:00', max: '11:00', step: '1800' });
    assert.ok(['10:00', '10:30', '11:00'].includes(time), time);
    assert.match(ctx.value('datetime-local', {}), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    assert.match(ctx.value('month', {}), /^\d{4}-(0[1-9]|1[0-2])$/);
    const week = ctx.value('week', { min: '2026-W50', max: '2026-W52' });
    assert.ok(['2026-W50', '2026-W51', '2026-W52'].includes(week), week);
    assert.match(ctx.value('color', {}), /^#[0-9a-f]{6}$/);
  }
  const birth = ctx.value('birthdate', {});
  const age = (NOW - Date.parse(birth)) / (365.25 * 86400000);
  assert.ok(age >= 18 && age <= 66, birth);
});

test('datetime-local respects the time part of min and max, and time respects an early max', () => {
  const ctx = generators.create({ sameData: true, seed: 'dt' }, { now: NOW });
  for (let i = 0; i < 50; i++) {
    const sameDay = ctx.value('datetime-local', { min: '2027-03-10T13:30', max: '2027-03-10T14:30' });
    assert.ok(sameDay >= '2027-03-10T13:30' && sameDay <= '2027-03-10T14:30', sameDay);
    const evening = ctx.value('datetime-local', { min: '2027-03-10T19:00', max: '2027-03-11T07:00' });
    assert.ok(evening >= '2027-03-10T19:00' && evening <= '2027-03-11T07:00', evening);
    const early = ctx.value('time', { max: '08:00' });
    assert.ok(early <= '08:00', early);
  }
});

test('ISO week numbers', () => {
  assert.equal(generators.isoWeek(Date.UTC(2026, 0, 1)), '2026-W01');
  assert.equal(generators.isoWeek(Date.UTC(2024, 11, 30)), '2025-W01');
  assert.equal(generators.isoWeek(Date.UTC(2021, 0, 3)), '2020-W53');
});

test('simple patterns are honoured, complex ones are left alone', () => {
  const r = random.create('pattern');
  for (const pattern of ['[0-9]{5}', '[A-Z]{3}-\\d{4}', '\\d{4,6}', 'PK[0-9]{2}[A-Z]{4}', '[a-z]+@[a-z]+\\.com', '[A-Za-z]{2}\\d?']) {
    const value = generators.samplePattern(pattern, r);
    assert.ok(generators.matchesPattern(value, pattern), `${pattern} -> ${value}`);
  }
  assert.equal(generators.samplePattern('(ab|cd)+', r), null);
  assert.equal(generators.samplePattern('[^0-9]+', r), null);
  const ctx = generators.create({ sameData: true, seed: 'p' }, { now: NOW });
  assert.match(ctx.value('postalCode', { pattern: '[0-9]{4}' }), /^\d{4}$/);
  assert.match(ctx.value('text', { pattern: '[A-Z]{3}-\\d{4}' }), /^[A-Z]{3}-\d{4}$/);
});

test('maxlength and minlength', () => {
  const ctx = generators.create({ sameData: true, seed: 'len', length: 'long' }, { now: NOW });
  for (let i = 0; i < 30; i++) {
    assert.ok(ctx.value('paragraphs', { multiline: true, maxLength: 50 }).length <= 50);
    const long = ctx.value('paragraphs', { multiline: false, minLength: 300, maxLength: 320 });
    assert.ok(long.length >= 300 && long.length <= 320, String(long.length));
    assert.ok(ctx.value('fullName', { maxLength: 5 }).length <= 5);
  }
  const email = ctx.value('email', { maxLength: 18 });
  assert.ok(email.length <= 18 && email.endsWith('@example.com'), email);
});

test('textarea text follows the length preset', () => {
  const count = (length) => {
    const ctx = generators.create({ sameData: true, seed: 'preset', length }, { now: NOW });
    return ctx.value('paragraphs', { multiline: true }).split('\n\n').length;
  };
  assert.equal(count('short'), 1);
  assert.equal(count('medium'), 2);
  assert.equal(count('long'), 4);
  const custom = generators.create({ sameData: true, seed: 'c', length: 'custom', custom: { paragraphs: 3, wordsMin: 2, wordsMax: 3, sentencesMin: 1, sentencesMax: 1 } }, { now: NOW });
  const paras = custom.value('paragraphs', { multiline: true }).split('\n\n');
  assert.equal(paras.length, 3);
  assert.ok(paras.slice(1).every((p) => p.split(' ').length <= 3));
});

test('country codes for short fields, full address for textareas', () => {
  const ctx = generators.create({ sameData: true, seed: 'addr', locale: 'pk' }, { now: NOW });
  assert.equal(ctx.value('country', { maxLength: 2 }), 'PK');
  assert.equal(ctx.value('country', {}), 'Pakistan');
  assert.equal(ctx.value('fullAddress', { multiline: true }).split('\n').length, 3);
  assert.equal(ctx.value('address', { multiline: false }), ctx.persona().street);
});
