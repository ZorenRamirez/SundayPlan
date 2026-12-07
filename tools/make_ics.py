#!/usr/bin/env python3
"""Sundae: one ready-made calendar file per campus event.

Usage: python3 make_ics.py <involve.json> <out dir>

iPhone Safari opens a link to a real .ics file straight into its Add to Calendar sheet.
A file made inside the page cannot be relied on to do that, so the publish step builds
these files and the app links to them. Writes <out dir>/<event id>.ics and
<out dir>/index.json (the list of ids that have a file). Nothing here is committed:
the repository keeps only an empty app/ics/index.json.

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


def event_file(it, stamp):
    s, e = span(it)
    fmt = "%Y%m%dT%H%M00"
    loc = it.get("loc") or ""
    details = ("Put it on your calendar and go" + (": " + loc if loc else "") + ".\n\n" + (it.get("url") or "")
               + "\n\nFrom Sundae. Confirm details with the organizer before you go.")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sundae//EN", "CALSCALE:GREGORIAN"] + TZ + [
        "BEGIN:VEVENT", "UID:" + it["id"] + "-" + s.strftime("%Y%m%d") + "@sundayplan", "DTSTAMP:" + stamp,
        "DTSTART;TZID=America/Los_Angeles:" + s.strftime(fmt), "DTEND;TZID=America/Los_Angeles:" + e.strftime(fmt),
        "SUMMARY:" + esc(it.get("title") or "Event")]
    if loc:
        lines.append("LOCATION:" + esc(loc))
    lines.append("DESCRIPTION:" + esc(details))
    if it.get("url"):
        lines.append("URL:" + it["url"])
    lines += ["END:VEVENT", "END:VCALENDAR"]
    return "\r\n".join(fold(l) for l in lines) + "\r\n"


def main():
    src, out = sys.argv[1], sys.argv[2]
    with open(src, encoding="utf-8") as f:
        rows = json.load(f)
    os.makedirs(out, exist_ok=True)
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M00Z")
    ids = []
    for it in rows:
        if it.get("type") != "event" or not re.fullmatch(r"[A-Za-z0-9._-]+", it.get("id", "")) or not span(it):
            continue
        with open(os.path.join(out, it["id"] + ".ics"), "w", encoding="utf-8", newline="") as f:
            f.write(event_file(it, stamp))
        ids.append(it["id"])
    with open(os.path.join(out, "index.json"), "w", encoding="utf-8") as f:
        json.dump(ids, f)
    print("WROTE " + str(len(ids)) + " calendar files to " + out)


if __name__ == "__main__":
    main()
