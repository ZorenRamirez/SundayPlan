# Working on Sundae (formerly Sunday Plan)

Rules for any AI agent, or person, changing this repository.

- **What this is.** `app/` is the December 2026 rebuild. The app's working name is Sundae; older files and the repository name still say Sunday Plan. The live prototype is a Claude artifact, and `app/` mirrors its files. Change both together, or say which one is ahead.
- **Publishing.** A push to `main` publishes `app/` to https://zorenramirez.github.io/SundayPlan/ in about a minute. That link is public. After you push, check the Actions tab for a green check, then look at your change on the link. If the Deploy step fails with "try again later", re-run the job.
- **Fresh data on the link.** The same workflow runs `tools/refresh.py` before it publishes, on every push and once a day. It never commits the result, so `involve.json` and `jobs.json` in the repository are an older snapshot.
- **Start from the newest `main`.** More than one person, each with their own AI tools, changes this repository. Pull before you change anything.
- **One change at a time.** Small commits, each with a message that says what changed and why.
- **Every change gets a changelog line** in `CHANGELOG.md`, under the date it was made.
- **Only real work.** Do not create commits to make the activity graph look busy. No scheduled or filler commits.
- **Test before committing.** Serve `app/` on port 8765, then run `python3 tests/run.py` and `python3 tests/mobile.py`. Both must end with `"errors": []`.
- **Say what was not tested.** Keep the "What is tested and what is not" table in the README honest.
- **No secrets.** Never commit API keys, tokens or passwords. The app has none today.
- **Data.** `app/data/curated.json` is edited by hand. `involve.json` and `jobs.json` are built by `tools/refresh.py`. Do not edit those two by hand.
- **Wording in the app.** Say "actions", not "moves". Times are PST.
- **Leave `archive/` alone.** It is the November pilot, kept for the record.
- **AI credit.** Commits made with AI help carry a `Co-Authored-By` line.
