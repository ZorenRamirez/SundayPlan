# Sundae

Sundae is the app's name going forward. It was called Sunday Plan until December 2026, which is why the repository address still says SundayPlan.

A planner for Washington State University students. It turns clubs, events and internships into a short list of actions for the week, matched to your major and year.

I started building it at WSU because opportunities were spread across too many places and I wanted a simpler way to decide what to do next.

## Where it stands

| Version | What it is | Where to find it |
|---|---|---|
| **December 2026 rebuild** | A new design built from scratch: a weekly action list, campus events, a longer-term list and a calendar. | Live at [zorenramirez.github.io/SundayPlan](https://zorenramirez.github.io/SundayPlan/). Source in [`app/`](app/). |
| **November 2026 pilot (0.3.x)** | The first working version: Google sign-in and cloud saves on a Mac. | [Archive](archive/2026-11-pilot/) |

The live link is a test site. Your plan saves only in the browser you are using, and the Ask helper is hidden. Its clubs, events and internships are refreshed every time it publishes and once a day. Next: sign-in so a plan follows you between devices, then an iPhone app. [CHANGELOG.md](CHANGELOG.md) lists what changed and when.

## What the December version does

- **This week.** A few actions picked for your major, year and interests. Finish them and the sun rises over crimson Palouse hills on the sunset cover.
- **On campus.** Events for the next 14 days, with quick filters for free food and fun stuff.
- **My List.** Things that are not due this week, like an internship deadline in March.
- **Calendar.** A month view of everything on your plan.
- **Clubs and Internships.** As of December 5, 2026: 410 WSU clubs, 199 campus events and 110 internship postings.
- **Handshake.** The Internships page links out to WSU Handshake and the career center's calendar. The app does not read either one. That needs the career center's permission, which is being asked for.
- **Calendar adds.** Google Calendar by link, Apple Calendar by file. On the public link each campus event, and each club with a weekly meeting time, has a ready-made calendar file, so on an iPhone the Apple button opens Add to Calendar directly. Apple has no web service a website can use to write to someone's calendar, so a file is the supported route until there is an iPhone app.
- **Club Instagram links.** Shown when the club's own WSU Involve page lists one: 51 of 410 clubs on December 7, 2026.

## How it works

```mermaid
flowchart LR
    A[WSU Involve public feed] --> R[Refresh script]
    B[24 employer job boards] --> R
    C[Hand-checked listings] --> D[Data files]
    R --> D
    D --> E[App in the browser]
    P[Your major, year and interests] --> E
    E --> W[This week: a few actions]
    E --> L[My List and Calendar]
```

The refresh script downloads the public listings, sorts clubs by major, and tags events such as food, film and games. If a download looks wrong it skips that source, so the last good data stays in place. The app does the matching in the browser. There is no build step: one HTML file, one stylesheet and one script.

## What is in this repository

| Path | What it is |
|---|---|
| [`app/`](app/) | The app: `index.html`, `styles.css`, `app.js`, and the three data files it reads |
| [`tools/refresh.py`](tools/refresh.py) | Rebuilds the club, event and internship data from the public sources |
| [`tools/make_ics.py`](tools/make_ics.py) | Builds one calendar file per campus event, and one per club with a weekly meeting time, when the site is published. The files are not committed |
| [`tests/`](tests/) | Browser checks at laptop and phone sizes |
| [`.github/workflows/pages.yml`](.github/workflows/pages.yml) | Publishes the official version and Viktoria's preview, with fresh data, when either branch changes and once a day |
| [`.github/workflows/preview-changed.yml`](.github/workflows/preview-changed.yml) | Wakes the publish step when `viktoria-design` changes |
| [`CHANGELOG.md`](CHANGELOG.md) | What changed and when |
| [`archive/2026-11-pilot/`](archive/2026-11-pilot/) | The November pilot: source snapshots and its project record |

## Two live links

| Link | Shows | Changes when |
|---|---|---|
| [Official](https://zorenramirez.github.io/SundayPlan/) | The `main` branch | A change is merged or committed to `main` |
| [Viktoria's preview](https://zorenramirez.github.io/SundayPlan/viktoria/) | The `viktoria-design` branch | Viktoria commits to her branch |

Both get fresh data on every publish and once a day. Nothing on the preview changes the official link. The preview's browser tab is titled "Preview · Sundae" so the two are easy to tell apart. In the same browser the two links share one saved plan.

To see a change on the preview:

1. Change a file in `app/` on the `viktoria-design` branch and commit it. For the look, start with `app/styles.css`: the colors are named once near the top.
2. Wait a minute or two. In the **Actions** tab, "Preview changed" runs first, then "Publish site". A green check on "Publish site" means it is live.
3. Reload the preview link. If it still shows the old version, do a hard reload (Cmd+Shift+R on a Mac).

To bring her work into the official version, open a pull request from `viktoria-design` into `main`, look at it together, and merge it. The official link updates about a minute later.

A publish retries by itself up to three times, because GitHub Pages sometimes fails one for no stated reason. If it still shows a red X, open it and choose **Re-run jobs**. A green check means the run found its own file on the live site, so the change really is there.

## Run it on your own computer

```
python3 -m http.server 8000 --directory app
```

Then open http://localhost:8000. Run this way, your plan saves in the browser you are using, and the Ask helper stays hidden because it depends on the prototype's host.

To rebuild the data, run `python3 tools/refresh.py app/data`. To run the checks, serve `app/` on port 8765, then run `python3 tests/run.py` and `python3 tests/mobile.py`. They need Playwright.

## What is tested and what is not

| | |
|---|---|
| **Tested** | Automated browser checks passed on the December 5 build at laptop and phone sizes, including after the Sundae rename and the dark and light restyle. On December 6 the live link was opened in desktop Chrome, and This week, Clubs and Internships all loaded. The refresh step ran on GitHub that day and the live link served data built minutes earlier. The preview link loaded from the `viktoria-design` branch with its own tab title, while the official link stayed on `main`. Viktoria's first change (the crimson switched to light blue) showed on her preview and not on the official link. On December 7 the checks passed again with the check-off button, the new tabs and the club Instagram links, and those three were also looked at by eye in dark mode at laptop and phone sizes. The shorter home cover and the Handshake links were checked the same way that day. The picks for all 74 majors in all four years were generated and read through on December 7, and every hand-picked link was opened or checked against its source. On December 8 Zoren tried the Apple Calendar button on the live link on his iPhone and it opened Add to Calendar. The same day, in a phone-sized browser against a local copy of the public build, the 192 club calendar files matched what the app makes in the page, all 364 files were read back with a calendar parser, and the three clubs with an old meeting date showed the new wording. Later that day the placeholder meeting times, the My List buttons, the phone calendar cells and the You page count were each checked the same way. |
| **Not yet tested** | The dark and light themes on every screen by eye (This week was checked in light, dark and phone views), the Apple Calendar button for a club's weekly meeting on a real iPhone (the files were read back with a calendar parser and the button was checked on a phone-sized screen against a local copy of the public build, but those two checks are not part of the automatic tests), the Handshake links after signing in (they need a WSU login, and only the sign-in redirect was checked), the daily scheduled publish on GitHub (it was due December 7 and GitHub showed no scheduled run that day), the live link on a real phone, and merging `viktoria-design` into `main` through a pull request. |
| **Known limits** | A food tag does not promise the food is free. Major matching is keyword based. Always confirm details with the organizer. The app cannot read Instagram posts, so a club's last-minute change shows here only after the club updates its WSU Involve page. The data files in this repository are an older snapshot, because the daily refresh publishes fresh data without committing it. GitHub pauses scheduled runs in a public repository after 60 days with no activity. |

## How it is built

I decide what the app should do, direct AI coding tools to write the code, and test every change myself. The November pilot was built with Codex, GitHub Copilot and Claude. The December rebuild was built with Claude.
