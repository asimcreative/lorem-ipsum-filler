/*
 * Runs a fill action in a tab: injects the fill scripts with
 * chrome.scripting (allowed by the activeTab grant that a toolbar click,
 * context menu click or keyboard shortcut gives) and then calls them.
 * Shared by the service worker and the popup.
 */
(function (root, factory) {
  var ns = (root.LoremIpsumFiller = root.LoremIpsumFiller || {});
  ns.runner = factory();
  if (typeof module === 'object' && module.exports) module.exports = ns.runner;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LIB_FILES = ['lib/random.js', 'lib/lorem.js', 'lib/data.js', 'lib/settings.js', 'lib/generators.js', 'lib/detect.js', 'lib/fill.js'];

  var MESSAGES = {
    'no-field': 'Click into a text field first, then try again.',
    'not-fillable': 'The focused field cannot be filled (password, payment, read-only or hidden).',
    restricted: 'Browser pages, extension stores and the PDF viewer cannot be filled by any extension.',
    'no-access': 'No access to this tab yet. Click the toolbar button or use the right-click menu on the page.',
    failed: 'Could not fill this page.'
  };

  /** Runs inside the page (isolated world). Must stay self-contained. */
  function pageEntry(action, settings) {
    return globalThis.LoremIpsumFiller.fill.run(document, action, settings);
  }

  function errorCode(err) {
    var text = String((err && err.message) || err || '');
    if (/cannot be scripted|chrome:\/\/|edge:\/\/|extensions gallery|webstore|chrome-extension:\/\/|devtools/i.test(text)) return 'restricted';
    if (/permission|host|activeTab|Cannot access contents/i.test(text)) return 'no-access';
    return 'failed';
  }

  async function loadSettings(chromeApi) {
    var stored = await chromeApi.storage.sync.get('settings');
    return (stored && stored.settings) || {};
  }

  /**
   * action: { scope: 'field' | 'form' | 'page', kind?: string }
   * options.frameIds: frames to run in (defaults to the top frame).
   * Resolves to the fill summary, or { error, message } on failure.
   */
  async function runInTab(chromeApi, tabId, action, options) {
    options = options || {};
    var target = { tabId: tabId };
    if (options.frameIds && options.frameIds.length) target.frameIds = options.frameIds;
    try {
      var settings = options.settings || (await loadSettings(chromeApi));
      await chromeApi.scripting.executeScript({ target: target, files: LIB_FILES });
      var results = await chromeApi.scripting.executeScript({ target: target, func: pageEntry, args: [action, settings] });
      var result = results && results[0] && results[0].result;
      if (!result) return { error: 'failed', message: MESSAGES.failed };
      if (result.error) result.message = MESSAGES[result.error] || MESSAGES.failed;
      return result;
    } catch (err) {
      var code = errorCode(err);
      return { error: code, message: MESSAGES[code], detail: String((err && err.message) || err) };
    }
  }

  /** "Filled 12 fields, skipped 3 (password, hidden)" */
  function summary(result) {
    if (!result) return MESSAGES.failed;
    if (result.error) return result.message || MESSAGES[result.error] || MESSAGES.failed;
    var parts = ['Filled ' + result.filled + ' field' + (result.filled === 1 ? '' : 's')];
    if (result.scope === 'form') parts[0] += ' in this form';
    if (result.skipped) {
      var reasons = [];
      (result.items || []).forEach(function (item) {
        if (item.status === 'skipped' && reasons.indexOf(item.reason) === -1) reasons.push(item.reason);
      });
      parts.push('skipped ' + result.skipped + (reasons.length ? ' (' + reasons.slice(0, 3).join(', ') + ')' : ''));
    }
    return parts.join(', ');
  }

  return { LIB_FILES: LIB_FILES, MESSAGES: MESSAGES, runInTab: runInTab, summary: summary, errorCode: errorCode, pageEntry: pageEntry };
});
