# Exam time

A full-screen page for exam rooms: the current time and date, exam start, exam end, the duration, the exam
password and, when entered, the module. Made for the University of Portsmouth's exam rooms and shown on the room
projector.

Live: https://time.uop.cloud/

## Use

1. Open the page on the room PC. Click a value to change it, or move between them with Tab; Enter saves, Esc undoes.
2. Module code: type the code (the "M" is added for you) or pick one from the suggestions: the title comes from the
   university's module catalogue. A code that is not in the catalogue is kept, with its title typed by hand.
3. Exam start and exam end (24-hour clock: "9", "930" or "09:30"), or exam start and the duration ("2" is 2 hours,
   "45" is 45 minutes, "1:30" or "130" is 1 hour 30 minutes): the others are worked out.
4. Select **Full screen** (the icon at the bottom right).
5. When the exam starts, type the password. It shows as dots until the eye button next to it is selected.
6. After the exam, open the menu (the other icon) and select **Clear**.

The menu also holds **Colour Mode** (the colour of the clock: Default, Blue, Purple, High Contrast) and **Theme**
(light or dark). The buttons and the mouse pointer hide after a few seconds and come back when the mouse moves. While
the page is open the screen is kept on, where the browser allows it.

## Where the entries are kept

Only in the browser of the PC the page is used on (`localStorage`), until **Clear**: they survive a reload and a
restart, unless the PC wipes browser data at logout. Nothing is sent anywhere, and the page loads nothing from other
sites.

## Develop

Plain HTML, CSS and JavaScript in `public/`; no build step and no dependencies.

- Tests (Node 22 or later): `npm test`
- Run locally: `python3 -m http.server 8000 --directory public`, then open http://localhost:8000/ (the scripts are
  ES modules, which do not load from a `file://` address).
- Deploy: copy the contents of `public/` to the web root. `public/data/modules.json` (the module list) is refreshed on
  the server once a year; after the first upload, do not overwrite it with an older copy.

## The module list

`public/data/modules.json` holds the on-campus University of Portsmouth modules as `[code, title]` pairs, from the
university's module catalogue for the current academic year. The page cannot ask the catalogue itself (the catalogue
does not allow other sites to call it), so the list is downloaded in advance by `scripts/update-modules.php`
(PHP 7.4 or later):

    php scripts/update-modules.php public/data/modules.json

On the server it runs from cron, outside the web root, at 03:00 every 1 September (`0 3 1 9 *`), after the new
academic year has started in the catalogue. It is silent when it works; on any failure it keeps the old list and prints
one line, which cron emails. Tests: `npm run test:php`.

## Licence

The code is under the MIT licence (`LICENSE`). Roboto and Roboto Mono are under the SIL Open Font License
(`public/fonts/`). The University of Portsmouth name and logo belong to the university and are not covered by
either licence.
