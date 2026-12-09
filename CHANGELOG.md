# Changelog

What changed in Sundae, newest first. The app was called Sunday Plan until December 2026. Each entry is real work on the app or its documentation. The November entries are condensed from the [project record](archive/2026-11-pilot/Sunday-Plan-Project-Record.md).

## 2026-12-08 · Placeholder meeting times, My List buttons, and a phone calendar that fits

Found on a pass through every page after the two fixes below.

- **Placeholder meeting times.** 16 clubs fill the meeting box on WSU Involve with "TBD", "TBA", "Varies" or "Coming soon", and their next step read "Go to a meeting: TBD". Those now count as not posted, and the next step points to the ready-to-copy question for the organizer
- **A time with no day.** 36 more give a time or a note but no day, such as "5:30 PM", "Monthly" or "Please see the Discord". The next step now says what WSU Involve lists, says it has no day, and offers the same question. Of the 315 clubs with meeting text, 260 still say "Go to a meeting"
- **Placeholder rooms.** 18 clubs type "TBD" where the room goes, or repeat their meeting text there. That is no longer shown as a place, in the app or in the calendar files. Four clubs with a weekly meeting had "TBD" as their calendar location
- **My List buttons.** On My List and on the home page, every "Worth adding" row after the first showed Done and Remove instead of Add, and every saved row after the first lost "Do this week" and its calendar menu. The row's position in the list was being read as "this is one of this week's actions". It had been that way since the December 7 change that put this week's actions on My List
- **Calendar on a phone.** A day cell is about 46 pixels wide there, so "9 on campus" ran past its edge and the chips for your plan were cut to "5…". On a phone a cell now shows dots in the legend's colors and "9 events". The laptop calendar is unchanged
- **You page.** "On your plan" counted saved things only, so it said 0 beside a week of three picked actions. It now counts this week's picks too, the same as My List and the calendar
- **Small wording.** "1 days ago" is now "yesterday". An event that began yesterday says "Started yesterday" instead of "Happening 1 days ago". A description that only repeats the title is left out (17 WSU Involve events)
- **Clubs search.** The box says "Search 417 clubs by name or interest", but a typed search only looked through clubs that fit the student's major. A Finance student who typed "Pre-Law Society" or "Cyber Security Group" got "No clubs match". A typed search now looks through every undergraduate club. Browsing without a search still shows what fits
- A posting's details now end with "Check the posting itself before you apply" instead of "Confirm details with the organizer before you go"
- Checked: both browser checks passed, and each fix was checked in a phone-sized browser against a local copy of the public build with the day's data. All 192 club calendar files still matched what the app makes in the page. Not checked on a real phone

## 2026-12-08 · Old meeting dates, and Apple Calendar for clubs

- **Old meeting dates.** A club's meeting text comes straight from its WSU Involve page, and a few still name one date from an earlier term. The Actuarial Science Club's next step said "Go to a meeting: Thursday March 12th, 5:00 PM", nine months after that date. When the text names a calendar date and that date is over, the next step now says so and points to the ready-to-copy question for the organizer. The card says "Posted meeting has passed", the details say "Last posted", and the club no longer counts as having a meeting time
- Today that is 3 of the 315 clubs with meeting text: Actuarial Science Club, Anthropology Graduate Organization, and Gerontology & Healthy Aging Club
- How the year is settled: from the text when it has one, otherwise from the weekday (March 12 is a Thursday in 2026, not in 2025 or 2027). With neither, nothing is assumed. A schedule such as "Every other Tuesday starting September 1st" is left alone
- **Apple Calendar for clubs.** On the public link a club with a weekly meeting time now has a ready-made calendar file, so on an iPhone its Apple button opens Add to Calendar directly, the same as an event. From today's data the publish step builds 192 club files next to the 172 event files. Six hand-checked clubs, FIRE Club among them, get theirs under their own listing. Inside Claude, and for a deadline or a reminder, the file is still made in the page
- Checked: both browser checks passed. In a phone-sized browser against a local copy of the public build, all 192 club files matched what the app makes in the page, all 364 files were read back with a calendar parser, and the three clubs showed the new wording. Zoren tried the Apple button on the live link on his iPhone and it opened Add to Calendar. Not checked: a club's Apple button on a real iPhone
- `tests/run.py` opened the first calendar day with any campus event and expected a "See all that day" link, which shows only on a day with more than four. It failed today before these changes, so it now opens the first day with more than four
- Not fixed: about 23 clubs whose meeting text is "TBD", "TBA" or "Varies" still get the next step "Go to a meeting: TBD"

## 2026-12-07 · A week that starts at three and is yours to change

- Every week opens with three picked actions. The fixed choice of 2, 3 or 5 a week is gone from the You page
- Removing an action no longer brings in another one. The week just gets shorter, down to none if you like, and the other actions stay exactly as they were
- "Add another action" under the cards adds one more pick at a time and keeps the ones already there
- The week's picks are now chosen once and saved, so they do not reshuffle when you remove one or reload. They are chosen again at the start of a new week, or when you change your major, year or what you want to see
- Checked in a scripted browser: remove, undo, reload, add one, add several, mark done, an empty week, a new week and a major change

## 2026-12-07 · Picks that fit the major, and links that go to the right page

Checked by generating the picks for all 74 majors in all four years, before and after.

- **Before:** majors were matched by college. Every Arts and Sciences major got the same five picks, so a theatre show and the History Club were labelled "Fits Biology". Every engineering major got the Civil Engineers society and software internships, including Interior Design. 8 kinds of plan covered 74 majors
- **After:** outside Carson and computing, each major has its own words for what fits, what is related and which job titles fit (`MAJOR_WORDS` in `app/app.js`). A club, event or posting has to match them to be called a fit. 66 of 74 majors now get their own plan, and on average 3.4 of 5 first-year picks fit the major, with honest campus-wide picks filling the rest
- Picks that fit the major come first and may take one more slot of a kind. A second session of the same event is not picked twice
- Events for one hall's residents or one group's members (elections, chapter meetings, study tables) are never picked as an action. Clubs for veterinary and graduate students are not suggested to undergraduates
- By year: first-years are no longer handed regular summer internship postings, seniors are not handed summer internships or next year's scholarship and study abroad applications, and juniors still get postings first
- Internships for law students are left out of the data. Engineering, accounting and tax roles are now their own groups, so a civil engineering internship is no longer labelled a fit for Computer Science
- **Links:** every hand-picked program now opens its own page. Discover Citadel opens Citadel's application (it opened a general article), Citi Freshman Discovery searches Citi's postings, Bloomberg Market Concepts opens the sign-up, the fairs open their own event pages, study abroad opens the program search, and each Carson club opens its WSU Involve page. Three dead or redirected links were replaced
- **Facts rechecked on December 7:** Discover Citadel (deadline March 5, 2027), the Business Plan Competition's 2027 dates, the Career Expo, Networking Night and Meet the Firms times, the study abroad deadlines and the scholarship priority date. Citi Freshman Discovery and Microsoft Explore now say who they are really for
- Not fixed: eight Carson clubs are not on WSU Involve this year, so they still link to the college's club list and say who to ask. The direct address of the new 2027–28 scholarship application could not be found, so that link goes to WSU's scholarships page

## 2026-12-07 · The week's actions are simply yours: Done or Remove

- A picked action no longer asks to be added. Every card under This week's actions has the same two buttons: Mark done and Remove. Marking a pick done counts it straight away
- Remove takes an action off this week and another one fills the gap. It stays out of this week's picks, and Undo puts it back
- My List now starts with a This week section, so the whole plan is in one place: this week's actions, then the bigger things
- The This week tab counts every action still open, the calendar treats this week's picks as on your plan, and picks get the calendar menu too

## 2026-12-07 · Handshake links and a shorter home cover

- The home cover is shorter so this week's actions show without scrolling. The greeting is smaller and sits on one line on a laptop, the progress chips sit beside the year and major line, and the sun and hills are smaller. On a 1288 by 725 laptop screen the first action card went from 136 of its 349 pixels showing to 333. The titles on the other pages came down to the same size so the home page is not the odd one out
- The Internships page ends with "See more on Handshake": links to WSU Handshake's jobs and career events, and to the career center's public calendar. A student signs in to Handshake with their own WSU account
- The app does not read Handshake or the career center's site. Handshake's data is only available through the career center, and the career center site's terms ask for written permission before its content is reused for commercial purposes. Both are being asked for by email. Until there is a yes, these are links only

## 2026-12-07 · Apple Calendar that opens on an iPhone

- On the public link, the Apple Calendar button on a campus event is now a link to a ready-made calendar file. iPhone Safari opens that straight into Add to Calendar. Before, the file was made inside the page, which Safari on a phone does not reliably hand to Calendar
- The publish step builds those files with the new `tools/make_ics.py`, one per event, after it refreshes the data. They are not committed. If that step fails, the app falls back to making the file in the page
- Calendar files now carry the Pacific time zone rules and keep every line within the length the format allows
- A few WSU Involve listings end on a later day than they start, such as a 90-minute recital listed as ending the next night. The When line and the calendar entry now cover the first day only, and the details say what the listing shows
- Not done, and why: reading clubs' Instagram posts automatically (Instagram does not allow it), and writing to Apple Calendar without a file (Apple has no web service for that)

## 2026-12-07 · Cleaner cards, new tabs, club Instagram links

- Events no longer show a guessed length such as "About 120 min" on their card or in their details. An event already shows its date and time
- A plain Add on a club, internship or program now saves it to My List. Before, it went into this week's actions. Events still go by their date, and "Add to my week" on a suggested action is unchanged
- Mark done was redesigned as a check-off: a round box that fills in green when the action is done, with Undo beside it. It is the same control on action cards, in My List and in the details panel
- The page tabs at the top are now one rounded track with the current page filled in, and search is a plain icon button
- Clubs link to their Instagram when the club's own WSU Involve page lists one (51 of 410 clubs on this day). The refresh script reads the handle from the listing and never guesses one
- The name Sundae is now used throughout the README, this changelog and the working rules. The repository address still says SundayPlan
- Working rule changed: group a sitting's changes into one commit instead of one commit per change
- One browser check looked for a calendar day with exactly 14 campus events, so it broke when the data changed. It now picks the first day that has campus events

## 2026-12-06 · A public test link

- Added a GitHub Actions workflow that publishes `app/` to GitHub Pages every time `main` changes
- GitHub Pages was turned on for the repository, with GitHub Actions as its source
- The app is live at https://zorenramirez.github.io/SundayPlan/. On that link a plan saves only in the browser, and the Ask helper is hidden
- README: the live link, how to see a change live, and what was checked on it
- The publish step now refreshes clubs, events and internships before it publishes, on every change to `main` and once a day at 12:17 UTC. The fresh data goes to the live link only. Nothing is committed
- The first publish with the refresh step failed at the deploy step with "Deployment failed, try again later" and passed when re-run. The live link then served data built that day: 410 clubs, 193 events and 110 internship postings
- README and CLAUDE.md: the refresh, what to do when a publish fails, and a rule to pull the newest `main` first
- Viktoria has her own branch, `viktoria-design`, with its own live preview at https://zorenramirez.github.io/SundayPlan/viktoria/. The official link still shows only `main`. Her work reaches `main` through a pull request
- The publish workflow now builds both versions. A small second workflow, "Preview changed", wakes it when her branch changes, so publishing always runs from `main`
- Checked the same day: the preview link loaded from `viktoria-design` with the tab title "Preview · Sundae", and the official link stayed on `main`
- README: the two links, how to see a change on the preview, and how her work reaches `main`. CLAUDE.md: rules for working on `viktoria-design`
- Fixed: publishes started by Viktoria's branch reported success but changed nothing. GitHub Pages skips a deployment whose version (a commit id) it has already published, and those runs all carried `main`'s commit id. The daily refresh would have been skipped the same way on days with no commits. Each publish now gets a one-off version of its own, and a last step fails the run if the live site did not really update
- Checked after the fix: Viktoria's first change, the crimson switched to light blue, showed on her preview while the official link stayed crimson
- A publish now retries by itself up to three times. GitHub Pages failed two deployments that day with no stated reason, and both passed on a second try

## 2026-12-05 · Sundae name and a calm look with crimson highlights

**Name**

- The app is called Sundae for now, a working name. The page title, logo text, Ask helper, calendar event text and downloaded calendar file names all changed. Saved plans are untouched: the storage key still says `sundayplan`

**Look**

- The app has a calm dark theme and a clean light theme: neutral pages with WSU crimson highlights
- The cover is a sunset over crimson Palouse hills, with the sun that rises as actions get done. In the dark theme it is a dusk sky that fades to ember red
- Active tabs, key buttons, section rules and today's date are crimson. Card bands are muted colors, one per kind
- Tried and set aside the same evening: a pink and lavender sunset, a full-page sunset wash, a true black theme and an all-gray theme
- The doodle pattern behind the page was removed
- The full color scheme is still a design decision for later

**Docs**

- README and CLAUDE.md updated for the new name and look

## 2026-12-05 · December rebuild

The app, then called Sunday Plan, was rebuilt from scratch with Claude. The idea is the same. The design and the code are new.

**New**

- A crimson cover with gold Palouse hills and a sun that rises as you finish the week's actions
- Light and dark themes built around that cover
- This week: a few picked actions, with campus events for the next 14 days on the same page
- My List: a separate place for things that are not due this week
- Calendar: a month view of your plan
- Ask: a small built-in assistant for questions about the listings
- A phone layout with a bottom tab bar
- Themed dropdowns in place of the browser defaults

**Changed after testing it**

- Whole cards are clickable, not only the title
- "Remove from this week" appears after you add something
- "Mark done" no longer looks finished before you tap it
- The separate Happening tab was folded into This week, so there are fewer sections
- Times are labelled PST

**Data**

- New refresh script: WSU Involve clubs and events, plus internships from 24 employer job boards
- Bugs found and fixed while building it: the word "programming" in a committee name counted as Computer Science; "12th" was read as a meeting time; a case-sensitive location check dropped most US internships (63 postings became 110)
- A daily refresh is scheduled. Its first run is December 6

**Docs**

- Rewrote the README and started this changelog

**Repository**

- December source added under `app/`, with the refresh script and browser tests
- November pilot files moved to `archive/2026-11-pilot/`
- The November tester link was removed from the README and the project record

## 2026-11-30 · November pilot snapshot

- New WSU listings: Handshake searches for internships, campus jobs and career events; a Daily Evergreen student media job; Costco and PNNL accounting and finance internships; Compass Mentor and Community Engagement Intern
- A charcoal and crimson dashboard. Browse cards share one layout, with Add to my list on each card
- Source catalog refreshed

## 2026-11-24 · Website review and usability update

- Save status and retry feedback, and a fix for edits lost when two tabs changed the same plan
- Crimson and gray design. Adding an item saves it immediately
- The day picker was removed: adding a step to the weekly list is enough
- Handshake links for internships, campus jobs and career events
- Lighter dashboard typography and a compact sidebar

## 2026-11-23 · Release 0.3.2

- Major matching rebuilt after a Mathematics student was shown a choir and a chemistry club. The 74 profile choices now produce 69 distinct sets of picks, up from 17
- The public browser tester went live
- Google sign-in and per-student cloud saves in the Mac pilot
<img width="300" height="399" alt="C4E79B81-BD03-4128-A15C-E9A38C4D0757_4_5005_c" src="https://github.com/user-attachments/assets/3e5d0a37-993e-48af-965b-ae3e2a3e1ae5" />
