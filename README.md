# Sunday Plan

Sunday Plan helps Washington State University students turn clubs, events and career opportunities into a short list of actions for the week. I started building it at WSU because opportunities were spread across too many places and I wanted a simpler way to decide what to do next.

[Try the public website](https://sunday-plan-wsu.zorenramirez.chatgpt.site) · [Read the project record](Sunday-Plan-Project-Record.md) · [Download the latest source](SundayPlan-source.zip)

## November 30 website update

- New WSU listings: Handshake searches for internships, campus jobs and career events; a Daily Evergreen student media job; Costco and PNNL accounting and finance internships; Compass Mentor and Community Engagement Intern. Posted deadline times are honored.
- A charcoal and crimson dashboard. Browse cards share one layout, with Add to my list on each card.
- The source catalog of WSU clubs, events and employer jobs was refreshed on November 30.

## Run the website

Download and extract the source ZIP. Open the included README for setup and run `npm test` in the extracted SundayPlan folder. The November 30 snapshot (source commit d33f11e) passed 81 Node tests and three Python tests. An independent desktop browser review passed 23 interaction checks on the November 24 build; the November 30 changes have not yet had a browser review.

The public tester saves in the current browser and may be an earlier release than the source snapshot. The project record covers design decisions, engineering checks and outstanding work.
