'use strict';

(function () {
  var ns = globalThis.LoremIpsumFiller;
  var statusEl = document.getElementById('status');
  var current = ns.settings.normalize({});

  function setStatus(text, kind) {
    statusEl.textContent = text;
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  async function getTabId() {
    var param = new URLSearchParams(location.search).get('tabId');
    if (param !== null) return Number(param);
    var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0] ? tabs[0].id : null;
  }

  function applyToForm(settings) {
    ['locale', 'length', 'textLang'].forEach(function (name) {
      var input = document.querySelector('input[name="' + name + '"][value="' + settings[name] + '"]');
      if (input) input.checked = true;
    });
    document.getElementById('length-custom').hidden = settings.length !== 'custom';
  }

  async function loadSettings() {
    var stored = await chrome.storage.sync.get('settings');
    current = ns.settings.normalize(stored.settings);
    applyToForm(current);
  }

  async function saveSetting(name, value) {
    var stored = await chrome.storage.sync.get('settings');
    var next = ns.settings.normalize(Object.assign({}, stored.settings, { [name]: value }));
    current = next;
    await chrome.storage.sync.set({ settings: next });
  }

  async function showShortcuts() {
    var commands = await chrome.commands.getAll();
    commands.forEach(function (command) {
      var kbd = document.querySelector('kbd[data-command="' + command.name + '"]');
      if (kbd && command.shortcut) {
        kbd.textContent = command.shortcut;
        kbd.hidden = false;
      }
    });
  }

  var tabIdPromise = getTabId();

  async function run(action) {
    var tabId = await tabIdPromise;
    if (typeof tabId !== 'number') {
      setStatus('No tab to fill.', 'error');
      return;
    }
    setStatus('Filling…');
    var result = await ns.runner.runInTab(chrome, tabId, action, { settings: current });
    document.body.dataset.filled = result && !result.error ? String(result.filled) : '';
    setStatus(ns.runner.summary(result), result && !result.error ? 'ok' : 'error');
  }

  document.getElementById('fill-page').addEventListener('click', function () {
    run({ scope: 'page' });
  });
  document.getElementById('fill-form').addEventListener('click', function () {
    run({ scope: 'form' });
  });
  document.getElementById('fill-field').addEventListener('click', function () {
    run({ scope: 'field', kind: 'auto' });
  });
  document.querySelectorAll('.chip[data-kind]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      run({ scope: 'field', kind: chip.dataset.kind });
    });
  });

  document.querySelectorAll('.prefs input[type="radio"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.checked) saveSetting(input.name, input.value);
    });
  });

  document.getElementById('open-options').addEventListener('click', function () {
    chrome.runtime.openOptionsPage();
  });
  document.getElementById('open-shortcuts').addEventListener('click', function () {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  Promise.all([loadSettings(), showShortcuts()]).then(function () {
    document.body.dataset.ready = 'true';
  });
})();
