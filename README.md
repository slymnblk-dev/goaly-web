# Goaly (web)

A calm, dark to-do app. One project at a time: its name turns gold as today's tasks get done.
Phone and desktop, installable, works offline. Tasks are stored only in the browser on each device; nothing is sent anywhere.

- `app/`: the app, shared with the Claude artifact version (`app/store.js` is the artifact's storage)
- `web/`: what is different here: on-device storage, offline mode, Back button, icons, font
- `docs/`: the finished app to host. Made by `python3 build.py`; don't edit it by hand
- `tests/`: `node tests/rules.test.js`, `python3 tests/run.py`, `python3 tests/quiet_phone.py`, `python3 tests/swipe_title.py`, `python3 tests/layout.py`, `python3 tests/add_leaves.py`, `python3 tests/solo.py`, `python3 tests/focus_line.py`, `python3 tests/order.py`, `python3 tests/still.py`, `python3 tests/standalone.py`

Never change the saved data format (`goaly.data`) or the web address without a plan: people's tasks are tied to both.
The font is Geist (SIL Open Font License, see `web/fonts/LICENSE`).
