#!/usr/bin/env python3
"""Sundae daily refresh.

Usage: python3 refresh.py OUT_DIR
Downloads WSU Involve (events, organizations) and employer internship boards with curl,
then writes OUT_DIR/involve.json and OUT_DIR/jobs.json (one JSON array each, a record
per line, first record {"meta": ...}). Exits non-zero and writes nothing for a source
whose download looks wrong, so the last good file stays live.
"""
import datetime as dt
import glob
import html
import json
import os
import re
import subprocess
import sys
import tempfile
from zoneinfo import ZoneInfo

OUT = sys.argv[1]
RAW = tempfile.mkdtemp(prefix="sp-raw-")
PT = ZoneInfo("America/Los_Angeles")
NOW = dt.datetime.now(PT)
TODAY = NOW.date().isoformat()
BOARDS = ("robinhood allworthfinancial stripe coinbase databricks airbnb pinterest lyft figma roblox tanium affirm "
          "brex carta gusto point72 imc drweng akunacapital spacex cloudflare datadog mongodb duolingo").split()


def fetch(url, name):
    path = os.path.join(RAW, name)
    for _ in range(2):
        r = subprocess.run(["curl", "-sS", "-L", "-m", "60", "-o", path, "-w", "%{http_code}", url], capture_output=True, text=True)
        if r.stdout.strip() == "200":
            try:
                return json.load(open(path, encoding="utf-8"))
            except Exception:
                pass
    return None


def text(s, n=0):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or ""))
    s = re.sub(r"\s+", " ", s).strip()
    if n and len(s) > n:
        cut = s[:n]
        dot = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
        s = cut[: dot + 1] if dot > n * 0.5 else cut[: cut.rfind(" ")].rstrip(",;:") + "…"
    return s


# ---------- major groups ----------
G = {
    "finance": r"financ\w*|invest\w*|real estate|insurance|banking|fintech|actuar\w*|trading",
    "accounting": r"accounting|accountan\w*|beta alpha psi|vita",
    "marketing": r"marketing|advertis\w*|sales|deca",
    "management": r"human resources?|people in the workplace|shrm|supply chain",
    "mis": r"information systems|mis club|cyber ?security",
    "entrepreneurship": r"entrepreneur\w*|startups?|innovation",
    "intlbus": r"international business|ibus",
    "hospitality": r"hospitality|wine|viticulture|beverage|culinary|sigma iota|eta sigma delta",
    "biz": r"business|alpha kappa psi|delta sigma pi",
    "cs": r"comput\w*|software|coding|competitive programming|linux|cyber\w*|hack\w*|game dev\w*|acm|data science|data analytics|machine learning|artificial intelligence|leetcode|girls who code|robot\w*",
    "engineering": r"engineer\w*|robot\w*|robosub|aerospace|rocket\w*|formula sae|racing|steel bridge|concrete canoe|ieee|asme|asce|architect\w*|construction|material advantage|materials science|interior design|landscape|cougs in space|mca student",
    "artsci": r"history|philosoph\w*|english|creative writing|literature|literary|fine arts?|art club|music\w*|choir|orchestra|theatre|theater|psycholog\w*|sociolog\w*|anthropolog\w*|political|politics|pre-?law|law society|mock trial|model un\w*|math\w*|statistic\w*|physics|astronom\w*|chemistry|chemical society|biolog\w*|zoolog\w*|criminal justice|criminolog\w*|linguistic\w*|digital technology|geolog\w*",
    "agriculture": r"agricultur\w*|horticultur\w*|animal scien\w*|food scien\w*|soil|crops?|environment\w*|sustainab\w*|wildlife|forestry|apparel|fashion|textiles?|human development|econ club|economic\w*|dairy|equine|rodeo|entomolog\w*|raptor",
    "communication": r"journalis\w*|media|broadcast\w*|cable 8|public relations|prssa|communication\w*|film\w*|magazine|podcast\w*|photograph\w*",
    "education": r"education|educators?|teach\w*|kinesiolog\w*|sport management|sports medicine|athletic training",
    "health": r"pre-?med\w*|medical|medicine|nurs\w*|pre-?health|public health|pharmac\w*|pre-?dental|physical therapy|pre-?pt|occupational therapy|neuroscience|microbio\w*|biochem\w*|genetic\w*|pre-?vet\w*|veterinar\w*|speech and hearing|nutrition|exercise physiology|molecular bio\w*|rho[- ]nu",
}
GRX = {k: re.compile(r"\b(" + v + r")\b", re.I) for k, v in G.items()}


def groups(s):
    return [k for k, rx in GRX.items() if rx.search(s or "")]


# ---------- clubs ----------
DAYRX = [
    (0, r"sun(day)?s?"), (1, r"mon(day)?s?"), (2, r"tue(s|sday)?s?"), (3, r"wed(nesday)?s?"),
    (4, r"thu(r|rs|rsday)?s?"), (5, r"fri(day)?s?"), (6, r"sat(urday)?s?"),
]
IRREG = re.compile(r"january|february|march|april|september|october|november|december|every other|bi-?weekly|monthly|month|first|second|third|1st|2nd|3rd|last|tba|tbd|varies|vary|discord|announce|typically|usually", re.I)


def parse_meet(s):
    low = (s or "").lower().replace("’", "'").replace("'s", "s")
    days = [d for d, rx in DAYRX if re.search(r"\b" + rx + r"\b", low)]
    if re.search(r"\bmwf\b", low):
        days = sorted(set(days + [1, 3, 5]))
    time = None
    mil = re.search(r"\b([01]\d|2[0-3])([0-5]\d)\b", low)
    m = re.search(r"\b(\d{1,2})(?!\d|\s*(?:th|st|nd|rd)\b)(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?", low)
    if mil and not re.search(r"\d{4}\s*[-–]\s*\d{4}", low) and "20" != mil.group(1):
        time = f"{mil.group(1)}:{mil.group(2)}"
    elif m and 1 <= int(m.group(1)) <= 12:
        h, mi, ap = int(m.group(1)), int(m.group(2) or 0), m.group(3)
        if not ap:
            rest = re.search(r"(a\.?m\.?|p\.?m\.?)", low[m.end():])
            ap = rest.group(1) if rest else None
        if ap:
            pm = ap.startswith("p")
            h = (h % 12) + (12 if pm else 0)
            time = f"{h:02d}:{mi:02d}"
        elif h <= 7 or h == 12:
            time = f"{(h % 12) + 12:02d}:{mi:02d}"
    return days, time, bool(IRREG.search(low)) or not days


IG_URL = re.compile(r"instagram\.com/([A-Za-z0-9_.]+)", re.I)
IG_AT = re.compile(r"(?:instagram|insta|\big)\b[^@\n]{0,25}(?<![A-Za-z0-9._%+-])@\s?([A-Za-z0-9_.]{3,30})", re.I)
IG_TAIL = re.compile(r"(?<=[a-z0-9_.])(?:Discord|Facebook|Email|E-mail|Twitter|Website|Linktree|TikTok|Tiktok|GroupMe|Groupme|YouTube|Youtube|LinkedIn|Linkedin|Snapchat|Follow|Contact|Meetings?|Join|Check|Please|Questions)\b.*$")
IG_SKIP = {"p", "reel", "reels", "explore", "stories", "accounts", "tv"}


def instagram(raw):
    """The club's Instagram handle, only when the club's own listing gives one. Never guessed."""
    t = html.unescape(re.sub(r"<[^>]+>", " ", raw or "")).replace("\u200b", "")
    m = IG_URL.search(t)
    h = m.group(1) if m and m.group(1).lower() not in IG_SKIP else None
    if not h:
        m = IG_AT.search(t)
        h = m.group(1) if m else None
    if not h:
        return None
    h = re.sub(r"https?.*$", "", h)              # a link pasted straight after the handle
    if h[:1].islower() or h[:1].isdigit():
        h = re.sub(r"[A-Z].*$", "", h)           # handles are lowercase, so a capital starts the next word
    else:
        h = IG_TAIL.sub("", h)
    h = h.strip("._").lower()
    return h if 3 <= len(h) <= 30 and ".." not in h else None


def club_record(o):
    cats = o.get("categories") or []
    if "* Department" in cats or "* Residence Life Organization" in cats:
        return None
    name = text(o.get("name"))
    desc = text(o.get("description"), 220)
    kind = "greek" if "* Fraternity or Sorority Organization" in cats else "sport" if any("Sports Club" in c for c in cats) else "club"
    g = groups(name)
    g2 = [x for x in groups(text(o.get("description"))[:400]) if x not in g] if ("Academic" in cats or "Honor Society" in cats) else []
    meet = text(o.get("regularMeetingTime"))
    where = text(o.get("regularMeetingLocation"))
    days, time, irregular = parse_meet(meet)
    rec = {
        "id": "c-" + o["uri"], "type": "club", "src": "involve", "kind": kind, "title": name,
        "org": {"greek": "Fraternity or sorority", "sport": "Sport club"}.get(kind, "Student organization"),
        "sum": desc, "url": "https://wsu.presence.io/organization/" + o["uri"],
        "g": g, "g2": g2, "cats": [c for c in cats if not c.startswith("*") and c not in ("Involve Finance", "Graduate")],
        "members": o.get("memberCount") or 0,
    }
    ig = instagram(o.get("description"))
    if ig: rec["ig"] = ig
    if meet: rec["meet"] = meet
    if where: rec["where"] = where
    if days: rec["days"] = days
    if time and days and not irregular: rec["time"] = time
    if "Graduate" in cats: rec["grad"] = True
    if re.search(r"recovery|support group", name, re.I): rec["support"] = True
    return rec


# ---------- events ----------
def event_record(e, org_groups, org_cats={}):
    try:
        s = dt.datetime.fromisoformat(e["startDateTimeUtc"].replace("Z", "+00:00")).astimezone(PT)
        en = dt.datetime.fromisoformat(e["endDateTimeUtc"].replace("Z", "+00:00")).astimezone(PT)
    except Exception:
        return None
    if en < NOW - dt.timedelta(hours=1):
        return None
    name = text(e.get("eventName"))
    tags = e.get("tags") or []
    org = text(e.get("organizationName"))
    g = sorted(set(groups(name) + org_groups.get(e.get("organizationUri"), [])))
    rec = {
        "id": "e-" + e["uri"], "type": "event", "src": "involve", "title": name, "org": org,
        "sum": text(e.get("description"), 220), "url": "https://wsu.presence.io/event/" + e["uri"],
        "start": s.strftime("%Y-%m-%dT%H:%M"), "end": en.strftime("%Y-%m-%dT%H:%M"),
        "loc": text(e.get("location")), "g": g,
        "tags": [t for t in tags if not t.startswith(("Fraternity", "Audience", "Involve", "Center Check"))],
    }
    if any(t.startswith("Fraternity") for t in tags) or re.search(r"\bchapter\b|panhellenic|interfraternity", name, re.I):
        rec["greek"] = True
    if re.search(r"recovery", org + " " + name, re.I): rec["support"] = True
    if "Career & Self Development" in tags or re.search(r"career|r[eé]sum[eé]|internship|interview|networking|scholarship|fafsa", name, re.I):
        rec["career"] = True
    perks = []
    if "Food" in tags or re.search(r"free food|pancake|pizza|hot chocolate|cocoa|donut|doughnut|snack|coffee|breakfast|lunch|dinner|bbq|ice cream|soda|taco|cookie|potluck|banquet", name, re.I): perks.append("Food")
    for label, rx in (("Film", r"films?|movie"), ("Class", r"fitness|yoga|zumba|clinic|training|workshop"), ("Crafts", r"craft\w*|making|paint\w*|diy"),
                      ("Games", r"bingo|trivia|game night|lan|tournament|karaoke"), ("Live show", r"concert|recital|show|showcase|jazz|nuthouse|live music")):
        if re.search(r"\b(" + rx + r")\b", name, re.I): perks.append(label)
    if perks: rec["perks"] = perks
    if "* Residence Life Organization" in org_cats.get(e.get("organizationUri"), []): rec["res"] = True
    return rec


# ---------- jobs ----------
FIELDS = [
    ("Accounting and tax", ["accounting", "finance"], r"accounting|accountant|tax\b|audit\w*|controller"),
    ("Finance and trading", ["finance"], r"financ\w*|capital markets|trading|trader|investment|sector analyst|fundamental|treasury|economist|quantitative|risk|investor relations"),
    ("Software", ["cs", "engineering", "mis"], r"software|developer|\bswe\b|security|it engineer|cloud|firmware|site reliability|infrastructure|machine learning|deep learning|\bai\b|solutions engineer|analytics engineer|forward deployed|performance engineer|platform engineer|backend|front-?end|full.?stack"),
    ("Data", ["cs", "mis"], r"data scien\w*|data analy\w*|data engineer|analytics|research analyst"),
    ("Design", ["artsci", "communication"], r"design\w*|\bux\b|creative"),
    ("Legal and policy", ["artsci"], r"legal|policy|counsel|compliance|regulatory|privacy|government affairs|external affairs"),
    ("Engineering", ["engineering"], r"engineer\w*"),
    ("Business", ["marketing", "management", "biz", "communication"], r"sales|marketing|business|operations|strategy|people|recruit\w*|product manage\w*|content|communications|partnership\w*|programs?|sourcing|systems|product"),
]
# Not for undergraduates. Legal internships at these companies are for law students (checked December 7, 2026).
SKIP_JOB = re.compile(r"\b(phd|ph\.d|doctoral|mba|master'?s?|high school|postdoc\w*|graduate research|legal intern\w*|law clerk|law student\w*)\b", re.I)
US = re.compile(r"(?i:united states|\busa?\b|remote|new york|nyc|san francisco|seattle|chicago|bellevue|austin|boston|los angeles|washington|california|texas|menlo park|mountain view|palo alto|pittsburgh|denver|atlanta|san mateo|stamford|durham|addison|hawthorne|starbase|cape canaveral|redmond|flexible|in-office)|,\s?[A-Z]{2}\b")
NOT_US = re.compile(r"toronto|canada|london|uk\b|dublin|ireland|paris|france|singapore|hong kong|sydney|australia|amsterdam|netherlands|india|bengaluru|bangalore|tokyo|japan|berlin|germany|mexico|brazil|são paulo|sao paulo|poland|warsaw|israel|tel aviv|zug|switzerland|lisbon|portugal|emea|apac|asia|mumbai|seoul|taiwan|china|shanghai", re.I)
WA = re.compile(r"(?i:washington(?!,? d\.?c)|seattle|bellevue|redmond|kirkland|remote|flexible)|\bWA\b")
NAMES = {"drweng": "DRW", "imc": "IMC Trading", "akunacapital": "Akuna Capital", "point72": "Point72", "mongodb": "MongoDB", "spacex": "SpaceX", "allworthfinancial": "Allworth Financial"}


def job_records(boards):
    out, seen = [], {}
    for board, data in boards.items():
        for j in data.get("jobs", []):
            title = text(j.get("title"))
            if not re.search(r"\bintern(ship)?s?\b", title, re.I) or SKIP_JOB.search(title):
                continue
            loc = text((j.get("location") or {}).get("name"))
            if NOT_US.search(loc + " " + title) and not re.search(r"new york|san francisco|seattle|remote, us", loc, re.I):
                continue
            if not US.search(loc):
                continue
            org = j.get("company_name") or NAMES.get(board) or board.title()
            org = NAMES.get(board, org)
            field, g = "Other", []
            for label, gg, rx in FIELDS:
                if re.search(r"\b(" + rx + r")\b", title, re.I):
                    field, g = label, gg
                    break
            key = (org, title)
            if key in seen:
                if loc not in seen[key]["loc"]:
                    seen[key]["loc"] += "; " + loc
                continue
            rec = {
                "id": f"j-{board}-{j['id']}", "type": "career", "src": "employer", "sub": "posting",
                "title": title, "org": org, "loc": loc, "url": j.get("absolute_url"),
                "posted": (j.get("updated_at") or "")[:10], "field": field, "g": g, "scope": "beyond",
                "sum": f"{field} internship at {org}. Open the posting to check who it is open to and when it closes.",
            }
            if WA.search(loc): rec["wa"] = True
            if re.search(r"freshm[ae]n|sophomore|first[- ]year|second[- ]year|explore|discover", title, re.I): rec["yrs"] = [1, 2]
            seen[key] = rec
            out.append(rec)
    return out


def write(name, meta, rows):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name)
    with open(path, "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in [{"meta": meta}] + rows) + "\n]\n")
    print(f"WROTE {name}: {len(rows)} records, {os.path.getsize(path)} bytes")


def main():
    status = 0
    built = NOW.strftime("%Y-%m-%dT%H:%M")
    orgs = fetch("https://api.presence.io/wsu/v1/organizations", "orgs.json")
    events = fetch("https://api.presence.io/wsu/v1/events", "events.json")
    if not isinstance(orgs, list) or not isinstance(events, list) or len(orgs) < 200 or len(events) < 20:
        print("SKIPPED involve.json: the WSU Involve download failed or looks too small")
        status = 2
    else:
        clubs = [r for r in (club_record(o) for o in orgs) if r]
        org_groups = {o["uri"]: groups(text(o.get("name"))) for o in orgs}
        org_cats = {o["uri"]: o.get("categories") or [] for o in orgs}
        evs = sorted((r for r in (event_record(e, org_groups, org_cats) for e in events) if r), key=lambda r: r["start"])
        if len(clubs) < 150:
            print("SKIPPED involve.json: too few clubs after filtering")
            status = 2
        else:
            write("involve.json", {"builtAt": built, "source": "WSU Involve (wsu.presence.io)", "clubs": len(clubs), "events": len(evs)}, clubs + evs)

    boards = {}
    for b in BOARDS:
        d = fetch(f"https://boards-api.greenhouse.io/v1/boards/{b}/jobs", f"gh_{b}.json")
        if isinstance(d, dict) and isinstance(d.get("jobs"), list):
            boards[b] = d
    if len(boards) < 16:
        print(f"SKIPPED jobs.json: only {len(boards)} of {len(BOARDS)} employer boards answered")
        status = status or 3
    else:
        jobs = sorted(job_records(boards), key=lambda r: r["posted"], reverse=True)
        write("jobs.json", {"builtAt": built, "source": "Employer career pages", "boards": len(boards), "jobs": len(jobs)}, jobs)
    sys.exit(status)


main()
