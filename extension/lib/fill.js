/*
 * Puts values into the page. Values are set with the native value setter and
 * announced with "input" and "change" events, so React, Vue, Angular and
 * plain pages all see the change.
 *
 * This file never submits anything: it does not call submit() or
 * requestSubmit(), does not send key presses (no Enter) and never clicks a
 * button. Checkboxes and radios are the only controls it clicks, because
 * that is how frameworks detect their change.
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  if (typeof module === 'object' && module.exports) {
    require('./generators.js');
    require('./detect.js');
  }
  ns.fill = factory(ns);
  if (typeof module === 'object' && module.exports) module.exports = ns.fill;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (ns) {
  'use strict';

  var FIELD_SELECTOR = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
  // "Select", "-- Select city --", "[Choose]", "(none)" or only dashes. Leading
  // punctuation alone is not enough: "— Phones" is a real child category.
  var PLACEHOLDER_OPTION = /^[^\p{L}\p{N}]*((select|choose|pick|please|none|any)\b|$)/iu;
  var LOREM_KINDS = ['paragraphs', 'paragraph', 'sentence', 'text', 'title', 'search', 'tags'];

  /** Form controls in document order, including open shadow roots. */
  function collect(root) {
    var out = [];
    (function walk(node) {
      var all = node.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.matches(FIELD_SELECTOR)) {
          // Only the outermost contenteditable is a field; inner nodes are its content.
          var editableParent = el.parentElement && el.parentElement.closest('[contenteditable]:not([contenteditable="false"])');
          if (!(ns.detect.isContentEditable(el) && editableParent)) out.push(el);
        }
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    })(root);
    return out;
  }

  /** The focused element, looking inside shadow roots and same-origin frames. */
  function activeField(doc) {
    var el = doc.activeElement;
    for (var depth = 0; el && depth < 10; depth++) {
      if (el.shadowRoot && el.shadowRoot.activeElement) {
        el = el.shadowRoot.activeElement;
      } else if (el.tagName === 'IFRAME' || el.tagName === 'FRAME') {
        var inner;
        try {
          inner = el.contentDocument;
        } catch (e) {
          inner = null;
        }
        if (!inner || !inner.activeElement) break;
        el = inner.activeElement;
      } else break;
    }
    if (!el || el === doc.body || el === doc.documentElement) return null;
    // A click inside a rich text editor focuses its editing host.
    if (!el.matches(FIELD_SELECTOR)) {
      var host = el.closest && el.closest('[contenteditable]:not([contenteditable="false"])');
      return host || null;
    }
    if (ns.detect.isContentEditable(el)) {
      var outer = el;
      while (outer.parentElement && ns.detect.isContentEditable(outer.parentElement)) outer = outer.parentElement;
      return outer;
    }
    return el;
  }

  function nativeSetter(el, prop) {
    var win = el.ownerDocument.defaultView;
    var proto =
      el.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? win.HTMLSelectElement.prototype : win.HTMLInputElement.prototype;
    var desc = Object.getOwnPropertyDescriptor(proto, prop);
    return desc && desc.set;
  }

  function announce(el) {
    var win = el.ownerDocument.defaultView;
    el.dispatchEvent(new win.Event('input', { bubbles: true, composed: true }));
    el.dispatchEvent(new win.Event('change', { bubbles: true }));
  }

  function setValue(el, value) {
    var setter = nativeSetter(el, 'value');
    if (setter) setter.call(el, value);
    else el.value = value;
    announce(el);
  }

  function setEditable(el, text, multiline) {
    var doc = el.ownerDocument;
    var win = doc.defaultView;
    var parts = String(text).split(/\n{2,}/);
    var block = /^(DIV|ARTICLE|SECTION|MAIN|BODY|TD|LI|BLOCKQUOTE)$/.test(el.tagName);
    if (multiline && block && parts.length > 1) {
      var nodes = parts.map(function (p) {
        var para = doc.createElement('p');
        para.textContent = p;
        return para;
      });
      el.replaceChildren.apply(el, nodes);
    } else {
      el.textContent = text;
    }
    var InputEvt = typeof win.InputEvent === 'function' ? win.InputEvent : win.Event;
    el.dispatchEvent(new InputEvt('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' }));
  }

  function optionText(option) {
    return (option.label || option.textContent || '').trim();
  }

  function usableOptions(select) {
    var list = Array.prototype.filter.call(select.options, function (o) {
      if (o.disabled || (o.parentElement && o.parentElement.disabled)) return false;
      var text = optionText(o);
      if (o.value === '' || (text && PLACEHOLDER_OPTION.test(text))) return false;
      return true;
    });
    return list;
  }

  /** For country/state/city/gender selects, prefer the option matching the persona. */
  function personaOption(options, kind, ctx) {
    var p = ctx.persona();
    var wanted = {
      country: [p.country, p.countryCode],
      state: [p.state, p.stateCode],
      city: [p.city],
      gender: [p.gender, p.gender === 'male' ? 'Male' : 'Female', p.gender === 'male' ? 'M' : 'F'],
      honorific: [p.gender === 'male' ? 'Mr' : 'Ms']
    }[kind];
    if (!wanted) return null;
    var lower = wanted.filter(Boolean).map(function (w) {
      return String(w).toLowerCase();
    });
    for (var i = 0; i < options.length; i++) {
      var o = options[i];
      if (lower.indexOf(o.value.toLowerCase()) !== -1 || lower.indexOf(optionText(o).toLowerCase().replace(/\.$/, '')) !== -1) return o;
    }
    return null;
  }

  function fillSelect(el, kind, ctx) {
    var options = usableOptions(el);
    if (!options.length) return { skip: 'no options' };
    var chosen = [personaOption(options, kind, ctx) || ctx.rng.pick(options)];
    if (el.multiple && options.length > 1 && ctx.rng.chance(0.5)) {
      var other = ctx.rng.pick(options);
      if (chosen.indexOf(other) === -1) chosen.push(other);
    }
    if (el.multiple) {
      Array.prototype.forEach.call(el.options, function (o) {
        o.selected = chosen.indexOf(o) !== -1;
      });
      announce(el);
    } else {
      setValue(el, chosen[0].value);
    }
    return { value: chosen.map(optionText).join(', ') };
  }

  function setChecked(el, checked) {
    if (el.checked === checked) return;
    // A click is how React and other frameworks see a checkbox change. It is
    // only ever sent to checkbox and radio inputs, which cannot submit a form.
    if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) el.click();
  }

  function radioGroup(el) {
    var scope = el.form || el.getRootNode();
    var name = el.name;
    if (!name) return [el];
    return Array.prototype.filter.call(scope.querySelectorAll('input[type="radio"]'), function (r) {
      return r.name === name && (r.form || null) === (el.form || null);
    });
  }

  /**
   * Fills one element. `forcedKind` overrides detection (context menu
   * choices such as "Email" or "Lorem paragraph").
   */
  function fillElement(el, ctx, forcedKind, state) {
    state = state || { radios: [] };
    var s = ctx.settings;
    var info = ns.detect.classify(el, { fillPasswords: s.fillPasswords || forcedKind === 'password' });
    var label = ns.detect.fieldLabel(el);
    if (info.skip) return { status: 'skipped', reason: info.skip, label: label };

    if (info.control === 'checkbox') {
      if (forcedKind || s.checkboxes === 'leave') return { status: 'skipped', reason: 'checkbox left as is', label: label };
      setChecked(el, s.checkboxes === 'check' ? true : ctx.rng.chance(0.5));
      return { status: 'filled', kind: 'checkbox', label: label, value: el.checked ? 'checked' : 'unchecked' };
    }

    if (info.control === 'radio') {
      if (forcedKind || s.radios === 'leave') return { status: 'skipped', reason: 'radio left as is', label: label };
      var group = radioGroup(el);
      if (state.radios.indexOf(group[0]) !== -1) return null; // group already handled
      state.radios.push(group[0]);
      var enabled = group.filter(function (r) {
        return !r.disabled;
      });
      if (group.some(function (r) {
        return r.checked;
      }) || !enabled.length) return { status: 'skipped', reason: 'radio already chosen', label: el.name || label };
      var pick = ctx.rng.pick(enabled);
      setChecked(pick, true);
      return { status: 'filled', kind: 'radio', label: el.name || label, value: pick.value };
    }

    if (info.control === 'select') {
      if (forcedKind) return { status: 'skipped', reason: 'select list', label: label };
      if (!s.selects) return { status: 'skipped', reason: 'select left as is', label: label };
      var picked = fillSelect(el, info.kind, ctx);
      if (picked.skip) return { status: 'skipped', reason: picked.skip, label: label };
      return { status: 'filled', kind: 'select', label: label, value: picked.value };
    }

    var field = ns.detect.describe(el);
    var kind = info.kind;
    if (forcedKind && forcedKind !== 'auto') {
      // Typed inputs only accept their own format, so keep detection there.
      var typed = /^(number|range|date|time|datetime-local|month|week|color)$/.test(field.type);
      if (!typed) kind = forcedKind === 'name' ? 'fullName' : forcedKind === 'address' ? 'fullAddress' : forcedKind;
    }
    var value = ctx.value(kind, field);

    if (ctx.text.lang === 'urdu' && LOREM_KINDS.indexOf(kind) !== -1 && !el.hasAttribute('dir')) {
      el.setAttribute('dir', 'auto');
    }
    if (info.control === 'editable') setEditable(el, value, field.multiline);
    else setValue(el, value);
    return { status: 'filled', kind: kind, label: label, value: value };
  }

  function hasValue(el) {
    if (el.tagName === 'SELECT') return el.selectedIndex > 0 || (el.value !== '' && !el.options[0]);
    if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) return false;
    if (ns.detect.isContentEditable(el)) return el.textContent.trim() !== '';
    return el.value !== '';
  }

  /**
   * Runs one fill action in a document.
   *   action.scope: 'field' (the focused field), 'form' (its form) or 'page'
   *   action.kind:  for 'field', what to insert ('auto', 'sentence',
   *                 'paragraph', 'name', 'email', 'phone', 'address'...)
   * Returns a summary: { scope, filled, skipped, items, error? }.
   */
  function run(doc, action, settings, options) {
    action = action || {};
    var ctx = ns.generators.create(settings, options);
    var scope = action.scope || 'page';
    var result = { scope: scope, filled: 0, skipped: 0, items: [] };
    var focused = activeField(doc);
    var targets;

    if (scope === 'field') {
      if (!focused) {
        result.error = 'no-field';
        return result;
      }
      targets = [focused];
    } else if (scope === 'form') {
      var form = focused ? focused.form || focused.closest('form') : null;
      if (!form) {
        var forms = doc.forms;
        form = forms && forms.length === 1 ? forms[0] : null;
      }
      if (form) {
        targets = collect(form);
        // Not form.id: a field named "id" would be returned instead of the id.
        var formId = form.getAttribute('id');
        if (formId) {
          // Controls outside the form element that point to it with form="id".
          Array.prototype.forEach.call(doc.querySelectorAll('[form="' + formId.replace(/"/g, '\\"') + '"]'), function (el) {
            if (targets.indexOf(el) === -1) targets.push(el);
          });
        }
      } else {
        result.scope = 'page';
        targets = collect(doc);
      }
    } else {
      targets = collect(doc);
    }

    var state = { radios: [] };
    var useForced = scope === 'field' ? action.kind || 'auto' : null;
    targets.forEach(function (el, index) {
      var isRadio = el.tagName === 'INPUT' && el.type === 'radio';
      ctx.forField(isRadio ? 'radio:' + el.name : el.tagName + '|' + (el.id || el.getAttribute('name') || '') + '|' + index);
      if (scope !== 'field' && ctx.settings.skipFilled && hasValue(el)) {
        result.skipped++;
        result.items.push({ status: 'skipped', reason: 'already filled', label: ns.detect.fieldLabel(el) });
        return;
      }
      var r = fillElement(el, ctx, useForced === 'auto' ? null : useForced, state);
      if (!r) return;
      if (r.status === 'filled') result.filled++;
      else result.skipped++;
      result.items.push(r);
    });
    if (scope === 'field' && result.filled === 0) result.error = 'not-fillable';
    return result;
  }

  return { run: run, collect: collect, activeField: activeField, fillElement: fillElement, setValue: setValue };
});
