# Exam time

A full-screen page for exam rooms: the current time and date, exam start, exam end, the duration, the exam
password and, when entered, the module. Made for the University of Portsmouth's exam rooms and shown on the room
projector.

Live: https://time.uop.cloud/

## Use

1. Open the page on the room PC and select **Edit**.
2. Enter exam start and exam end (24-hour clock, for example 09:30) and, if wanted, the module code and title.
   Save.
3. Select **Full screen**.
4. When the exam starts, select **Edit**, type the password and save.
5. After the exam, select **Clear**.

**Colour Mode** changes the colour of the clock (Default, Blue, Purple, High Contrast); **Theme** switches between
light and dark. The buttons and the mouse pointer hide after a few seconds and come back when the mouse moves. While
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
- Deploy: copy the contents of `public/` to the web root.

## Licence

The code is under the MIT licence (`LICENSE`). Roboto and Roboto Mono are under the SIL Open Font License
(`public/fonts/`). The University of Portsmouth name and logo belong to the university and are not covered by
either licence.
