# Lorem Ipsum Filler: fill forms with placeholder text and fake data (Chrome extension)

Lorem Ipsum Filler is a free, open-source Chrome extension for front-end developers, designers and QA testers that fills the focused field, one form or every field on a page with **lorem ipsum placeholder text** and **realistic fake data** (names, example.com emails, phone numbers, addresses, companies, dates, numbers) in International or Pakistani format. It never submits a form. Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).

[![CI](https://github.com/asimcreative/lorem-ipsum-filler/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/lorem-ipsum-filler/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Manifest V3](https://img.shields.io/badge/manifest-v3-4f3fe0.svg)](extension/manifest.json) [![Permissions](https://img.shields.io/badge/permissions-activeTab%20%C2%B7%20scripting%20%C2%B7%20contextMenus%20%C2%B7%20storage-6d5dfc.svg)](#permissions) [![Live demo](https://img.shields.io/badge/demo-live-157f3b.svg)](https://asimcreative.github.io/lorem-ipsum-filler/)

**Live demo:** [asimcreative.github.io/lorem-ipsum-filler](https://asimcreative.github.io/lorem-ipsum-filler/) has a realistic test form and a button that runs the same fill code right in the page, so you can see what the extension does before you install it.

**Install:** `git clone https://github.com/asimcreative/lorem-ipsum-filler.git`, then load the `extension` folder unpacked ([steps below](#install)). It is not on the Chrome Web Store yet.

| Popup, light theme | Popup, dark theme |
| --- | --- |
| ![Lorem Ipsum Filler popup with International or Pakistani data, length and text options and buttons to fill the page, the form or the focused field](docs/popup-light.png) | ![Lorem Ipsum Filler popup in dark theme](docs/popup-dark.png) |

Built for front-end developers, designers, QA testers and anyone who builds or tests forms: signup and checkout pages, contact forms, CMS editors, admin panels. Instead of typing `test`, `asdf` and `a@a.com` again, right-click and pick **Fill this form**.

## Features

- **Fill the focused field, this form or the whole page** from the popup, the right-click menu or a keyboard shortcut.
- **Smart field detection.** Reads the input type, `autocomplete` token, `name`, `id`, placeholder, `aria-label`, `title` and label text, then picks a matching value: first, last or full name, email, phone, street, apartment, city, state or province, postal code, country, company, job title, website, username, date of birth, age, quantity, price, title, slug, tags, search terms or paragraphs.
- **One consistent fake person per fill.** The email matches the name, the city matches the province and postal code, and the phone matches the country. Country, province and gender drop-downs pick the option that matches.
- **International and Pakistani data.**
  - International: names from many cultures, US and UK addresses, and phone numbers only from ranges reserved for fiction: `(512) 555-0100` to `555-0199` in the US and `07700 900000` to `900999` in the UK.
  - Pakistani: common Pakistani names, `03XX XXXXXXX` mobile numbers (or `+92 3XX XXXXXXX`), addresses such as *House 24, Street 7, Gulshan-e-Iqbal Block 13-D* in real cities with their province (Karachi, Sindh; Lahore, Punjab; Islamabad Capital Territory; Peshawar, Khyber Pakhtunkhwa; Quetta, Balochistan...) and 5-digit postal codes.
- **Lorem ipsum with control over length.** Short, medium and long presets, or custom words per sentence, sentences per paragraph and paragraphs per text area. Optionally start with the classic "Lorem ipsum dolor sit amet".
- **Urdu placeholder text** (اردو) for testing right-to-left layouts. Fields filled with Urdu text get `dir="auto"` if they have no direction set.
- **Respects the field's rules:** `maxlength`, `minlength`, `min`, `max`, `step`, simple `pattern` attributes (such as `[0-9]{5}` or `[A-Z]{3}-\d{4}`), and the formats of `date`, `time`, `datetime-local`, `month`, `week`, `color`, `number` and `range` inputs.
- **Works with React, Vue, Angular and plain pages.** Values are set through the native value setter and announced with `input` and `change` events, so controlled inputs pick them up. Rich text editors (`contenteditable`) get real paragraphs.
- **Same data every time** (optional): a seed makes every fill repeatable, for screenshots, demos and bug reports.
- **Never submits.** See [Safety](#safety).
- **Private.** No network requests, no analytics, no remote code. Light and dark themes follow your system.

## Install

The extension is not on a web store yet. Load it unpacked:

1. Download or clone this repository.
2. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the `extension` folder.
5. Pin **Lorem Ipsum Filler** from the puzzle-piece menu.

To use it on local `file://` pages, open the extension's **Details** and turn on **Allow access to file URLs**.

## Usage

### Right-click menu

Right-click inside any text field:

| Menu item | What it does |
| --- | --- |
| Fill this field → Auto-detect | Picks a value that fits the field |
| Fill this field → Lorem sentence / Lorem paragraph | Inserts placeholder text |
| Fill this field → Name / Email / Phone / Address | Inserts that value, whatever the field looks like |
| Fill this form | Fills every field of the form around the field you clicked |
| Fill all fields on this page | Fills every visible field on the page (also on the page background menu) |

The menu works inside iframes too: the fill runs in the frame you right-clicked.

### Keyboard shortcuts

| Action | Default shortcut |
| --- | --- |
| Fill the focused field (auto-detect) | `Alt+Shift+H` |
| Fill the form around the focused field | `Alt+Shift+O` |
| Fill all fields on the page | `Alt+Shift+Y` |

Change them at `chrome://extensions/shortcuts` (the popup and options page have a link). On macOS, Chrome shows Alt as Option.

### Popup

The popup has the three fill buttons with their shortcuts, quick switches for **International / Pakistani** data, **Short / Medium / Long** text and **Lorem ipsum / Urdu**, and chips to insert a sentence, paragraph, name, email, phone or address into the focused field. After a fill it shows how many fields were filled and why any were skipped. The toolbar icon also shows the count for a few seconds.

### Options

| Option | Default |
| --- | --- |
| Locale: International or Pakistani | International |
| Phone format: local (`0300 0000000`) or international (`+92 300 0000000`) | Local |
| Email domain: `example.com`, `example.org` or `example.net` | `example.com` |
| Text language: Lorem ipsum or Urdu | Lorem ipsum |
| Length: short, medium, long or custom | Medium |
| Start with "Lorem ipsum dolor sit amet" | On |
| Checkboxes: leave, tick all, tick at random | Leave |
| Radio buttons: pick one when none is chosen, or leave | Pick one |
| Choose an option in drop-down lists | On |
| Keep fields that already have a value | Off |
| Fill password fields with a dummy password | Off |
| Same data every time, with a seed | Off |

A live preview on the options page shows a sample person and paragraph with your settings. Settings sync with your browser profile.

## Safety

- **Forms are never submitted.** The extension never calls `submit()` or `requestSubmit()`, never sends key presses (so no Enter), and never clicks a button. The only controls it clicks are checkboxes and radio buttons, because that is how frameworks detect their change, and those cannot submit a form. A unit test fills a whole form with every option turned on and checks that no submit event fired, no submit method was called and no key or button event happened.
- **Sensitive fields are skipped:** payment card numbers, CVC and expiry (by `autocomplete="cc-*"` or by name), one-time codes, captchas, file inputs, hidden, disabled and read-only fields. Passwords are skipped unless you turn them on.
- **Emails only use reserved domains** (`example.com`, `example.org`, `example.net`), which can never receive mail.
- Hidden honeypot fields (hidden with CSS or the `hidden` attribute) are left empty, so spam filters on your own forms behave as they would for a person.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `activeTab` | Temporary access to the current tab, only after you click the toolbar button, a menu item or press a shortcut. |
| `scripting` | Runs the fill code in that tab with `chrome.scripting.executeScript`. |
| `contextMenus` | Adds the right-click menu items. |
| `storage` | Saves your settings (`chrome.storage.sync`). |

There are no host permissions and no content scripts that run on every page. The extension cannot see any page until you use it there.

## Privacy

Nothing leaves your browser. The extension makes no network requests, has no analytics or tracking, and loads no remote code. The only thing it stores is your settings. Details are in [PRIVACY.md](PRIVACY.md).

## How it works

1. A click, menu item or shortcut gives the extension `activeTab` access to the tab.
2. `lib/runner.js` injects the fill scripts into the page's isolated world (they cannot touch the page's own JavaScript) and calls `LoremIpsumFiller.fill.run(document, action, settings)`.
3. `lib/fill.js` collects the form controls (including open shadow roots), and `lib/detect.js` classifies each one.
4. `lib/generators.js` creates one fake person and values for every field. Each field gets its own random stream derived from one seed, so with "Same data every time" a field always gets the same value.
5. Values are written with the native setter and announced with `input` and `change` events.

| File | Role |
| --- | --- |
| `extension/lib/random.js` | Seedable random generator (mulberry32) |
| `extension/lib/lorem.js` | Lorem ipsum and Urdu words, sentences, paragraphs, titles, length fitting |
| `extension/lib/data.js` | Names, streets, cities, provinces, postal codes, companies, job titles |
| `extension/lib/settings.js` | Defaults, validation and length presets |
| `extension/lib/generators.js` | Persona, numbers, dates, patterns, min/max length |
| `extension/lib/detect.js` | Field classification and skip rules |
| `extension/lib/fill.js` | Writing values into the page |
| `extension/lib/runner.js` | Injection and error messages, shared by the popup and service worker |
| `extension/background.js` | Right-click menu, shortcuts and badge |

## FAQ

### Will it submit my form or place an order?

No. It only fills fields. You press the submit button yourself. See [Safety](#safety).

### What data does the extension read, and does it send anything?

It runs only when you click the toolbar button, a menu item or a shortcut, and only on that tab, where it reads the form fields it fills. It makes no network requests, has no analytics, loads no remote code and stores nothing but your settings.

### How do I install it from GitHub?

It is not on the Chrome Web Store yet. Download or clone this repository, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension` folder. Full steps are in [Install](#install).

### What are the keyboard shortcuts?

`Alt+Shift+H` fills the focused field, `Alt+Shift+O` fills the form around it and `Alt+Shift+Y` fills every field on the page. Details are in [Keyboard shortcuts](#keyboard-shortcuts).

### Which browsers are supported?

Chrome, Edge, Brave and other Chromium browsers version 110 or newer (Manifest V3). Firefox and Safari are not supported.

### Can the fake phone numbers belong to real people?

The International numbers come from ranges reserved for fiction in the US and UK, so they are never assigned. Pakistan has no such reserved range, so Pakistani numbers use real network prefixes with random digits and could match a real number. Do not call or message them, and use them only in test environments.

### Why are emails always `@example.com`?

`example.com`, `example.org` and `example.net` are reserved for documentation and testing. A confirmation email sent to them goes nowhere, so a test signup can never spam a real person.

### A field got the wrong kind of value. What can I do?

Right-click it and choose the exact value under **Fill this field**. Detection relies on the field's type, `autocomplete`, name, label and placeholder; adding the right `autocomplete` token to your own forms is the most reliable fix and also helps browser autofill.

### Does it work with React, Vue or Angular forms?

Yes. Values are set through the native setter and followed by `input` and `change` events, which is what these frameworks listen for. Checkboxes and radios are toggled with a click event for the same reason.

### Does it fill fields inside iframes?

With the right-click menu, yes: the fill runs in the frame you clicked. Keyboard shortcuts and the popup work on the top page and on same-origin frames that contain the focused field.

### Can I get the same data every time?

Turn on **Same data every time** in the options and set a seed. The same form then gets identical values on every fill.

### I need CNIC numbers, IBANs or other Pakistani KYC test data.

Try the sibling extension [PK Test Data Filler](https://github.com/asimcreative/pk-test-data-filler), which focuses on Pakistani identity and banking formats. Lorem Ipsum Filler focuses on placeholder text and general contact data.

### Why does my shortcut not work?

Another extension or the browser may already use it. Open `chrome://extensions/shortcuts` and pick a different one. Chrome reserves some combinations, for example `Alt+Shift+A`, `Alt+Shift+I` and `Alt+Shift+T`.

## Limitations

- Browser pages (`chrome://`, `edge://`), extension stores and the built-in PDF viewer cannot be filled by any extension.
- Closed shadow roots and cross-origin iframes (except through the right-click menu) are out of reach.
- Complex `pattern` attributes (groups, alternation, negated classes) are not sampled; the normal value is used instead.
- Custom drop-downs built from `div` elements are not real `select` elements and are not changed.
- Some rich text editors keep their own document model and may need a click into the editor after filling.

## Development

Requirements: Node 22 or newer.

```bash
npm install
npm test          # unit tests (node:test + jsdom)
npm run smoke     # end-to-end test in Chromium via Playwright
npm run icons     # re-render extension/icons from assets/icon.svg
npm run zip       # build dist/lorem-ipsum-filler-<version>.zip
```

There is no build step: the files in `extension/` are what the browser loads, and `index.html` loads the same `extension/lib` scripts for the live demo.

`npm test` covers the random generator, lorem text and length fitting, International and Pakistani formats, numbers, dates and patterns, field detection on a fixture form, filling (including shadow DOM, `contenteditable`, radios, selects, `form=""` controls and the never-submit guard), settings validation, the runner's error messages, the service worker's menu and shortcut wiring, and a manifest guard (permissions, referenced files, the developer credit and no network code).

`npm run smoke` serves the demo page, loads the unpacked extension in Playwright's Chromium and checks that all three shortcuts were assigned, all menu items exist, the popup fills the page with Pakistani data, chips insert into the focused field, options persist, the seed makes fills repeatable, the badge updates, the demo page's own button works, there is no horizontal scroll at 360px and the form is never submitted. Because automation cannot click the toolbar button, the test copy of the extension gets a host permission for `http://127.0.0.1/*` in place of the `activeTab` grant; the shipped manifest is unchanged. Set `HEADED=1` to watch it, `SMOKE_SCREENSHOTS=<dir>` to save screenshots, or `CHROMIUM_PATH` to use a specific Chromium build. Branded Google Chrome no longer accepts `--load-extension`, so use Playwright's Chromium (`npx playwright install chromium`).

## Packaging

```bash
npm run zip
```

Creates `dist/lorem-ipsum-filler-<version>.zip` with the contents of `extension/`, ready for the Chrome Web Store or Microsoft Edge Add-ons. The script uses only Node built-ins.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem.

Built by [Asim Saleem](https://www.asimsaleem.dev).
