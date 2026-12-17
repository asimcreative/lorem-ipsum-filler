'use strict';

// End-to-end smoke test: loads the unpacked extension in Chromium, serves the
// demo page (index.html) and drives the popup, the service worker and the
// options page against it.
// Usage: npm run smoke   (SMOKE_SCREENSHOTS=<dir> saves screenshots, HEADED=1 shows the browser)
//
// Playwright cannot click the toolbar button, open the right-click menu or
// press extension shortcuts, so a temporary copy of the extension gets a host
// permission for http://127.0.0.1/* in place of the activeTab grant those give.
// The shipped manifest is not changed.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const shotDir = process.env.SMOKE_SCREENSHOTS || '';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

/** Serves index.html and the extension folder, which the demo page uses. */
function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = path.join(root, rel);
    const allowed = rel === 'index.html' || (file.startsWith(path.join(root, 'extension') + path.sep) && fs.existsSync(file));
    if (!allowed) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function prepareExtension() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lif-ext-'));
  fs.cpSync(path.join(root, 'extension'), dir, { recursive: true });
  const manifestPath = path.join(dir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.host_permissions = ['http://127.0.0.1/*'];
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  return dir;
}

/** Playwright's own Chromium if installed, else any Playwright-managed build on this machine. */
function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  try {
    if (fs.existsSync(chromium.executablePath())) return undefined;
  } catch (e) {
    /* fall through */
  }
  const cache =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    (process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
      : path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright'));
  if (!fs.existsSync(cache)) return undefined;
  const builds = fs
    .readdirSync(cache)
    .filter((name) => /^chromium-\d+$/.test(name))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
  for (const build of builds) {
    const hit = [
      path.join(cache, build, 'chrome-win64', 'chrome.exe'),
      path.join(cache, build, 'chrome-win', 'chrome.exe'),
      path.join(cache, build, 'chrome-linux', 'chrome'),
      path.join(cache, build, 'chrome-linux64', 'chrome'),
      path.join(cache, build, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium')
    ].find((p) => fs.existsSync(p));
    if (hit) return hit;
  }
  return undefined;
}

const t0 = Date.now();
function step(msg) {
  console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${msg}`);
}

async function shot(page, name, fullPage = true) {
  if (!shotDir) return;
  fs.mkdirSync(shotDir, { recursive: true });
  await page.screenshot({ path: path.join(shotDir, `${name}.png`), fullPage });
}

/** Values of the demo form fields the test checks. */
function readForm(page) {
  return page.evaluate(() => {
    const v = (id) => document.getElementById(id).value;
    return {
      first: v('first-name'),
      last: v('last-name'),
      email: v('email'),
      phone: v('phone'),
      username: v('username'),
      password: v('password'),
      street: v('street'),
      city: v('city'),
      province: v('province'),
      postal: v('postal'),
      country: v('country'),
      company: v('company'),
      website: v('website'),
      dob: v('dob'),
      title: v('post-title'),
      slug: v('slug'),
      excerpt: v('excerpt'),
      content: v('content'),
      editorParagraphs: document.querySelectorAll('#editor p').length,
      guests: v('guests'),
      budget: v('budget'),
      plan: (document.querySelector('input[name=plan]:checked') || {}).value || '',
      newsletter: document.getElementById('newsletter').checked,
      message: v('message'),
      submitted: document.getElementById('demo-form').dataset.submitted || '',
      href: location.href
    };
  });
}

async function main() {
  const server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const extDir = prepareExtension();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lif-profile-'));
  const executablePath = findChromium();

  const context = await chromium.launchPersistentContext(profile, {
    headless: !process.env.HEADED,
    executablePath,
    args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`]
  });

  try {
    let [worker] = context.serviceWorkers();
    if (!worker) worker = await context.waitForEvent('serviceworker');
    const extensionId = new URL(worker.url()).host;
    step(`browser: Chromium ${context.browser() ? context.browser().version() : ''} (${executablePath || 'playwright default'})`);
    step(`extension id: ${extensionId}`);

    // Shortcuts that clash with the browser are silently dropped, so check them.
    const commands = await worker.evaluate(() => chrome.commands.getAll());
    const own = commands.filter((c) => c.name !== '_execute_action');
    assert.equal(own.length, 3);
    for (const command of own) assert.ok(command.shortcut, `shortcut for ${command.name}`);
    step(`shortcuts: ${own.map((c) => `${c.name}=${c.shortcut}`).join(', ')}`);

    // Context menu items exist (update() rejects unknown ids).
    const menuIds = ['field', 'field:auto', 'field:sentence', 'field:paragraph', 'field:name', 'field:email', 'field:phone', 'field:address', 'form', 'page'];
    const missing = await worker.evaluate(async (ids) => {
      const out = [];
      for (const id of ids) {
        try {
          await chrome.contextMenus.update(id, {});
        } catch (e) {
          out.push(id);
        }
      }
      return out;
    }, menuIds);
    assert.deepEqual(missing, []);
    step(`context menu items: ${menuIds.length}`);

    const page = await context.newPage();
    await page.setViewportSize({ width: 1100, height: 900 });
    page.on('pageerror', (err) => console.error('page error:', err.message));
    await page.goto(base);
    // The published demo page has no password field, so it can't be mistaken
    // for a sign-in page. Add one here to check that password fields stay empty.
    await page.evaluate(() => {
      const input = document.createElement('input');
      Object.assign(input, { id: 'password', name: 'password', type: 'password', autocomplete: 'new-password' });
      input.setAttribute('aria-label', 'Password');
      document.getElementById('username').closest('.fields').append(input);
    });
    const tabId = await worker.evaluate(async (url) => {
      const tabs = await chrome.tabs.query({});
      const tab = tabs.find((t) => t.url === url);
      return tab ? tab.id : null;
    }, base);
    assert.ok(Number.isInteger(tabId), 'demo tab id');

    // Popup in its own window, so the demo tab stays the active tab of its window.
    const helper = await context.newPage();
    await helper.goto(`chrome-extension://${extensionId}/popup/popup.html?tabId=-1`);
    const popupUrl = `chrome-extension://${extensionId}/popup/popup.html?tabId=${tabId}`;
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      helper.evaluate((url) => chrome.windows.create({ url, width: 400, height: 720 }), popupUrl)
    ]);
    await helper.close();
    popup.on('pageerror', (err) => console.error('popup error:', err.message));
    await popup.waitForSelector('body[data-ready="true"]');
    await popup.setViewportSize({ width: 360, height: 640 });
    assert.equal(await popup.getAttribute('.credit a', 'href'), 'https://www.asimsaleem.dev');
    assert.equal(await popup.textContent('.credit'), 'Developed by Asim Saleem');
    const kbds = await popup.$$eval('kbd[data-command]:not([hidden])', (els) => els.map((e) => e.textContent));
    assert.equal(kbds.length, 3, 'popup shows the three shortcuts');
    await shot(popup, 'popup-light', false);
    await popup.emulateMedia({ colorScheme: 'dark' });
    await shot(popup, 'popup-dark', false);
    await popup.emulateMedia({ colorScheme: 'light' });

    // Switch to Pakistani data from the popup and check that it is saved.
    await popup.check('input[name=locale][value=pk]', { force: true });
    await popup.waitForFunction(async () => (await chrome.storage.sync.get('settings')).settings?.locale === 'pk');
    step('popup: locale switched to Pakistani and saved');

    // Fill all fields on the page from the popup.
    await page.bringToFront();
    await popup.click('#fill-page');
    await popup.waitForSelector('#status.ok, #status.error');
    const status = await popup.textContent('#status');
    step(`popup fill page: "${status}"`);
    assert.match(status, /^Filled \d+ fields/);
    let form = await readForm(page);
    assert.match(form.email, /^[a-z]+\.[a-z]+\d{0,2}@example\.com$/);
    assert.match(form.phone, /^03[0-4]\d \d{7}$/);
    assert.equal(form.country, 'PK');
    assert.ok(form.province, 'province chosen');
    assert.match(form.postal, /^\d{5}$/);
    assert.equal(form.password, '', 'password left empty');
    assert.equal(form.newsletter, false, 'checkbox left as is');
    assert.ok(form.plan, 'one radio picked');
    assert.ok(form.content.split('\n\n').length >= 2, 'textarea has paragraphs');
    assert.ok(form.editorParagraphs >= 2, 'contenteditable has paragraphs');
    assert.ok(form.excerpt.length <= 160);
    assert.match(form.slug, /^[a-z0-9-]+$/);
    assert.ok(Number(form.guests) >= 1 && Number(form.guests) <= 8);
    assert.equal(Number(form.budget) % 5000, 0);
    assert.match(form.website, /^https:\/\/example\.com\//);
    assert.equal(form.submitted, '', 'form was not submitted');
    assert.equal(form.href, base, 'no navigation');
    step(`filled: ${form.first} ${form.last} <${form.email}> ${form.phone}, ${form.city} ${form.postal}`);
    await shot(page, 'demo-filled-pk');

    // Insert into the focused field from a popup chip.
    await page.focus('#message');
    await popup.click('.chip[data-kind="email"]');
    await page.waitForFunction(() => /@example\.com$/.test(document.getElementById('message').value));
    assert.match(await popup.textContent('#status'), /^Filled 1 field$/);
    step('popup chip: email inserted into the focused textarea');

    // Options page: International, international phone format, same data every time.
    const options = await context.newPage();
    await options.goto(`chrome-extension://${extensionId}/options/options.html`);
    await options.waitForSelector('body[data-ready="true"]');
    assert.equal(await options.getAttribute('.credit a', 'href'), 'https://www.asimsaleem.dev');
    await options.check('input[name=locale][value=intl]', { force: true });
    await options.selectOption('#phoneFormat', 'international');
    await options.check('input[name=sameData]');
    await options.fill('#seed', 'smoke');
    await options.press('#seed', 'Tab');
    await options.waitForFunction(async () => {
      const s = (await chrome.storage.sync.get('settings')).settings;
      return s && s.locale === 'intl' && s.phoneFormat === 'international' && s.sameData && s.seed === 'smoke';
    });
    assert.match(await options.textContent('#preview'), /\+(1|44) /);
    await options.reload();
    await options.waitForSelector('body[data-ready="true"]');
    assert.equal(await options.isChecked('input[name=sameData]'), true, 'options persist after reload');
    assert.equal(await options.inputValue('#seed'), 'smoke');
    step('options saved and persisted');
    await options.setViewportSize({ width: 1000, height: 900 });
    await shot(options, 'options-light');
    await options.emulateMedia({ colorScheme: 'dark' });
    await shot(options, 'options-dark');
    await options.close();

    // Service worker path (as used by the right-click menu and shortcuts).
    await page.bringToFront();
    await page.click('#demo-clear');
    await page.focus('#first-name');
    const viaWorker = await worker.evaluate((id) => LoremIpsumFillerBackground.fill({ id }, { scope: 'form' }), tabId);
    assert.equal(viaWorker.scope, 'form');
    const first = await readForm(page);
    assert.match(first.phone, /^\+(1 \d{3} 555 01\d{2}|44 7700 900\d{3})$/);
    assert.ok(['US', 'GB'].includes(first.country));
    await worker.evaluate((id) => LoremIpsumFillerBackground.fill({ id }, { scope: 'form' }), tabId);
    const second = await readForm(page);
    assert.deepEqual(second, first, 'same seed, same data');
    assert.equal(second.submitted, '');
    step(`worker fill form: ${viaWorker.filled} filled, repeatable with a seed (${first.email})`);

    // Fill a single field with a chosen kind, as the context menu does.
    await page.focus('#post-title');
    const single = await worker.evaluate((id) => LoremIpsumFillerBackground.fill({ id }, { scope: 'field', kind: 'paragraph' }), tabId);
    assert.equal(single.filled, 1);
    assert.ok((await page.inputValue('#post-title')).length <= 70);
    const badge = await worker.evaluate((id) => chrome.action.getBadgeText({ tabId: id }), tabId);
    assert.equal(badge, '1');
    step('worker fill field: paragraph inserted, badge shows 1');

    // No focused field: a friendly message, not an exception.
    await page.evaluate(() => document.activeElement.blur());
    const noField = await worker.evaluate((id) => LoremIpsumFillerBackground.fill({ id }, { scope: 'field', kind: 'auto' }), tabId);
    assert.equal(noField.error, 'no-field');

    // The demo page's own button fills the form without the extension.
    await page.click('#demo-clear');
    await page.check('input[name=demo-locale][value=pk]');
    await page.click('#demo-fill');
    const demo = await readForm(page);
    assert.match(demo.phone, /^03[0-4]\d \d{7}$/);
    assert.match(await page.textContent('#demo-result'), /^Filled \d+ fields/);
    assert.equal(demo.submitted, '');
    step('demo page button works on its own');
    await page.setViewportSize({ width: 360, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, `no horizontal scroll at 360px (${overflow}px)`);
    await shot(page, 'demo-360');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 1100, height: 900 });
    await shot(page, 'demo-dark', false);

    // Restricted pages give a clear message.
    const blocked = await context.newPage();
    await blocked.goto('chrome://version/');
    const blockedId = await worker.evaluate(async () => {
      const tabs = await chrome.tabs.query({});
      const t = tabs.find((x) => !x.url);
      return t ? t.id : null;
    });
    const restricted = await worker.evaluate((id) => LoremIpsumFillerBackground.fill({ id }, { scope: 'page' }), blockedId);
    // Without the activeTab grant Chrome reports missing access rather than
    // the chrome:// restriction; both map to a readable message.
    assert.ok(['restricted', 'no-access'].includes(restricted.error), JSON.stringify(restricted));
    assert.ok(restricted.message && !/undefined/.test(restricted.message));
    step(`restricted page: "${restricted.message}"`);

    console.log('smoke test passed');
  } finally {
    // Chromium on Windows can take a long time to shut down gracefully.
    await Promise.race([context.close(), new Promise((resolve) => setTimeout(resolve, 5000))]);
    server.close();
    for (const dir of [extDir, profile]) {
      try {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
      } catch (e) {
        // A lingering browser process may still hold the profile; it is a temp dir.
      }
    }
  }
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  }
);
