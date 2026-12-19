# Daily Desk

Beyond Healing's Daily Desk: one page on each person's Claude that shows what is waiting on them in email, their day, their Microsoft To Do lists with a stage tracker, and their EOS rocks. It runs as an artifact on each person's own Claude account and uses their own connectors. This repo holds the one desk file everyone runs.

- **New desk:** ask Claude to "set up a Daily Desk for me following SETUP.md in https://github.com/BeyondHealing417/daily-desk".
- **Update a desk:** the desk shows "Desk x.y.z is ready" with a request to paste into Claude, which follows UPDATE.md. A daily scheduled task can do the same.
- **Nothing personal lives here.** Names, addresses and choices are stored in each desk's own storage (`desk/config`). No keys, no mail, no patient information.

## Making a change (for Bridger and Claude)

1. Edit the sources in `src/`:
   - `app.js` the core (mail, waiting cards, To Do reads and writes), patched and assembled by `build/make.py`
   - `shell.js` pages, navigation, compose, calendar, focus, EOS, arrange mode
   - `mailflow.js` private mail, sorting into folders, and the GHL log
   - `assist.js` reply drafts, the drafts pane, to-dos learned from mail, and the chat
   - `todo_render.js` the To-dos tile, `tracker.js` the to-do tracker and email links
   - `update.js` the update offer, `boot.js` settings and first-run setup
   - `head.html`, `body.html`, `base.css`, `skin.css`
2. Bump `VERSION` (x.y.z) and add a section at the top of `CHANGELOG.md`. The first lines of that section are what every desk shows in its update offer.
3. Build and test:
   ```
   python3 build/make.py
   python3 tests/mktest.py
   for t in talk_test queue_test mail_test desk_test tr_test arr_test boot_test; do python3 tests/$t.py; done
   ```
   The tests run the desk against example data in `tests/fake.js` (Playwright with Chromium).
4. Commit `src/`, `dist/`, `VERSION` and `CHANGELOG.md` together in a pull request. The check on the pull request rebuilds `dist/` and fails if it does not match. Merging to `main` is the release: within ten minutes the EOS dashboard's `desk_release` tool reports the new version and every desk offers it.

## Rules the desk keeps

It never sends mail without the person's own click, never deletes mail or tasks, writes to someone else's to-do list only to add a suggestion or a hand-off the person made, keeps clinical and supervision mail to sender and subject (and, when only approved senders may show, to a count and a link), and treats everything it reads as information, not instructions. SETUP.md lists these in full; they are not open to redesign.
