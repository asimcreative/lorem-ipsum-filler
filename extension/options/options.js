'use strict';

(function () {
  var ns = globalThis.LoremIpsumFiller;
  var form = document.getElementById('options');
  var statusEl = document.getElementById('status');
  var current = ns.settings.normalize({});
  var statusTimer = null;
  var sample = 0;

  function flash(text) {
    statusEl.textContent = text;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () {
      statusEl.textContent = '';
    }, 1800);
  }

  function render(settings) {
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.dataset.custom) {
        el.value = settings.custom[el.dataset.custom];
      } else if (el.type === 'radio') {
        el.checked = settings[el.name] === el.value;
      } else if (el.type === 'checkbox') {
        el.checked = !!settings[el.name];
      } else if (el.name && el.name in settings) {
        el.value = settings[el.name];
      }
    });
    document.getElementById('custom').hidden = settings.length !== 'custom';
    document.getElementById('seed').disabled = !settings.sameData;
    renderPreview(settings);
  }

  function read() {
    var raw = { custom: {} };
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.dataset.custom) raw.custom[el.dataset.custom] = el.value;
      else if (el.type === 'radio') {
        if (el.checked) raw[el.name] = el.value;
      } else if (el.type === 'checkbox') raw[el.name] = el.checked;
      else if (el.name) raw[el.name] = el.value;
    });
    return ns.settings.normalize(raw);
  }

  function renderPreview(settings) {
    // The preview uses the same code as the fill, with the seed when it is fixed.
    var options = Object.assign({}, settings);
    if (!settings.sameData) options = Object.assign(options, { sameData: true, seed: 'preview-' + sample });
    var ctx = ns.generators.create(options);
    var p = ctx.persona();
    var rows = [
      ['Name', p.fullName],
      ['Email', p.email],
      ['Phone', p.phone],
      ['Address', p.addressLines.join('\n')],
      ['Company', p.company + ' · ' + p.jobTitle],
      ['Website', p.website]
    ];
    var dl = document.getElementById('preview');
    dl.replaceChildren();
    rows.forEach(function (row) {
      var dt = document.createElement('dt');
      dt.textContent = row[0];
      var dd = document.createElement('dd');
      dd.textContent = row[1];
      dl.append(dt, dd);
    });
    var text = document.getElementById('preview-text');
    text.textContent = ctx.value('paragraphs', { multiline: true });
    text.dir = settings.textLang === 'urdu' ? 'rtl' : 'ltr';
    text.lang = settings.textLang === 'urdu' ? 'ur' : 'la';
  }

  async function save() {
    current = read();
    render(current);
    await chrome.storage.sync.set({ settings: current });
    flash('Saved');
  }

  async function renderShortcuts() {
    var list = document.getElementById('shortcuts');
    var commands = await chrome.commands.getAll();
    list.replaceChildren();
    commands
      .filter(function (c) {
        return c.name !== '_execute_action';
      })
      .forEach(function (c) {
        var li = document.createElement('li');
        var label = document.createElement('span');
        label.textContent = c.description;
        var kbd = document.createElement('kbd');
        kbd.textContent = c.shortcut || 'Not set';
        li.append(label, kbd);
        list.append(li);
      });
  }

  form.addEventListener('change', save);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
  });

  document.getElementById('resample').addEventListener('click', function () {
    sample++;
    renderPreview(current);
  });

  document.getElementById('reset').addEventListener('click', async function () {
    current = ns.settings.normalize({});
    await chrome.storage.sync.set({ settings: current });
    render(current);
    flash('Defaults restored');
  });

  document.getElementById('open-shortcuts').addEventListener('click', function () {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  chrome.storage.sync.get('settings').then(function (stored) {
    current = ns.settings.normalize(stored.settings);
    render(current);
    document.body.dataset.ready = 'true';
  });
  renderShortcuts();
})();
