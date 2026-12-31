# Shift!

Foundation 2 study site for the practical and final exams: lecture summaries, a question bank, mock exams, flashcards, spaced review and a challenge-a-friend mode.

Live at https://mohamedlayet.github.io/Shift/

Made by Mohamed Ellayet.

## How it's built

`index.html` holds the whole app; question pictures are separate files in `img/`. Don't edit it by hand. Edit the sources and rebuild:

```
python build.py
```

- `src/`: the app. `app.css` plus the `*.js` files, joined in name order (`9-boot.js` must stay last).
- `data/`: questions (`final_q.json`: practical + final lectures and questions), summaries (`guide_sum.json`, `micro_sum.json`, `phar_sum.json`), and fonts in `assets/`. `data/midmodule/` keeps the old mid-module bank (`bank.json` is the last live version); it isn't built.
- `tools/`: the scripts that originally turned the PDF study guides and quiz into the JSON in `data/`. They are kept for reference and point at the original PDFs, so they won't run as-is.

Progress is saved in the browser's localStorage (`mmr-v3`), so it stays on each device.

## Micro lab
`src/6b-plates.js` ray-traces the 3D plates (WebGL2, no library; older devices see the real photo). What grows on them is the real photo, flattened into `img/3d/` by `tools/plates.py` (needs numpy and Pillow). `src/6c-lab.js` holds the 16 plate stations (and the questions about tubes and tests, used in the written part), all from the college Micro practical revision.

## Practical exam
`src/6e-osce.js`: the college's official practical exam (`FMT`): 11 lab stations (two written questions each, 1:45 by default, then Shift) and 31 electronic ones, marked out of 52.5. Question pictures come only from the college's PDFs (`tools/own_pics.py`); parked questions are in `data/held_pictures.json`.

## Microscope
`src/6d-scope.js` shows a microscope you lean into (frames in `img/mic`, drawn with `tools/micro3d.js`) and the slide photo in its eyepiece; answers are written. Only slides known to be in the exam are listed (`SC_PATH`). Answers are saved on the matching bank questions.

## Passcode page
`python tools/passcode.py` sets a new code and publishes; `--off` opens the site. It hides the site from visitors, but this repository is still public, so it is not real protection.

## Visitor count
`src/7-visits.js` sends a random number per device once a day to the sync Worker (`/v1/visits`, table `v`). `#/visitors` shows the totals and is not linked anywhere.

Accounts (optional) live in `src/1b-sync.js` and `/v1/user` in `sync/worker.js`, table `u` (`sync/accounts.sql`). A username and password only open the same private sync code; the password never leaves the device, so nobody can look it up or reset it. A forgotten password is replaced from any device that is still signed in, or with the recovery code.
