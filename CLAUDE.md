# Working on Sundae

Rules for any AI agent, or person, changing this repository.

- **What this is.** `app/` is the December 2026 rebuild. The app is called Sundae. It was Sunday Plan until December 2026, so the repository address and the `archive/` folder still use the old name. The live prototype is a Claude artifact, and `app/` mirrors its files. Change both together, or say which one is ahead.
- **Publishing.** There are two public links. `main` publishes `app/` to https://zorenramirez.github.io/SundayPlan/ (the official version). `viktoria-design` publishes its `app/` to https://zorenramirez.github.io/SundayPlan/viktoria/ (Viktoria's preview). Each updates a minute or two after a push. After you push, check the Actions tab for a green check on "Publish site", then look at your change on the right link. The publish retries by itself up to three times and then checks the live site. If it still ends in a red X, re-run the job. Browsers keep the old files for up to ten minutes, so do a hard reload before deciding a change is missing.
- **Fresh data on the link.** The same workflow runs `tools/refresh.py` before it publishes, on every push and once a day. It never commits the result, so `involve.json` and `jobs.json` in the repository are an older snapshot.
- **Start from the newest `main`.** More than one person, each with their own AI tools, changes this repository. Pull before you change anything.
- **Viktoria's branch.** Viktoria's work goes on `viktoria-design`, never straight to `main`. It reaches `main` only through a pull request that Zoren and Viktoria merge together. On that branch, log each change in `VIKTORIA-CHANGES.md` (create it if it is missing) instead of `CHANGELOG.md`, so the two branches do not collide. Those lines move into the changelog when the branch is merged. Do not change `.github/workflows/` on that branch: only `main`'s copy of "Publish site" decides what gets published.
- **Commit when it is worth it.** Keep GitHub up to date with real changes, but do not spam it. Group the changes from one sitting into one commit, with a message that says what changed and why. A tiny tweak can wait for the next commit.
- **Every change gets a changelog line** in `CHANGELOG.md`, under the date it was made. On `viktoria-design`, use `VIKTORIA-CHANGES.md` as described above.
- **Only real work.** Do not create commits to make the activity graph look busy. No scheduled or filler commits. One exception that is not activity: each publish creates a one-off marker commit that is not on any branch, because GitHub Pages needs a new commit id for every deployment.
- **Test before committing.** Serve `app/` on port 8765, then run `python3 tests/run.py` and `python3 tests/mobile.py`. Both must end with `"errors": []`.
- **Say what was not tested.** Keep the "What is tested and what is not" table in the README honest.
- **No secrets.** Never commit API keys, tokens or passwords. The app has none today.
- **Data.** `app/data/curated.json` is edited by hand. `involve.json` and `jobs.json` are built by `tools/refresh.py`. Do not edit those two by hand. `app/ics/` holds only an empty `index.json`. The publish step fills it with one calendar file per event and one per club with a weekly meeting time (`tools/make_ics.py`, which mirrors `ics()` and `place()` in `app/app.js`, so change both together). Do not add calendar files by hand.
- **Recommendations.** Outside Carson and computing, a major is matched by its own words in `MAJOR_WORDS` in `app/app.js`, never by its college. Do not label something "Fits" a major unless it matches. A hand-picked link must open the program's own page or application, not a general article.
- **Wording in the app.** Say "actions", not "moves". Times are PST.
- **Leave `archive/` alone.** It is the November pilot, kept for the record.
- **AI credit.** Commits made with AI help carry a `Co-Authored-By` line.
