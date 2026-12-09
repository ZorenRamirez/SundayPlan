#!/usr/bin/env python3
"""Sundae: ready-made calendar files, one per campus event and one per club with a weekly meeting.

Usage: python3 make_ics.py <involve.json> <out dir> [curated.json]

iPhone Safari opens a link to a real .ics file straight into its Add to Calendar sheet.
A file made inside the page cannot be relied on to do that, so the publish step builds
these files and the app links to them. Writes <out dir>/<id>.ics and <out dir>/index.json
(the list of ids that have a file). Nothing here is committed: the repository keeps only
an empty app/ics/index.json.

A club gets a file only when WSU Involve gives it a plain weekly day and time (the same
`days` and `time` the app uses for "Weekly meeting"). The file is a weekly repeat that starts
at the next meeting. A hand-checked club in curated.json that points at a WSU Involve club is
shown in the app under its own id, so its file is written under that id. When curated.json is
not named, the one beside involve.json is used if it is there.

The fields mirror ics() in app/app.js. Change both together.
"""
import datetime as dt
import json
import os
import re
import sys

BS = chr(92)  # one backslash
TZ = ["BEGIN:VTIMEZONE", "TZID:America/Los_Angeles", "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0800", "TZOFFSETTO:-0700",
      "TZNAME:PDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
      "BEGIN:STANDARD", "TZOFFSETFROM:-0700", "TZOFFSETTO:-0800", "TZNAME:PST", "DTSTART:19701101T020000",
      "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD", "END:VTIMEZONE"]
HEAD = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sundae//EN", "CALSCALE:GREGORIAN"] + TZ
FMT = "%Y%m%dT%H%M00"
FOOT = "\n\nFrom Sundae. Confirm details with the organizer before you go."
BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"]  # 0 is Sunday, the same as `days` in involve.json
SAFE_ID = re.compile(r"[A-Za-z0-9._-]+")
# Meeting text that names a calendar date ("Thursday March 12th, 5:00 PM") is one meeting, not a weekly one.
# The app decides what to say about it (meetOver() in app/app.js), so no weekly file is built for it.
DATED = re.compile(r"\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep"
                   r"|october|oct|november|nov|december|dec)\.?\s*\d{1,2}(?:st|nd|rd|th)?\b(?!\s*(?::|am\b|pm\b|a\.m|p\.m))", re.I)
# A placeholder a club typed where the room goes. It is left off the calendar entry (place() in app/app.js).
BLANK = re.compile(r"(tbd|tba|t\.b\.d\.?|n/?a|none|varies|vary|coming soon|rolling times)[\s.!]*")


def place(it):
    """The meeting place, unless the club typed a placeholder there or repeated its meeting text."""
    w = str(it.get("where") or "").strip()
    if not w or BLANK.fullmatch(w.lower()) or w.lower() == str(it.get("meet") or "").strip().lower():
        return ""
    return w


def esc(s):
    """Escape text the way the calendar format asks: backslash, semicolon, comma, new line."""
    s = str(s).replace(BS, BS + BS).replace(";", BS + ";").replace(",", BS + ",")
    return s.replace("\r\n", "\n").replace("\n", BS + "n")


def fold(line):
    """Lines of at most 75 bytes. A longer line continues on the next one after a space."""
    out, cur, n = [], "", 0
    for ch in line:
        b = len(ch.encode("utf-8"))
        if n + b > 74:
            out.append(cur)
            cur, n = " ", 1
        cur += ch
        n += b
    out.append(cur)
    return "\r\n".join(out)


def when(s):  # "2026-12-09T17:30" -> datetime (Pacific wall-clock time)
    return dt.datetime.strptime(s[:16], "%Y-%m-%dT%H:%M")


def pacific_now():
    """The time on the clock in Pullman right now."""
    try:
        from zoneinfo import ZoneInfo
        return dt.datetime.now(ZoneInfo("America/Los_Angeles")).replace(tzinfo=None)
    except Exception:  # no time zone data on this machine: winter time is close enough to pick the next meeting
        return dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) - dt.timedelta(hours=8)


def span(it):
    """Start and end for the calendar entry, or None when the listing has no usable start."""
    try:
        s = when(it["start"])
        e = when(it["end"]) if it.get("end") else None
    except (KeyError, ValueError):
        return None
    # A few WSU Involve listings end on a later day (a wrong end date, or a table that runs
    # several days). The entry covers the first day only, the same as the app shows it.
    if e and e - s > dt.timedelta(hours=24):
        first = s.replace(hour=e.hour, minute=e.minute)
        e = first if first > s else None
    if not e or e <= s:  # a calendar entry needs an end after its start
        e = s + dt.timedelta(hours=1)
    return s, e


def club_span(it, now):
    """The next weekly meeting, as start and end, or None when the club has no plain weekly time."""
    days, time, meet = it.get("days"), it.get("time"), it.get("meet") or ""
    if not days or not time or DATED.search(meet):
        return None
    try:
        h, mi = (int(x) for x in time.split(":"))
        days = [int(d) for d in days]
    except (TypeError, ValueError):
        return None
    if not all(0 <= d <= 6 for d in days) or not (0 <= h <= 23 and 0 <= mi <= 59):
        return None
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    for i in range(8):
        d = today + dt.timedelta(days=i)
        if (d.weekday() + 1) % 7 not in days:  # Python counts Monday as 0, the data counts Sunday as 0
            continue
        s = d.replace(hour=h, minute=mi)
        if s > now:
            return s, s + dt.timedelta(hours=1)
    return None


def build(lines):
    return "\r\n".join(fold(l) for l in HEAD + lines + ["END:VCALENDAR"]) + "\r\n"


def event_file(it, stamp):
    s, e = span(it)
    loc = it.get("loc") or ""
    details = "Put it on your calendar and go" + (": " + loc if loc else "") + ".\n\n" + (it.get("url") or "") + FOOT
    lines = ["BEGIN:VEVENT", "UID:" + it["id"] + "-" + s.strftime("%Y%m%d") + "@sundayplan", "DTSTAMP:" + stamp,
             "DTSTART;TZID=America/Los_Angeles:" + s.strftime(FMT), "DTEND;TZID=America/Los_Angeles:" + e.strftime(FMT),
             "SUMMARY:" + esc(it.get("title") or "Event")]
    if loc:
        lines.append("LOCATION:" + esc(loc))
    lines.append("DESCRIPTION:" + esc(details))
    if it.get("url"):
        lines.append("URL:" + it["url"])
    lines.append("END:VEVENT")
    return build(lines)


def club_file(cid, title, step, it, when_, stamp):
    """A weekly repeat for a club. `it` is the WSU Involve club; cid, title and step are the ones the app shows."""
    s, e = when_
    where = place(it)
    step = step or ("Go to a meeting: " + it["meet"] + (", " + where if where else "")
                    + ". Check the club page first in case it moved.")
    url = it.get("url") or ""
    lines = ["BEGIN:VEVENT", "UID:" + cid + "-" + s.strftime("%Y%m%d") + "@sundayplan", "DTSTAMP:" + stamp,
             "DTSTART;TZID=America/Los_Angeles:" + s.strftime(FMT), "DTEND;TZID=America/Los_Angeles:" + e.strftime(FMT),
             "RRULE:FREQ=WEEKLY;BYDAY=" + ",".join(BYDAY[int(d)] for d in it["days"]),
             "SUMMARY:" + esc(title + " meeting")]
    if where:
        lines.append("LOCATION:" + esc(where))
    lines.append("DESCRIPTION:" + esc(step + "\n\n" + url + FOOT))
    if url:
        lines.append("URL:" + url)
    lines.append("END:VEVENT")
    return build(lines)


def curated_links(path):
    """Hand-checked listings that point at a WSU Involve club, by that club's id."""
    try:
        with open(path, encoding="utf-8") as f:
            rows = json.load(f)
    except (OSError, ValueError):
        return {}
    return {c["involve"]: c for c in rows if isinstance(c, dict) and c.get("involve") and c.get("id")}


def main():
    src, out = sys.argv[1], sys.argv[2]
    cur = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(src)), "curated.json")
    with open(src, encoding="utf-8") as f:
        rows = json.load(f)
    links = curated_links(cur)
    os.makedirs(out, exist_ok=True)
    now = pacific_now()
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M00Z")
    ids, events, clubs = [], 0, 0

    def write(fid, body):
        with open(os.path.join(out, fid + ".ics"), "w", encoding="utf-8", newline="") as f:
            f.write(body)
        ids.append(fid)

    for it in rows:
        if not isinstance(it, dict) or not SAFE_ID.fullmatch(it.get("id", "")):
            continue
        if it.get("type") == "event" and span(it):
            write(it["id"], event_file(it, stamp))
            events += 1
        elif it.get("type") == "club":
            when_ = club_span(it, now)
            if not when_:
                continue
            c = links.get(it["id"])
            if c:
                # The app shows the hand-checked listing in place of the club. One with its own dates puts those on
                # the calendar first, so it gets no weekly file.
                if c.get("dates") or c.get("type") == "event" or not SAFE_ID.fullmatch(c["id"]) or c["id"] in ids:
                    continue
                write(c["id"], club_file(c["id"], c.get("title") or it.get("title") or "Club", c.get("step"), it, when_, stamp))
            else:
                write(it["id"], club_file(it["id"], it.get("title") or "Club", None, it, when_, stamp))
            clubs += 1
    with open(os.path.join(out, "index.json"), "w", encoding="utf-8") as f:
        json.dump(ids, f)
    print("WROTE " + str(len(ids)) + " calendar files to " + out + " (" + str(events) + " events, " + str(clubs) + " clubs)")


if __name__ == "__main__":
    main()
