# Changelog

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- Number fields with a low `max` and no `min` could get a negative value: a price with `max="100"` got numbers down to -49,400, and a quantity with `max="1"` down to -8.

## 1.0.2 - 2026-12-21

### Fixed

- Date and time fields: `datetime-local` now respects the time part of `min` and `max` (before, only the date was kept in range, so `min="2027-03-10T13:30" max="2027-03-10T14:30"` could get 09:15 and the field was invalid). A `time` field with only an early `max` (such as `08:00`) no longer gets a value after it.
- Filling a form stopped with an error, and filled nothing, when the form had a field named `id`, such as the hidden `<input name="id">` of most edit forms.
- Select lists: a placeholder such as `-- Select city --` or `[Choose]` could be picked when it had a value like `0`, and indented options such as `--Phones` were never picked.

### Changed

- Demo page: the sample form no longer has a password field; a note says how the extension treats password fields instead. GitHub Pages is now deployed by a workflow that publishes the repository without `test/`, so the test fixture form is no longer a live page. `npm run smoke` adds a password field to the page at run time and still checks that it stays empty.

## 1.0.1 - 2026-12-17

### Changed

- New default shortcuts: fill the focused field is now `Alt+Shift+H` (was `Alt+Shift+F`) and fill the form is now `Alt+Shift+O` (was `Alt+Shift+U`). `Alt+Shift+F` is also the default of PK Test Data Filler and `Alt+Shift+U` of Page Word Counter, and Chrome gives a suggested key to only one installed extension, so with both installed one of them had no shortcut. Fill the page stays on `Alt+Shift+Y`. Existing installs keep whatever key Chrome already assigned; change it at `chrome://extensions/shortcuts`.

## 1.0.0 - 2026-12-16

First public release.

### Added

- Fill the focused field, the form around it or every field on the page, from the popup, the right-click menu or keyboard shortcuts (`Alt+Shift+F`, `Alt+Shift+U`, `Alt+Shift+Y`).
- "Fill this field" submenu: Auto-detect, Lorem sentence, Lorem paragraph, Name, Email, Phone, Address.
- Field detection from input type, `autocomplete`, `name`, `id`, placeholder, `aria-label`, `title` and label text.
- One consistent fake person per fill: name, email, username, phone, address, company, job title, website and date of birth.
- International data (US and UK formats, fictional 555-01xx and 07700 900xxx phone ranges) and Pakistani data (03XX mobiles, real cities with their province, 5-digit postal codes).
- Lorem ipsum with short, medium, long and custom lengths, an optional classic opening, and an Urdu placeholder text mode.
- Support for `maxlength`, `minlength`, `min`, `max`, `step`, simple `pattern` attributes and every date, time, number, range and colour input type.
- Selects (matching country, province and gender to the persona), radio groups, optional checkbox ticking, `contenteditable` editors, open shadow roots and `form=""` controls.
- Skips passwords (unless enabled), payment card fields, one-time codes, captchas, file inputs, hidden, disabled and read-only fields.
- "Same data every time" with a seed.
- Options page with a live preview, and a popup with quick switches. Light and dark themes follow the system.
- Live demo page (`index.html`) with a test form that runs the same fill code.
- Unit tests, a Playwright smoke test and a dependency-free zip script.
