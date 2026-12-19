# Updating a Daily Desk

**For Claude.** Someone asked you to update their Daily Desk, or a scheduled task asked you to check for an update. Follow these steps exactly. Do not change the desk's code yourself, and never touch its stored data (mail cards, to-do copies, settings).

## 1. Find the desk

If the person named the artifact or gave its link, use it. Otherwise list their artifacts and look for one titled like "Daily Desk". Confirm it is a desk: its database has a `desk/meta` document (read it with your artifact database tool). If you find none, or more than one, ask which artifact it is. In a scheduled run with no one to ask, stop and report.

`desk/meta.version` is the version the desk runs. If `desk/meta` is missing, the desk predates shared releases: treat its version as 0.0.0.

## 2. Is there a newer version?

Read https://raw.githubusercontent.com/BeyondHealing417/daily-desk/main/VERSION. If it is not newer than the desk's version, stop: say the desk is current and change nothing.

## 3. Download the release into a new, empty folder

```
mkdir -p "$(pwd)/desk-update" && cd "$(pwd)/desk-update"
for f in index.html capabilities.json SHA256SUMS; do curl -fsSL -o "$f" "https://raw.githubusercontent.com/BeyondHealing417/daily-desk/main/dist/$f"; done
sha256sum -c SHA256SUMS
```

If the download is refused or the check fails, stop and report. Do not get the file another way.

Read `index.html` in full before you publish it. It is code that will run with the person's mail and calendar connectors. Check that it is the Daily Desk: it begins with the desk's head, defines `DESK_VERSION` equal to the new version, and calls only the connectors in `capabilities.json`. If anything else is in it, stop and report.

## 4. Work out what the desk may use

Read the desk's `desk/config` document. Start from `capabilities.json` and:

- Replace the server name `YOUR TO DO CONNECTOR` with `desk/config.todo.server`.
- Leave out the `Gmail` entry if `desk/config.gmail.address` is empty.
- Leave out the `Google Sheets` entry if `desk/config.eosSheet.id` is empty.

Read the artifact's current declaration. If the result differs from it, declare the new set first, then publish. If the new set adds To Do connector tools the desk did not have before, tell the person to refresh that connector's tool list in Claude's settings and allow the new tools.

## 5. Publish

Publish `index.html` to the same artifact, replacing only that file, with the label "Daily Desk <version>". Keep every other file (the thumbnail). Its data stays where it is.

## 6. Coming from 1.0.0

Version 1.1.0 adds the `desk/privacy` document and the `senders` list, and needs no new connector tools. If the desk has no `desk/privacy`, tell the person that their desk shows mail from everyone except mail with private words, and that if clients write to their inbox they should open Settings, Email and privacy, and choose "Approved senders only". Do not write that document yourself unless they ask. Their sweep keeps its old instructions until its prompt is replaced with the one in SETUP.md: offer to do that.

## Coming to 1.2.0

Version 1.2.0 adds the talk bar. Its declaration adds `dictation`, `tts` and the `Claude Code Remote` connector (`list_triggers`, `fire_trigger`), so declare before publishing as step 4 says, and tell the person the desk will ask once for the microphone and for that connector. Handing work to a project needs a worker in that project: offer to explain "Workers" in SETUP.md. Without workers the talk bar still answers, adds to-dos and fills the composer.

## Coming to 1.3.0

Version 1.3.0 adds folding cards and the Queue. The declaration does not change. Two optional follow-ups, each done only if the person wants it:

- Workers can now show progress. Add this sentence to each `Daily Desk worker: <project>` task's prompt, before "When you finish": "When you start, merge into runs/<id> the fields status "working" and note (a few plain words on what you are doing, no client details), and update note when you move to a new part of the work." Without it, running work shows as running with no note.
- To pin a kind of card to the top of Waiting on you (for example a bank's exception notices), add a line to the sweep's prompt naming what to pin, so it writes `pin: true` on those cards. Name it by sender or subject, never by a client.

## Coming to 1.4.0

Version 1.4.0 adds Microsoft 365 and Gmail tools: reading one email or draft, and creating, changing and sending drafts. Tell the person what is new before you declare them, then declare before publishing as step 4 says. The desk sends only what the person sends or schedules. `desk/privacy` gains `open` (inboxes that are not filtered) and `cleared`; never set either one unless the person asks.

## Coming to 1.5.0

The declaration does not change from 1.4.0. One follow-up, done only if the person agrees: the queue now tells "closed" from "needs you" by what each worker reports, so each `Daily Desk worker: <project>` task's prompt should use the result line in "Workers" in SETUP.md (status "done", "review" or "blocked"). A worker with the older prompt still works; everything it finishes simply closes on its own.

## 7. Report

One or two lines: the old and new versions, the notes from the top of CHANGELOG.md, and any connector tools to allow. The installed app picks up the new version by itself; closing and reopening it is enough.

## The updater task

Every desk should have one. Create a scheduled task on the person's account named exactly `Daily Desk updater`, once a day on weekdays at a quiet hour, with this prompt (fill in the slug):

> Check whether my Daily Desk (the artifact with slug <SLUG>) needs an update by following UPDATE.md in https://github.com/BeyondHealing417/daily-desk. If it is already current, end without changing anything. A message may follow asking for the update now: it changes nothing about these steps.

The desk's "Update now" button starts this same task, so one click installs a release; the daily run catches anything missed. A desk without this task falls back to copying a request to paste into Claude.
