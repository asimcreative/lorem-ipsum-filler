/*
 * Service worker: right-click menu and keyboard shortcuts. Both give the
 * extension temporary activeTab access to the page, which is all it needs.
 */
importScripts('lib/runner.js');

var runner = globalThis.LoremIpsumFiller.runner;

var FIELD_KINDS = [
  ['auto', 'Auto-detect'],
  ['sentence', 'Lorem sentence'],
  ['paragraph', 'Lorem paragraph'],
  ['name', 'Name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['address', 'Address']
];

var COMMANDS = {
  'fill-field': { scope: 'field', kind: 'auto' },
  'fill-form': { scope: 'form' },
  'fill-page': { scope: 'page' }
};

function createMenus() {
  chrome.contextMenus.removeAll(function () {
    chrome.contextMenus.create({ id: 'field', title: 'Fill this field', contexts: ['editable'] });
    FIELD_KINDS.forEach(function (entry) {
      chrome.contextMenus.create({ id: 'field:' + entry[0], parentId: 'field', title: entry[1], contexts: ['editable'] });
    });
    chrome.contextMenus.create({ id: 'form', title: 'Fill this form', contexts: ['editable'] });
    chrome.contextMenus.create({ id: 'page', title: 'Fill all fields on this page', contexts: ['page', 'editable'] });
  });
}

function actionForMenu(menuItemId) {
  var id = String(menuItemId);
  if (id.indexOf('field:') === 0) return { scope: 'field', kind: id.slice(6) };
  if (id === 'form') return { scope: 'form' };
  if (id === 'page') return { scope: 'page' };
  return null;
}

/** Shows the number of filled fields (or "!") on the toolbar icon for a moment. */
function showBadge(tabId, result) {
  if (!chrome.action || typeof tabId !== 'number') return;
  var failed = !result || !!result.error;
  var text = failed ? '!' : String(Math.min(result.filled, 999));
  try {
    chrome.action.setBadgeBackgroundColor({ tabId: tabId, color: failed ? '#c5221f' : '#3b2fc9' });
    chrome.action.setBadgeText({ tabId: tabId, text: text });
    chrome.action.setTitle({ tabId: tabId, title: 'Lorem Ipsum Filler: ' + runner.summary(result) });
  } catch (e) {
    return;
  }
  setTimeout(function () {
    chrome.action.setBadgeText({ tabId: tabId, text: '' }).catch(function () {});
  }, 4000);
}

async function fill(tab, action, frameIds) {
  if (!tab || typeof tab.id !== 'number' || !action) return null;
  var result = await runner.runInTab(chrome, tab.id, action, { frameIds: frameIds });
  showBadge(tab.id, result);
  return result;
}

chrome.runtime.onInstalled.addListener(createMenus);

chrome.contextMenus.onClicked.addListener(function (info, tab) {
  var action = actionForMenu(info.menuItemId);
  // Run in the frame that was right-clicked, so fields inside iframes work.
  var frames = typeof info.frameId === 'number' ? [info.frameId] : undefined;
  fill(tab, action, frames);
});

chrome.commands.onCommand.addListener(function (command, tab) {
  var action = COMMANDS[command];
  if (!action) return;
  if (tab) {
    fill(tab, action);
    return;
  }
  chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
    fill(tabs[0], action);
  });
});

// Exposed for the smoke test, which cannot click menus or press shortcuts.
globalThis.LoremIpsumFillerBackground = { fill: fill, actionForMenu: actionForMenu, COMMANDS: COMMANDS, FIELD_KINDS: FIELD_KINDS };
