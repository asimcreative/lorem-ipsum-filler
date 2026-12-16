/*
 * Field detection: decides what kind of value a form control expects, from
 * its type, autocomplete token, name, id, placeholder, aria-label, title and
 * label text, and which controls must be left alone.
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  ns.detect = factory();
  if (typeof module === 'object' && module.exports) module.exports = ns.detect;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var NEVER = ['hidden', 'file', 'submit', 'button', 'reset', 'image'];

  var INPUT_TYPES = {
    email: 'email',
    tel: 'phone',
    url: 'website',
    date: 'date',
    time: 'time',
    'datetime-local': 'datetime-local',
    month: 'month',
    week: 'week',
    color: 'color',
    search: 'search',
    password: 'password'
  };

  var AUTOCOMPLETE = {
    name: 'fullName',
    'given-name': 'firstName',
    'additional-name': 'middleName',
    'family-name': 'lastName',
    nickname: 'firstName',
    'honorific-prefix': 'honorific',
    username: 'username',
    'new-password': 'password',
    'current-password': 'password',
    organization: 'company',
    'organization-title': 'jobTitle',
    'street-address': 'fullAddress',
    'address-line1': 'street',
    'address-line2': 'addressLine2',
    'address-line3': 'addressLine2',
    'address-level1': 'state',
    'address-level2': 'city',
    'address-level3': 'city',
    country: 'country',
    'country-name': 'country',
    'postal-code': 'postalCode',
    bday: 'birthdate',
    'bday-year': 'year',
    sex: 'gender',
    url: 'website',
    email: 'email',
    tel: 'phone',
    'tel-national': 'phone',
    'tel-local': 'phone'
  };

  // Hint rules, first match wins. Order matters: "company name" must be
  // a company before "name" makes it a person.
  var RULES = [
    [/\b(captcha|recaptcha)\b/, 'skip:captcha'],
    [/\b(otp|one time (code|password)|verification code|2fa|totp)\b/, 'skip:one-time code'],
    [/\b(card ?number|credit ?card|debit ?card|cc ?(num|number|cvc|cvv|exp)|cvv|cvc|cvv2|security code|expiry|expiration)\b/, 'skip:payment'],
    [/\be ?mail\b/, 'email'],
    [/\b(phone|mobile|cell|tel|telephone|whatsapp|contact (no|number)|msisdn)\b/, 'phone'],
    [/\b(user ?name|login|handle|screen name|user ?id)\b/, 'username'],
    [/\b(first ?name|fname|given ?name|forename)\b/, 'firstName'],
    [/\b(last ?name|lname|surname|family ?name)\b/, 'lastName'],
    [/\b(middle ?name)\b/, 'middleName'],
    [/\b(company|organi[sz]ation|business|employer|firm)\b/, 'company'],
    [/\b(job|position|designation|occupation|profession)\b/, 'jobTitle'],
    [/\b(qty|quantity|how many|count|seats|guests)\b/, 'quantity'],
    [/\b(amount|price|cost|total|salary|budget|fee|rate)\b/, 'amount'],
    [/\b(address ?(line)? ?(2|two)|apartment|apt|suite|unit|flat|floor)\b/, 'addressLine2'],
    [/\b(street|address ?(line)? ?(1|one))\b/, 'street'],
    [/\b(address|addr)\b/, 'address'],
    [/\b(city|town|village)\b/, 'city'],
    [/\b(state|province|region|county|prefecture)\b/, 'state'],
    [/\b(zip|postal|post ?code|postcode|pin ?code)\b/, 'postalCode'],
    [/\bcountry\b/, 'country'],
    [/\b(website|homepage|web ?site|url|link|portfolio)\b/, 'website'],
    [/\b(birth|dob|bday|birthday)\b/, 'birthdate'],
    [/\bage\b/, 'age'],
    [/\byear\b/, 'year'],
    [/\b(gender|sex)\b/, 'gender'],
    [/\b(product|item|project|event|post|article|page|course|task|file|book|blog) ?(name|title)\b/, 'title'],
    [/\b(full ?name|your ?name|name|contact ?person|customer|recipient)\b/, 'fullName'],
    [/\b(subject|headline|title|heading)\b/, 'title'],
    [/\b(slug|permalink)\b/, 'slug'],
    [/\b(tags?|keywords?|categories)\b/, 'tags'],
    [/\b(search|query|q|find)\b/, 'search'],
    [/\b(message|comments?|description|bio|about|notes?|body|content|summary|details|feedback|review|excerpt|story|text|enquiry|inquiry)\b/, 'paragraphs']
  ];

  var NUMERIC_KINDS = ['age', 'quantity', 'amount', 'year'];

  /** "billingFirst_name[0]" -> "billing first name 0" */
  function words(text) {
    return String(text || '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[_\-\[\].:/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function labelText(el) {
    var doc = el.ownerDocument;
    var parts = [];
    if (el.labels && el.labels.length) {
      for (var i = 0; i < el.labels.length; i++) parts.push(el.labels[i].textContent);
    } else {
      var wrapping = el.closest && el.closest('label');
      if (wrapping) parts.push(wrapping.textContent);
    }
    var ids = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
    ids.forEach(function (id) {
      var ref = doc.getElementById(id);
      if (ref) parts.push(ref.textContent);
    });
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  /** The human-readable name of a field, for the result summary. */
  function fieldLabel(el) {
    return (
      labelText(el) ||
      el.getAttribute('aria-label') ||
      el.getAttribute('placeholder') ||
      el.getAttribute('name') ||
      el.id ||
      el.tagName.toLowerCase()
    ).slice(0, 60);
  }

  function hints(el) {
    return words(
      [
        el.getAttribute('name'),
        el.id,
        el.getAttribute('placeholder'),
        el.getAttribute('aria-label'),
        el.getAttribute('title'),
        labelText(el)
      ]
        .filter(Boolean)
        .join(' ')
    );
  }

  function autocompleteKind(el) {
    var tokens = (el.getAttribute('autocomplete') || '').toLowerCase().split(/\s+/).filter(Boolean);
    for (var i = tokens.length - 1; i >= 0; i--) {
      var t = tokens[i];
      if (t.indexOf('cc-') === 0) return 'skip:payment';
      if (t === 'one-time-code') return 'skip:one-time code';
      if (AUTOCOMPLETE[t]) return AUTOCOMPLETE[t];
    }
    return null;
  }

  function hintKind(el) {
    var h = hints(el);
    if (!h) return null;
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(h)) return RULES[i][1];
    return null;
  }

  function isContentEditable(el) {
    var attr = el.getAttribute && el.getAttribute('contenteditable');
    return attr !== null && attr !== undefined && attr.toLowerCase() !== 'false';
  }

  function inputType(el) {
    return (el.getAttribute('type') || 'text').toLowerCase();
  }

  function isVisible(el) {
    var win = el.ownerDocument.defaultView;
    if (typeof el.checkVisibility === 'function') {
      return el.checkVisibility({ visibilityProperty: true, opacityProperty: false });
    }
    for (var node = el; node && node.nodeType === 1; node = node.parentElement || (node.getRootNode && node.getRootNode().host)) {
      if (node.hidden) return false;
      var style = win.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  }

  /**
   * Classifies a control. Returns { kind, control } or { skip: reason }.
   * `control` is 'text', 'select', 'checkbox', 'radio' or 'editable'.
   */
  function classify(el, options) {
    options = options || {};
    var tag = el.tagName;
    var control;
    if (tag === 'SELECT') control = 'select';
    else if (tag === 'TEXTAREA') control = 'text';
    else if (tag === 'INPUT') {
      var t = inputType(el);
      if (NEVER.indexOf(t) !== -1) return { skip: t === 'hidden' ? 'hidden' : t + ' field' };
      control = t === 'checkbox' || t === 'radio' ? t : 'text';
    } else if (isContentEditable(el)) control = 'editable';
    else return { skip: 'not a form field' };

    if (el.disabled) return { skip: 'disabled' };
    if (el.readOnly || el.getAttribute('aria-readonly') === 'true') return { skip: 'read-only' };
    if (!options.ignoreVisibility && !isVisible(el)) return { skip: 'hidden' };

    if (control === 'checkbox' || control === 'radio') return { kind: control, control: control };

    var fromAutocomplete = autocompleteKind(el);
    var fromHints = hintKind(el);
    if (fromAutocomplete && fromAutocomplete.indexOf('skip:') === 0) return { skip: fromAutocomplete.slice(5) };
    if (fromHints && fromHints.indexOf('skip:') === 0) return { skip: fromHints.slice(5) };

    if (control === 'select') {
      return { kind: fromAutocomplete || fromHints || 'select', control: 'select' };
    }

    if (tag === 'INPUT') {
      var type = inputType(el);
      if (type === 'password') {
        return options.fillPasswords ? { kind: 'password', control: 'text' } : { skip: 'password' };
      }
      if (type === 'number' || type === 'range') {
        var guess = fromAutocomplete || fromHints;
        return { kind: NUMERIC_KINDS.indexOf(guess) !== -1 ? guess : 'number', control: 'text' };
      }
      if (type === 'date' || type === 'month' || type === 'week' || type === 'time' || type === 'datetime-local' || type === 'color') {
        return { kind: type === 'date' && (fromAutocomplete || fromHints) === 'birthdate' ? 'birthdate' : INPUT_TYPES[type], control: 'text' };
      }
      if (INPUT_TYPES[type]) {
        // A type=email field is always an email; tel and url likewise.
        if (type === 'search') return { kind: fromAutocomplete || (fromHints && fromHints !== 'paragraphs' ? fromHints : 'search'), control: 'text' };
        return { kind: INPUT_TYPES[type], control: 'text' };
      }
    }

    var kind = fromAutocomplete || fromHints;
    var multiline = tag === 'TEXTAREA' || control === 'editable';
    if (!kind) kind = multiline ? 'paragraphs' : 'text';
    return { kind: kind, control: control };
  }

  /** The constraints a generator needs, read from the element. */
  function describe(el) {
    var tag = el.tagName;
    var isEditable = tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT';
    var max = tag === 'INPUT' || tag === 'TEXTAREA' ? el.maxLength : -1;
    var min = tag === 'INPUT' || tag === 'TEXTAREA' ? el.minLength : -1;
    return {
      tag: tag,
      type: tag === 'INPUT' ? inputType(el) : tag.toLowerCase(),
      multiline: tag === 'TEXTAREA' || isEditable,
      maxLength: max > 0 ? max : 0,
      minLength: min > 0 ? min : 0,
      min: el.getAttribute('min') || '',
      max: el.getAttribute('max') || '',
      step: el.getAttribute('step') || '',
      pattern: tag === 'INPUT' ? el.getAttribute('pattern') || '' : ''
    };
  }

  return {
    classify: classify,
    describe: describe,
    hints: hints,
    words: words,
    fieldLabel: fieldLabel,
    isVisible: isVisible,
    isContentEditable: isContentEditable
  };
});
