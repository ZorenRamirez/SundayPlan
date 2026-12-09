/* Sundae. Reads data/curated.json (hand-checked), data/involve.json (WSU Involve clubs and
   events) and data/jobs.json (employer internship postings). The last two are rebuilt daily. */
(() => {
'use strict';

// ---------- reference data ----------
const KEY = 'sundayplan.v3';
const TYPES = {
  career: ['Internships and jobs', 'Career'], scholarship: ['Scholarships', 'Scholarship'], club: ['Clubs', 'Club'],
  service: ['Volunteering', 'Service'], competition: ['Competitions', 'Competition'], leadership: ['Leadership roles', 'Leadership'],
  program: ['Outside programs', 'Program'], event: ['Campus events', 'Event'],
};
const YEARS = ['', 'First-year', 'Sophomore', 'Junior', 'Senior'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const SKIPS = ['No time this week', 'Did not want to go alone', 'Not interested', 'Listing looked wrong'];
const CARSON = ['finance', 'accounting', 'marketing', 'management', 'mis', 'entrepreneurship', 'intlbus', 'hospitality', 'business'];
const m = (g, names) => names.split('|').map((n) => [g, n]);
const COLLEGES = [
  ['Carson College of Business', [['finance', 'Finance'], ['accounting', 'Accounting'], ['marketing', 'Marketing'], ['management', 'Management'],
    ['mis', 'Management Information Systems'], ['entrepreneurship', 'Entrepreneurship'], ['intlbus', 'International Business'],
    ['hospitality', 'Hospitality Business Management'], ['hospitality', 'Wine and Beverage Business Management'], ['business', 'Business, not certified yet']]],
  ['Voiland College of Engineering and Architecture', [...m('cs', 'Computer Science|Software Engineering|Computer Engineering'),
    ...m('engineering', 'Architecture|Bioengineering|Chemical Engineering|Civil Engineering|Construction Engineering|Construction Management|Electrical Engineering|Interior Design|Landscape Architecture|Materials Science and Engineering|Mechanical Engineering')]],
  ['College of Arts and Sciences', [...m('artsci', "Anthropology|Asian Studies|Basic Medical Sciences|Biology|Chemistry|Comparative Ethnic Studies|Criminal Justice and Criminology|Digital Technology and Culture|English|Fine Arts|Foreign Languages and Cultures|History|Human Biology|Humanities|Mathematics|Music|Philosophy|Physics and Astronomy|Political Science|Psychology|Public Affairs|Social Sciences|Social Studies|Sociology|Women's Studies|Zoology"), ['cs', 'Data Analytics']]],
  ['Agricultural, Human, and Natural Resource Sciences', m('agriculture', 'Agricultural and Food Systems|Animal Sciences|Apparel, Merchandising, Design, and Textiles|Earth and Environmental Sciences|Economic Sciences|Food Science|Human Development|Integrated Plant Sciences')],
  ['Murrow College of Communication', m('communication', 'Journalism and Media Production|Strategic Communication')],
  ['Education, Sport, and Human Sciences', m('education', 'Education|Kinesiology|Secondary Education|Sport Management|Sports Medicine')],
  ['Health sciences', m('health', 'Nutrition and Exercise Physiology|Speech and Hearing Sciences|Nursing|Biochemistry|Genetics and Cell Biology|Microbiology|Neuroscience')],
  ['Still deciding', [['undecided', 'Undecided or exploring']]],
];
const MAJOR_GROUP = {};
COLLEGES.forEach(([, list]) => list.forEach(([g, n]) => { MAJOR_GROUP[n] = g; }));
const VIEWS = [['week', 'This week'], ['list', 'My List'], ['calendar', 'Calendar'], ['clubs', 'Clubs'], ['internships', 'Internships']];
const PAGE_NAMES = { week: 'This week', list: 'My List', calendar: 'Calendar', clubs: 'Clubs', internships: 'Internships', search: 'Search', you: 'You' };
const TZ = (() => { try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', timeZoneName: 'short' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName').value; } catch (e) { return 'PT'; } })();
const ICONS = {
  list: 'M4 6h16M4 12h16M4 18h10', cal: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  users: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.87M16 3.13a3.5 3.5 0 0 1 0 6.75',
  brief: 'M4 8h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0',
  check: 'M5 12.5l4.5 4.5L19 7.5', plus: 'M12 5v14M5 12h14', ext: 'M8 16L16 8M9 8h7v7', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7.5V12l3 2',
  pin: 'M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', x: 'M6 6l12 12M18 6L6 18',
  dots: 'M5 12h.01M12 12h.01M19 12h.01', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
  flame: 'M12 3c1 3 4.5 4.8 4.5 9a4.5 4.5 0 0 1-9 0c0-1.7.8-2.8 1.6-3.7.4 1.2 1 1.9 1.7 2.2C10.5 8.3 11 5.5 12 3z',
};

// ---------- small helpers ----------
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"${n === 'dots' ? ' style="stroke-width:3"' : ''}><path d="${ICONS[n]}"/></svg>`;
// The check-off control: a round box that fills in once the action is done. Tapping it again undoes it.
const checkBtn = (id, label, on, aria) => `<button class="check${on ? ' on' : ''}" data-act="done" data-id="${id}" aria-pressed="${on ? 'true' : 'false'}"${aria ? ` aria-label="${aria}"` : ''}><i class="box">${ico('check')}</i><span>${on ? 'Done' : label}</span>${on ? '<small>Undo</small>' : ''}</button>`;
const P = (s) => { const [d, t = '00:00'] = s.split('T'); const [y, mo, dd] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number); return new Date(y, mo - 1, dd, h, mi); };
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtTime = (d) => { let h = d.getHours(); const mi = d.getMinutes(); const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return mi ? `${h}:${pad(mi)} ${ap}` : `${h} ${ap}`; };
const fmtDay = (d) => `${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`;
const daysTo = (d) => Math.round((dayStart(d) - dayStart(new Date())) / 864e5);
const rel = (d) => { const n = daysTo(d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? `${-n} days ago` : `in ${n} days`; };
const weekStart = (d) => { const s = dayStart(d); return addDays(s, -s.getDay()); };
const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------- state ----------
const DEF = { name: '', major: 'Finance', year: 1, interests: Object.keys(TYPES), commit: 'steady', scope: 'both', paid: true, away: false, busy: [],
  list: {}, swapped: {}, dismissed: {}, skips: [], doneLog: [], sumDay: 0, sumTime: '18:00', welcome: true, updatedAt: 0, picks: null, weekOf: 0 };
const START_PICKS = 3; // every week opens with three picked actions. The student removes some or adds more from there
function normalize(s) {
  const out = { ...clone(DEF), ...(s && typeof s === 'object' ? s : {}) };
  if (!MAJOR_GROUP[out.major]) out.major = 'Finance';
  out.year = Math.min(4, Math.max(1, Number(out.year) || 1));
  for (const k of ['interests', 'busy', 'skips', 'doneLog']) if (!Array.isArray(out[k])) out[k] = clone(DEF[k]);
  for (const k of ['list', 'dismissed', 'swapped']) if (!out[k] || typeof out[k] !== 'object') out[k] = {};
  if (!Array.isArray(out.picks)) out.picks = null; // null: choose this week's picks afresh
  return out;
}
let state = (() => { try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { return normalize(null); } })();
const ui = { view: 'week', open: null, hDay: '', hTab: 'you', clubDay: '', clubCat: '', clubQ: '', clubAll: false, jobField: '', jobWA: false,
  exQ: '', exType: '', exScope: '', calMonth: null, calSel: '', confirmReset: false, dropped: null, hMore: false, scrollTo: null, lim: { clubs: 12, jobs: 15, ex: 18 } };

let remote = null, remoteOK = false, saveTimer = null, writing = false, dirty = false;
function save() {
  state.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep going in memory */ }
  if (remote) { dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(flush, 900); }
}
async function flush() {
  if (writing || !dirty || !remote) return;
  writing = true; dirty = false;
  try { await remote.set({ state: JSON.stringify(state), updatedAt: state.updatedAt }); remoteOK = true; }
  catch (e) { remoteOK = false; if (e && e.code !== 'unavailable') remote = null; }
  writing = false;
  if (dirty) flush();
  shell();
}
const CAP = { dl: null, ready: null };
function initCapabilities() {
  const use = window.claude && window.claude.use ? (n) => window.claude.use(n).catch(() => null) : null;
  if (!use) { CAP.ready = Promise.resolve(); return; }
  CAP.ready = use('downloads').then((d) => { CAP.dl = d; });
  use('sample').then((f) => { ASK.fn = f; $('#askfab').hidden = !f; shell(); });
  Promise.all([use('db'), use('user')]).then(async ([db, user]) => {
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const ref = db.doc('data/users/' + id + '/plan');
    const snap = await ref.get();
    remote = ref;
    const r = snap.exists ? snap.data() : null;
    if (r && typeof r.state === 'string' && (r.updatedAt || 0) > (state.updatedAt || 0)) {
      state = normalize(JSON.parse(r.state));
      rollover();
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
      remoteOK = true; paint();
    } else if (state.updatedAt && (!r || state.updatedAt > (r.updatedAt || 0))) { dirty = true; flush(); }
    else { remoteOK = true; shell(); }
  }).catch(() => {});
}

// ---------- catalog ----------
let ITEMS = [], BYID = {}, META = {}, loaded = false;
// Ids of campus events, and of clubs with a weekly meeting time, that have a ready-made calendar file on this host.
// The public site builds them when it publishes (tools/make_ics.py). Here and inside Claude the list is empty, and
// the file is made in the page.
let ICS_FILES = new Set();
async function loadData() {
  const get = async (f) => { try { const r = await fetch(f); if (!r.ok) throw new Error(r.status); return await r.json(); } catch (e) { return null; } };
  const [cur, inv, jobs, icsIds] = await Promise.all([get('data/curated.json'), get('data/involve.json'), get('data/jobs.json'), get('ics/index.json')]);
  ICS_FILES = new Set(Array.isArray(icsIds) ? icsIds : []);
  const invRows = inv ? inv.slice(1) : [];
  const invById = {};
  invRows.forEach((r) => { invById[r.id] = r; });
  const hide = new Set();
  const curated = (cur ? cur.slice(1) : []).map((l) => {
    const it = { checked: cur[0].meta.checked, ...l };
    const match = it.involve && invById[it.involve];
    if (match) {
      for (const k of ['meet', 'where', 'days', 'time', 'members', 'ig']) if (match[k] != null) it[k] = match[k];
      if (match.type === 'club') it.url = match.url; // the club's own WSU Involve page, where you can join or message it
      hide.add(match.id);
    }
    if (!it.step && !meets(it) && ['club', 'service', 'competition', 'leadership'].includes(it.type)) it.ask = true;
    return it;
  });
  ITEMS = [...curated, ...invRows.filter((r) => !hide.has(r.id)), ...(jobs ? jobs.slice(1) : [])];
  BYID = {};
  ITEMS.forEach((it) => { it.scope = it.scope || 'wsu'; it.cost = it.cost || 'free'; it.g = it.g || []; BYID[it.id] = it; });
  META = { cur: cur && cur[0].meta, inv: inv && inv[0].meta, jobs: jobs && jobs[0].meta };
  loaded = true;
}
// A saved item that has left the catalog (an event that ended) still shows from its snapshot.
const getItem = (id) => BYID[id] || (state.list[id] && state.list[id].snap ? { id, gone: true, g: [], scope: 'wsu', cost: 'free', sum: 'This listing is no longer in the catalog.', ...state.list[id].snap } : null);

// ---------- words for each major ----------
// The big colleges hold very different majors, so a college-wide tag says little: a history club is not a fit for a biology major.
// Outside Carson and computing, each major has its own words: [what fits it, what is related, which job titles fit]. A club,
// event or posting has to match them before the app calls it a fit. Checked against the WSU Involve club list on December 7, 2026.
const PRE = "pre-?(med|health|dental|pharm|pt|optometry|physician)|premed|medlife|hosa\\b|marrow donor";
const LIFE = "biolog|zoolog|wildlife|molecular bio|microbio|genetic|disease diag|public health|undergraduate research|" + PRE;
const ENGR = "society of women engineers|black engineers|hispanic professional engineers|engineers in action|women in stem|stem leaders|vcea|robot|robosub|aerospace|cougs in space|formula sae", SCI = "women in stem|stem leaders|undergraduate research|science punk";
const MAJOR_WORDS = {
  "Mechanical Engineering": ["mechanical|asme\\b|formula sae|racing|robot|robosub|aerospace|cougs in space", ENGR, "mechanical|hardware|manufactur|robotic|propulsion|thermal|aerospace|\\d{4} engineering intern"],
  "Electrical Engineering": ["electrical|electronics|ieee\\b|robot|robosub|ham radio|cougs in space|aerospace", ENGR, "electrical|hardware|firmware|embedded|fpga|circuit|silicon|asic\\b|signal|\\d{4} engineering intern"],
  "Civil Engineering": ["civil engineer|asce\\b|steel bridge|concrete canoe|timber strong|engineers in action|design-build|construction", ENGR, "civil|structural|geotech|construction"],
  "Construction Engineering": ["construction|design-build|mca student|virtual design|steel bridge|concrete canoe|timber strong|civil engineer", ENGR, "construction|project engineer|estimat|field engineer"],
  "Construction Management": ["construction|design-build|mca student|virtual design|timber strong", "steel bridge|concrete canoe|civil engineer|architect", "construction|project engineer|estimat|field engineer"],
  "Chemical Engineering": ["chemical engineer|aiche|material advantage|nuclear society|chemistry club", ENGR, "chemical|process engineer|materials|\\d{4} engineering intern"],
  "Materials Science and Engineering": ["material advantage|materials|nuclear society|chemical engineer|aiche", ENGR, "materials|metallurg|process engineer|\\d{4} engineering intern"],
  "Bioengineering": ["biomedical engineering|bioengineer|asabe", ENGR + "|pre-?(med|health)|premed", "biomedical|bioengineer|medical device|biotech"],
  "Architecture": ["architect|design-build|virtual design|timber strong", "interior design|construction|art club", "architect|\\bbim\\b|drafter"],
  "Interior Design": ["interior design|design-build|virtual design", "architect|art club|fashion|apparel", "interior design"],
  "Landscape Architecture": ["landscape|horticultur|architect|design-build", "environment|sustainab|wildlife|organic agriculture", "landscape|urban plan"],
  "Biology": ["biolog|zoolog|wildlife|molecular bio|microbio|genetic|undergraduate research|raptor|pre-?(med|health)|premed", LIFE + "|pre-?vet|" + SCI, "biolog|biotech|life science|lab(oratory)? (assistant|tech)|research assistant"],
  "Zoology": ["zoolog|wildlife|raptor|pre-?vet|companion animal|human animal bond|animal scien", LIFE + "|" + SCI, "zoo|wildlife|animal|biolog"],
  "Human Biology": [PRE + "|public health|anthropolog|undergraduate research|disease diag", LIFE + "|" + SCI, "clinical|health|biotech|life science|research assistant"],
  "Basic Medical Sciences": [PRE + "|public health|undergraduate research|disease diag|molecular bio", LIFE + "|" + SCI, "clinical|health|biotech|life science|research assistant"],
  "Chemistry": ["chemistry|chemical|aiche|material advantage|forensic|pre-?pharm|undergraduate research", "physics|astronom|pre-?(med|health)|" + SCI, "chemist|chemical|materials|lab(oratory)? (assistant|tech)"],
  "Physics and Astronomy": ["physics|astronom|cougs in space|aerospace|nuclear society|ham radio|undergraduate research", "math|robot|" + SCI, "physic|quantitative|optic|hardware|data scien"],
  "Mathematics": ["math|actuar|statistic|data analytics|undergraduate research", "physics|comput|econ club|leetcode|quiz bowl|" + SCI, "quantitative|\\bquant\\b|data scien|data analy|actuar|statistic|research analyst|trading|machine learning"],
  "Psychology": ["psych|mindful|gerontolog|neuroscience|human development|undergraduate research", "sociolog|anthropolog|public health|students with disabilities|wish education|pre-?health", "people|talent|recruit|user research|ux research|human resources|workplace experience"],
  "Sociology": ["sociolog|criminal justice|project erase|voices of equity|gen action|undergraduate research", "psych|anthropolog|political|public health|pre-?law", "people partner|people analytics|community|policy|workplace experience"],
  "Anthropology": ["anthropolog|archaeolog|forensic|undergraduate research", "history|sociolog|geolog|phi alpha theta", "user research|ux research|museum"],
  "Political Science": ["political|pre-?law|law society|mock trial|aswsu senate|student legal|lobby|phi alpha delta|student local advocacy", "history|philosoph|econ club|criminal justice|quiz bowl|gen action", "policy|government|public affairs|external affairs|regulatory"],
  "Public Affairs": ["political|pre-?law|public health|aswsu senate|student local advocacy|lobby|gen action", "sociolog|econ club|criminal justice|cougs who care", "policy|government|public|community|external affairs"],
  "Criminal Justice and Criminology": ["criminal justice|criminolog|alpha phi sigma|pre-?law|law society|mock trial|police cadet|forensic|phi alpha delta|student legal", "political|sociolog|psych", "investigat|compliance|trust and safety|fraud"],
  "History": ["history|phi alpha theta|anthropolog", "political|philosoph|pre-?law|mock trial|palouse review|crimson review|quiz bowl", "archiv|museum|editorial"],
  "Philosophy": ["philosoph|pre-?law|mock trial", "history|political|palouse review|crimson review|mindful|quiz bowl", "policy|ethic"],
  "English": ["english|palouse review|crimson review|creative writing|literar|daily evergreen", "history|philosoph|magazine|digital media|public relations|prssa|pre-?law|stage student theatre|quiz bowl", "writ|editor|content|communications|copy"],
  "Humanities": ["history|philosoph|palouse review|crimson review|art club", "music|anthropolog|french|german|chinese learning|world music|stage student theatre|quiz bowl", "writ|editor|content"],
  "Foreign Languages and Cultures": ["french|german|chinese learning|language|world music", "international students|international business|japanese student|korean american", "translat|locali[sz]|international|language"],
  "Asian Studies": ["chinese learning|world music", "japanese student|asian pacific american|southeast asian|korean american|vietnamese student|filipino american|international students|history club", "international|translat|locali[sz]"],
  "Comparative Ethnic Studies": ["voices of equity|project erase|council of multicultural", "black student union|mecha\\b|asian pacific american|native american|queer people of color|ku-ah-mah|african diaspora|pacific islanders|sociolog|history club|political|gender and sexuality|first gen", ""],
  "Women's Studies": ["gender and sexuality|voices of equity|project erase", "queer people of color|pacific and asian women|native american women|black women|sociolog|psych|political|public health", ""],
  "Social Sciences": ["history|political|sociolog|psych|anthropolog|econ club|criminal justice", "pre-?law|mock trial|geolog|quiz bowl|undergraduate research", "policy|community|research analyst"],
  "Social Studies": ["history|political|sociolog|anthropolog|econ club|geolog", "pre-?law|mock trial|education|quiz bowl|psych", "educat|teach|policy"],
  "Fine Arts": ["art club|fine art|clay club|digital media|photograph", "aerial dance|music|fashion|apparel|interior design|digital audio|game dev|stage student theatre|luxe", "design|creative|illustrat|visual"],
  "Music": ["music|choral|choir|jazz|clarinet|flute|saxophone|percussion|mariachi|allegro|kappa kappa psi|phi mu alpha|nafme|digital audio|harmony|recital|concert|orchestra|opera|\\bbands?\\b|\\bfas:", "stage student theatre|dance|kzuu|kugr", "music|audio|sound"],
  "Digital Technology and Culture": ["digital media|digital audio|game dev|cable 8|digital technology|photograph", "art club|software development|magazine|comput|data analytics|daily evergreen|kzuu|kugr", "design|\\bux\\b|creative|content|digital|web|video|media"],
  "Agricultural and Food Systems": ["agricultur|agtm|young farmers|dairy|organic|cougs eat beef|soil|horticultur|food science|asabe", "animal scien|environment|wildlife|econ club", "agricultur|agri|food|farm|crop"],
  "Animal Sciences": ["animal|dairy|equine|rodeo|pre-?vet|cougs eat beef|raptor|wildlife|young farmers|prendergast pups|zoolog", "agricultur|agtm", "animal|livestock"],
  "Apparel, Merchandising, Design, and Textiles": ["apparel|fashion|textile|luxe|noir et|merchandis", "marketing club|sales club|art club|interior design", "merchandis|retail|fashion|buyer|apparel|brand"],
  "Earth and Environmental Sciences": ["environment|sustainab|geolog|wildlife|soil|climate|raptor|backcountry hunters|organic agriculture", "horticultur|agricultur|physics|chemistry club|" + SCI, "environment|sustainab|climate|geolog|energy"],
  "Economic Sciences": ["econ club|economic", "financ|invest|actuar|data analytics|political|pre-?law|quiz bowl", "economi|quantitative|research analyst|data analy|financ|policy|strategy|trading"],
  "Food Science": ["food science|cougs eat beef|dairy|nutrition|organic agriculture", "agricultur|chemistry club|microbio|horticultur", "food|quality|product development|beverage"],
  "Human Development": ["human development|gerontolog|wish education|students with disabilities|cougs who care", "psych|education|sociolog|public health|pre-?(pt|health)|mindful", "people|human resources|community|child|workplace experience"],
  "Integrated Plant Sciences": ["horticultur|plant|soil|organic agriculture|agtm|landscape|agricultur", "environment|wildlife|food science|biolog", "plant|agronom|crop|horticultur|agricultur"],
  "Journalism and Media Production": ["journalis|daily evergreen|cable 8|kugr|kzuu|college radio|broadcast|digital media|magazine|podcast|photograph|palouse review|crimson review|science punk|digital audio", "prssa|public relations|communication|stage student theatre", "journalis|editor|content|video|media|writ|communications|producer"],
  "Strategic Communication": ["prssa|public relations|communication|advertis|marketing club|digital media|magazine|daily evergreen", "sales club|cable 8|kugr|kzuu|journalis|professional convention", "communications|marketing|public relations|social media|brand|content|advertis|campaign"],
  "Education": ["educator|teach|nafme|wish education", "education|human development|psych|students with disabilities|quiz bowl|first gen", "educat|teach|tutor|curriculum|instructional"],
  "Secondary Education": ["educator|teach|nafme|wish education", "education|history|math|english|human development|students with disabilities|quiz bowl", "educat|teach|tutor|curriculum|instructional"],
  "Kinesiology": ["kinesiolog|athletic training|pre.?pt|physical therapy|sports medicine|exercise|nutrition|pre-?health", "sport management|pre-?(med|physician)|premed|public health|fitness", "fitness|health|wellness|athletic|physical therap"],
  "Sport Management": ["sport management|club management|athletic training|professional convention", "kinesiolog|marketing club|sales club|hospitality", "sports|athletic|event|partnership"],
  "Sports Medicine": ["athletic training|sports medicine|pre.?pt|physical therapy|kinesiolog|pre-?(med|health|physician)|premed", "nutrition|exercise|public health|sport management|medlife|hosa\\b", "athletic|clinical|physical therap|medical"],
  "Nursing": ["nurs|rho.? ?nu|pre-?health|public health|medlife|hosa\\b|marrow donor|gerontolog|first aid", "pre-?(med|physician|pt)|premed|nutrition|psych|human development|mindful", "nurs|clinical|patient|medical"],
  "Nutrition and Exercise Physiology": ["nutrition|exercise|kinesiolog|food science|pre.?pt|physical therapy|athletic training|pre-?health|public health", "pre-?(med|physician|dental)|premed|fitness|sports medicine", "nutrition|dietet|wellness|fitness|food"],
  "Speech and Hearing Sciences": ["speech|hearing|audiolog|students with disabilities|pre-?health", "psych|education|human development|public health|gerontolog|wish education", "speech|audiolog|clinical"],
  "Biochemistry": ["biochem|molecular bio|chemistry|microbio|genetic|disease diag|undergraduate research|" + PRE, "biolog|public health|" + SCI, "biochem|biotech|chemist|pharma|life science|lab(oratory)? (assistant|tech)"],
  "Genetics and Cell Biology": ["genetic|molecular bio|microbio|biolog|disease diag|undergraduate research|pre-?(med|health|physician)|premed", "biochem|chemistry club|public health|zoolog|" + SCI, "genetic|genomic|biotech|bioinformatic|life science|lab(oratory)? (assistant|tech)"],
  "Microbiology": ["microbio|molecular bio|disease diag|public health|genetic|biolog|food science|undergraduate research|pre-?(med|health|pharm|physician)|premed", "biochem|chemistry club|one health|" + SCI, "microbio|biotech|quality|life science|lab(oratory)? (assistant|tech)"],
  "Neuroscience": ["neuro|psych|molecular bio|undergraduate research|mindful|pre-?(med|health|physician)|premed", "biolog|biochem|public health|medlife|hosa\\b|genetic|" + SCI, "neuro|biotech|clinical|data scien|machine learning|life science"],
};
const wordRx = (s) => (s ? new RegExp('\\b(' + s + ')', 'i') : null);
const MAJOR_RX = Object.fromEntries(Object.entries(MAJOR_WORDS).map(([k, [own, near, job]]) => [k, { own: wordRx(own), near: wordRx(near), job: wordRx(job) }]));
// Clubs for veterinary and graduate students are not suggested to undergraduates.
const NOT_UNDERGRAD = wordRx("veterinar|\\bcvm\\b|acvim|scaaep|theriogenology|behavior club|graduate student|educational psychology");
// Events meant for the members of a group (elections, chapter meetings, study tables) are never picked as someone's action for the week.
const INTERNAL = wordRx("officer elections?|elections?|chapter|council meeting|association meeting|hall government|member development|sign-?in|candidate orientation|capstone meeting|banquet|listening session|finals meeting|grading session|convocation|study tables?|study sessions?|study caf[eé]|office hours|tabling|promotional|fundraiser|soda sale");
const NEW_GRAD = /new grad|recent grad|university grad|full[- ]time/i;

// ---------- matching ----------
const group = () => MAJOR_GROUP[state.major] || 'undecided';
const isCarson = () => CARSON.includes(group());
// Carson majors and the computing majors each have their own tag, so a tag is enough for them. Every other major goes by its words.
const TAGGED = [...CARSON, 'cs'];
function fit(it) { // 0 not for this major, 1 open to all, 2 related, 3 this major
  const key = it.id;
  if (memoFit.has(key)) return memoFit.get(key);
  const f = fitNow(it);
  memoFit.set(key, f);
  return f;
}
function fitNow(it) {
  const g = group(), G = it.g || [], B = it.boost || [], open = G.includes('all') || !G.length;
  if (it.type === 'club' && NOT_UNDERGRAD.test(it.title)) return 0;
  if (it.sub === 'posting' && !G.length) return 0; // a posting has to match the major. It is never just "open to all"
  if (g === 'undecided') return it.sub === 'posting' ? 0 : it.type === 'club' || it.type === 'event' || open ? 1 : 0; // still exploring: clubs, events and things open to all
  if ((it.m || []).includes(state.major)) return 3; // hand-checked for this major
  if (TAGGED.includes(g)) {
    if (G.includes(g) || B.includes(g)) return 3;
    if (isCarson() && (G.includes('biz') || B.includes('biz') || G.includes('business'))) return g === 'business' ? 3 : 2;
    if ((it.g2 || []).includes(g)) return 2;
  } else {
    const W = MAJOR_RX[state.major];
    if (W) {
      if (it.sub === 'posting') return W.job && W.job.test(it.title) ? 3 : 0;
      const hay = it.type === 'event' ? it.title + ' | ' + (it.org || '') : it.title;
      if (W.own.test(hay)) return 3;
      if (W.near && W.near.test(hay)) return 2;
    }
  }
  if (it.type === 'event') return 1; // a campus event is open to everyone, whoever hosts it
  return open ? 1 : 0;
}
function eligible(it) {
  if (it.yrs && !it.yrs.includes(state.year)) return false;
  if (it.notYrs && it.notYrs.includes(state.year)) return false; // for example next year's scholarship application for a senior
  if (state.scope === 'wsu' && it.scope === 'beyond') return false;
  if (!state.paid && it.cost === 'paid') return false;
  if (it.support && !state.support) return false;
  if (it.grad || state.dismissed[it.id]) return false;
  return true;
}
const forYou = (it) => eligible(it) && fit(it) > 0 && it.kind !== 'greek' && !it.greek && state.interests.includes(it.type);

let memoOcc = new Map(), memoScore = new Map(), memoFit = new Map();
function occs(it) { // upcoming dated occurrences
  if (memoOcc.has(it.id)) return memoOcc.get(it.id);
  const out = [], now = new Date(), t0 = dayStart(now);
  if (it.type === 'event' && it.start) {
    const s = P(it.start), end = it.end ? P(it.end) : null;
    let e = end, thru = null;
    // A few WSU Involve listings end on a later day (a wrong end date, or a table that runs several days). The When line
    // and the calendar entry cover the first day only, and the details say what the listing shows. tools/make_ics.py does the same.
    if (end && end - s > 864e5) { thru = end; e = new Date(s); e.setHours(end.getHours(), end.getMinutes(), 0, 0); if (e <= s) e = null; }
    if ((end || s) >= now) out.push({ s, e, thru, label: it.title, loc: it.loc });
  }
  for (const d of it.dates || []) {
    const s = P(d.date + (d.start ? 'T' + d.start : ''));
    if (s >= t0) out.push({ s, e: d.start && d.end ? P(d.date + 'T' + d.end) : null, allDay: !d.start, label: d.label, loc: d.loc, key: d.key, until: !d.start && d.end ? d.end : null });
  }
  if (!out.length && it.days && it.time && !meetOver(it)) {
    const [h, mi] = it.time.split(':').map(Number);
    for (let i = 0; i < 8; i++) {
      const d = addDays(t0, i);
      if (!it.days.includes(d.getDay())) continue;
      const s = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, mi);
      if (s > now) { out.push({ s, e: new Date(+s + 36e5), label: it.title + ' meeting', loc: place(it), weekly: it.days }); break; }
    }
  }
  memoOcc.set(it.id, out);
  return out;
}
function learned(type) {
  let up = 0, down = 0;
  for (const e of state.doneLog) if (e.type === type) up += 2;
  for (const k of state.skips) if (k.type === type && k.reason === 'Not interested') down += 3;
  return Math.min(4, up) - Math.min(6, down);
}
function score(it) {
  if (memoScore.has(it.id)) return memoScore.get(it.id);
  const now = Date.now();
  let s = fit(it) * 10 + learned(it.type);
  if (it.src === 'curated') s += 6;
  if (it.yrs && it.yrs.includes(state.year)) s += 8;
  const o = occs(it)[0];
  if (o) {
    const d = (o.s - now) / 864e5;
    if (it.type === 'event') { s += d <= 7 ? 6 : d <= 30 ? 2 : 0; if (state.busy.includes(o.s.getDay())) s -= 4; }
    else if (it.dates) s += d <= 60 ? 4 : d <= 120 ? 2 : 0;
  }
  if (it.type === 'club') { s += Math.min(5, Math.log2((it.members || 0) + 1)); if (meets(it)) s += 2; }
  if (it.type === 'event') { if (it.career) s += 5; if (it.perks) s += 3; if (it.res) s -= 5; if (/study table|tabling|office hours|promotional/i.test(it.title)) s -= 6; }
  if (it.sub === 'posting') { if (!it.yrs && state.year <= 2) s -= 8; if (state.year === 3) s += 10; if (it.posted && (now - P(it.posted)) / 864e5 <= 14) s += 2; if (it.wa) s += 1; }
  memoScore.set(it.id, s);
  return s;
}
const farDate = (it) => { const o = it.dates && it.dates.length ? occs(it)[0] : null; return !!o && daysTo(o.s) > 14; };
const ranked = (list) => list.map((it) => [score(it), it]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
const sameAs = (it) => it.title.toLowerCase().replace(/[^a-z]+/g, ' ').trim().slice(0, 28);
function picks(n) {
  const out = [], cnt = {}, seen = new Set(), now = Date.now();
  if (n <= 0) return out;
  const pool = ranked(ITEMS.filter((x) => forYou(x) && !state.list[x.id] && !state.swapped[x.id] && !farDate(x)));
  // An action has to be something this student can do this week.
  const doable = (it) => {
    if (it.type === 'event') {
      const o = occs(it)[0];
      if (!o || o.s - now > 14 * 864e5) return false;
      if (it.res || it.greek || INTERNAL.test(it.title)) return false; // for one hall's residents or one group's members
      if (seen.has(sameAs(it))) return false; // a second session of the same event
    }
    if (it.sub === 'posting' && state.year === 1) return false; // summer internships rarely take first-years. The hand-checked early programs cover them
    if (it.sub === 'posting' && state.year === 4 && !NEW_GRAD.test(it.title)) return false; // a senior graduates before a summer internship starts
    if (it.src === 'curated' && it.ask) return false; // no meeting time and no page of its own to act on
    if (state.away && it.scope === 'wsu' && (it.type === 'event' || it.type === 'club')) return false;
    return true;
  };
  const take = (list, cap) => {
    for (const it of list) {
      if (out.length >= n) return;
      if (out.includes(it) || !doable(it)) continue;
      const k = it.sub === 'posting' ? 'posting' : it.type;
      if ((cnt[k] || 0) >= cap) continue;
      cnt[k] = (cnt[k] || 0) + 1; seen.add(sameAs(it)); out.push(it);
    }
  };
  // Things that fit the major come first, then what is open to everyone, a few of each kind at a time. The order never depends
  // on n, so asking for one more action keeps the ones already shown and adds one.
  const strong = pool.filter((it) => fit(it) >= 2);
  take(strong, 1); take(strong, 2); take(pool, 1); take(strong, 3); take(pool, 2); take(strong, 6); take(pool, 6);
  return out;
}
function reasons(it) {
  const r = [], f = fit(it), o = occs(it)[0];
  if (f === 3) r.push('Fits ' + state.major);
  else if (f === 2) r.push(isCarson() ? 'For Carson College students' : 'Related to ' + state.major);
  if (it.yrs && it.yrs.includes(state.year)) r.push('Built for ' + YEARS[state.year].toLowerCase() + 's');
  if (o && it.type === 'event' && daysTo(o.s) < 7) r.push((daysTo(o.s) < 0 ? 'Started ' : 'Happening ') + rel(o.s));
  if (o && it.dates) r.push(o.label + ' ' + rel(o.s));
  if (it.members > 20) r.push(it.members + ' members');
  if (r.length < 2 && state.interests.includes(it.type)) r.push('You asked for ' + TYPES[it.type][0].toLowerCase());
  return r.slice(0, 3);
}
// A club's meeting text is whatever the club typed on WSU Involve, and a few still name one date from an earlier term
// ("Thursday March 12th, 5:00 PM"). meetOver() returns the last date the text names when that date is over, so the app
// can stop sending people to it. A year in the text settles which year. Otherwise the weekday does: March 12 is a
// Thursday in 2026, not in 2025 or 2027. With neither, or when the text describes a schedule ("Every other Tuesday
// starting September 1st", "Thursdays at 5"), nothing is assumed and the text is shown as it is.
const MEET_MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MEET_DOW = ['sun(day)?', 'mon(day)?', 'tue(s|sday)?', 'wed(nesday)?', 'thu(r|rs|rsday)?', 'fri(day)?', 'sat(urday)?'].map((d) => new RegExp('\\b' + d + '\\b'));
const MEET_DATE = /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\.?\s*(\d{1,2})(?:st|nd|rd|th)?\b(?!\s*(?::|am\b|pm\b|a\.m|p\.m))/g;
const MEET_SCHEDULE = /\b(every|each|weekly|bi-?weekly|monthly|starting|starts|begins?|beginning|until|through|thru)\b|\b(sun|mon|tues|wednes|thurs|fri|satur)days\b/;
const memoMeet = new Map();
function meetOver(it) {
  const txt = it && it.meet;
  if (!txt) return null;
  const now = new Date(), key = txt + '|' + now.toDateString();
  if (memoMeet.has(key)) return memoMeet.get(key);
  const low = txt.toLowerCase();
  let over = null;
  if (!MEET_SCHEDULE.test(low)) {
    const yr = (low.match(/\b(20\d{2})\b/) || [])[1];
    const dows = MEET_DOW.map((rx, i) => (rx.test(low) ? i : -1)).filter((i) => i >= 0);
    const dates = [...low.matchAll(MEET_DATE)].map((m) => {
      const mo = MEET_MON.indexOf(m[1].slice(0, 3)), dd = Number(m[2]);
      const mk = (y) => { const d = new Date(y, mo, dd); return d.getMonth() === mo ? d : null; }; // February 30 is not a date
      if (yr) return mk(Number(yr));
      if (!dows.length) return null;
      const y0 = now.getFullYear();
      return [y0 - 1, y0, y0 + 1].map(mk).filter((d) => d && dows.includes(d.getDay())).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0] || null;
    });
    if (dates.length && dates.every(Boolean)) { const last = new Date(Math.max(...dates)); if (last < dayStart(now)) over = last; }
  }
  memoMeet.set(key, over);
  return over;
}
// Some clubs fill the meeting box on WSU Involve with a placeholder ("TBD", "Varies", "Coming soon"). Others give a
// time or a note with no day ("5:30 PM", "Monthly", "Please see the Discord"). Neither is a meeting someone can go
// to, so the app treats the first as not posted and says what the second is missing.
const MEET_BLANK = /^(tbd|tba|t\.b\.d\.?|n\/?a|none|varies|vary|coming soon|rolling times)[\s.!]*$/;
const MEET_DAY = /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)s?\b|\b(sun|mon|tues?|weds?|thu|thur|thurs|fri|sat)\b|\bm\s*[-–]\s*f\b|\bmwf\b|\bt\s*\/\s*th\b|\b(m|tu|w|th|f|sa|su)\s*,\s*(m|tu|w|th|f|sa|su)\b|\bweekends?\b|\bweekdays?\b|\bdaily\b|\bevery ?day\b/;
const blank = (s) => MEET_BLANK.test(String(s || '').trim().toLowerCase());
const meetBlank = (it) => !!it.meet && blank(it.meet);
function meetNoDay(it) {
  if (!it.meet || blank(it.meet)) return false;
  const low = it.meet.toLowerCase();
  return !MEET_DAY.test(low) && low.search(MEET_DATE) < 0 && !/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(low);
}
// The meeting text when it is something to go to: not a placeholder, not missing its day, not a date that is over.
function meets(it) { return it.meet && !meetBlank(it) && !meetNoDay(it) && !meetOver(it) ? it.meet : ''; }
// The meeting place, unless the club typed a placeholder there or repeated its meeting text. tools/make_ics.py does the same.
function place(it) { const w = String(it.where || '').trim(); return w && !blank(w) && w.toLowerCase() !== String(it.meet || '').trim().toLowerCase() ? w : ''; }
function step(it) {
  if (it.step) return it.step;
  if (it.type === 'event') return `Put it on your calendar and go${it.loc ? ': ' + it.loc : ''}.`;
  if (it.sub === 'posting') return 'Open the posting, check who it is open to, and note when it closes.';
  if (it.meet && meetOver(it)) return `WSU Involve still shows a meeting date that has passed: ${it.meet}. Open this card and copy the question for the organizer.`;
  if (it.meet && meetNoDay(it)) return `WSU Involve lists "${it.meet}" for this club's meetings, with no day. Open this card and copy the question for the organizer.`;
  if (meets(it)) return `Go to a meeting: ${it.meet}${place(it) ? ', ' + place(it) : ''}. Check the club page first in case it moved.`;
  if (it.type === 'club' || it.ask) return 'The meeting time is not posted. Open this card and copy the question for the organizer.';
  return 'Open the page and take the first step.';
}
function mins(it) {
  if (it.min) return it.min;
  if (it.type === 'event' && it.start && it.end) return Math.max(30, Math.min(120, Math.round((P(it.end) - P(it.start)) / 6e4)));
  if (it.type === 'club' || it.type === 'service') return meets(it) ? 60 : 10;
  return 30;
}
// The small line under "Next step". An event already shows its date and time, so a guessed length is left out there.
const nextNote = (it) => [it.type === 'event' ? '' : `About ${mins(it)} min`].concat(reasons(it)).filter(Boolean).join(' · ');
const askText = (it) => it.type === 'club' || it.type === 'service'
  ? `Hi, I'm a ${YEARS[state.year].toLowerCase()} ${state.major} student interested in ${it.title}. When and where is your next meeting, and are first-time visitors welcome? Thanks!`
  : `Hi, I'm a ${YEARS[state.year].toLowerCase()} ${state.major} student interested in ${it.title}. When does the next application or tryout open, and what should I prepare? Thanks!`;

// ---------- calendar export ----------
const cDate = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const cTime = (d) => `${cDate(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
function reminderOcc(it) { // undated things get a reminder at the weekly planning time
  const now = new Date(), [h, mi] = state.sumTime.split(':').map(Number);
  for (let i = 0; i < 8; i++) {
    const c = addDays(dayStart(now), i), s = new Date(c.getFullYear(), c.getMonth(), c.getDate(), h, mi);
    if (c.getDay() === Number(state.sumDay) && s > now) return { s, e: new Date(+s + mins(it) * 6e4), label: it.title, reminder: true };
  }
  return null;
}
const calOcc = (it, i) => (i === 'r' || i == null ? occs(it)[0] || reminderOcc(it) : occs(it)[Number(i)]);
const calTitle = (it, o) => (o.reminder ? 'Sundae: ' + it.title : o.label && o.label !== it.title && !o.label.includes(it.title) ? `${o.label}: ${it.title}` : o.label || it.title);
const calDetails = (it) => `${step(it)}\n\n${it.url || ''}\n\nFrom Sundae. Confirm details with the organizer before you go.`;
function gcal(it, o) {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: calTitle(it, o), details: calDetails(it), location: o.loc || '',
    dates: o.allDay ? `${cDate(o.s)}/${cDate(addDays(o.s, 1))}` : `${cTime(o.s)}/${cTime(o.e || new Date(+o.s + 36e5))}` });
  if (!o.allDay) p.set('ctz', 'America/Los_Angeles');
  if (o.weekly) p.set('recur', 'RRULE:FREQ=WEEKLY;BYDAY=' + o.weekly.map((d) => BYDAY[d]).join(','));
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}
// The Pacific time zone rules, so a calendar app does not have to guess what "America/Los_Angeles" means.
const ICS_TZ = ['BEGIN:VTIMEZONE', 'TZID:America/Los_Angeles', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0800', 'TZOFFSETTO:-0700', 'TZNAME:PDT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:-0700', 'TZOFFSETTO:-0800', 'TZNAME:PST', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD', 'END:VTIMEZONE'];
// The calendar format wants lines of at most 75 bytes. A longer line continues on the next one after a space.
const icsFold = (l) => { const enc = new TextEncoder(), out = []; let cur = '', n = 0; for (const ch of l) { const b = enc.encode(ch).length; if (n + b > 74) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); };
const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function ics(entries) {
  const u = new Date(), stamp = `${u.getUTCFullYear()}${pad(u.getUTCMonth() + 1)}${pad(u.getUTCDate())}T${pad(u.getUTCHours())}${pad(u.getUTCMinutes())}00Z`;
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sundae//EN', 'CALSCALE:GREGORIAN', ...ICS_TZ];
  for (const [it, o, rule] of entries) {
    L.push('BEGIN:VEVENT', `UID:${it.id}-${cDate(o.s)}@sundayplan`, 'DTSTAMP:' + stamp);
    if (o.allDay) L.push('DTSTART;VALUE=DATE:' + cDate(o.s), 'DTEND;VALUE=DATE:' + cDate(addDays(o.s, 1)));
    else L.push('DTSTART;TZID=America/Los_Angeles:' + cTime(o.s), 'DTEND;TZID=America/Los_Angeles:' + cTime(o.e || new Date(+o.s + 36e5)));
    if (rule) L.push('RRULE:' + rule);
    else if (o.weekly) L.push('RRULE:FREQ=WEEKLY;BYDAY=' + o.weekly.map((d) => BYDAY[d]).join(','));
    L.push('SUMMARY:' + icsEsc(calTitle(it, o)));
    if (o.loc) L.push('LOCATION:' + icsEsc(o.loc));
    L.push('DESCRIPTION:' + icsEsc(calDetails(it)));
    if (it.url) L.push('URL:' + it.url);
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}
async function saveIcs(name, data) {
  await CAP.ready;
  if (CAP.dl) {
    try { await CAP.dl.save({ filename: name, data }); toast('Calendar file saved. Open it to add it to Apple Calendar.'); }
    catch (e) { if (!e || e.code !== 'declined') toast(e && e.code === 'rate_limited' ? 'One moment, then try again.' : 'Could not save the file in this view. Use Google instead.'); }
    return;
  }
  if (window.claude) { toast('Calendar files cannot be saved in this view. Use Google instead.'); return; }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar' })); a.download = name;
    document.body.append(a); a.click(); a.remove();
    toast('Calendar file downloaded. Open it to add it to Apple Calendar.');
  } catch (e) { toast('Calendar files cannot be saved in this view.'); }
}
const fileName = (s) => 'Sundae ' + String(s).replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) + '.ics';

// ---------- the week's plan ----------
function persistLocal() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep going in memory */ } }
function rollover() { // a new week clears finished moves and last week's swaps
  const ws = +weekStart(new Date());
  let changed = false;
  for (const id of Object.keys(state.list)) { const e = state.list[id]; if (e.done && (e.doneAt || 0) < ws) { delete state.list[id]; changed = true; } }
  for (const id of Object.keys(state.swapped)) if (state.swapped[id] < ws) { delete state.swapped[id]; changed = true; }
  if (changed) persistLocal();
}
function addToList(id, later) { // later: true = My List, false = this week, undefined = decide by its date
  const it = BYID[id];
  if (!it || state.list[id]) return null;
  if (state.picks) state.picks = state.picks.filter((x) => x !== id); // a pick that is saved, done or moved leaves the picks. Nothing replaces it
  const o = occs(it)[0], far = later == null ? farDate(it) : later;
  state.list[id] = { at: Date.now(), done: false, later: !!far, when: o && !o.weekly ? +(o.allDay ? addDays(o.s, 1) : o.e || o.s) : null, snap: { title: it.title, type: it.type, sub: it.sub, org: it.org, url: it.url, cats: it.cats, kind: it.kind } };
  return far ? 'later' : 'week';
}
function toggleDone(id) {
  const e = state.list[id];
  if (!e) return;
  e.done = !e.done;
  if (e.done) { e.doneAt = Date.now(); state.doneLog.push({ id, t: e.doneAt, type: (getItem(id) || {}).type }); }
  else state.doneLog = state.doneLog.filter((x) => x.id !== id);
}
function streak() {
  const weeks = new Set(state.doneLog.map((x) => +weekStart(new Date(x.t))));
  let n = 0, w = weekStart(new Date());
  if (!weeks.has(+w)) w = addDays(w, -7);
  while (weeks.has(+w)) { n++; w = addDays(w, -7); }
  return n;
}
// This week's picked actions are chosen once, three of them, when the week starts (or when the student changes their major, year
// or what they want). After that the list only changes when the student removes one or asks for another.
function weekPicks() {
  const ws = +weekStart(new Date());
  if (loaded && (state.weekOf !== ws || !state.picks)) { state.weekOf = ws; state.picks = picks(START_PICKS).map((it) => it.id); persistLocal(); }
  return (state.picks || []).map((id) => BYID[id]).filter((it) => it && !state.list[it.id] && !state.dismissed[it.id] && (it.type !== 'event' || occs(it).length));
}
const REPLAN = ['year', 'major', 'scope', 'paid', 'interests', 'away']; // settings that change what fits, so the week's picks are chosen again
function moves() {
  const L = state.list;
  const ids = Object.keys(L).sort((a, b) => (L[a].done - L[b].done) || ((L[a].when || 9e15) - (L[b].when || 9e15)) || (L[a].at - L[b].at));
  const mine = ids.map((id) => ({ id, it: getItem(id), e: L[id] })).filter((x) => x.it && !x.e.later);
  const open = mine.filter((x) => !x.e.done), done = mine.filter((x) => x.e.done);
  const sugg = weekPicks().map((it) => ({ id: it.id, it, e: null }));
  return { all: [...open, ...sugg, ...done], open, done, sugg, total: mine.length + sugg.length };
}
function ongoing(max = 3, always = false) { // My List: bigger things with later dates, plus a few worth adding
  const L = state.list;
  const mine = Object.keys(L).filter((id) => L[id].later).map((id) => ({ id, it: getItem(id), e: L[id] })).filter((x) => x.it)
    .sort((a, b) => (a.e.done - b.e.done) || ((a.e.when || 9e15) - (b.e.when || 9e15)) || (a.e.at - b.e.at));
  const want = always ? max : Math.max(0, max - mine.filter((x) => !x.e.done).length);
  const sugg = want ? ranked(ITEMS.filter((it) => eligible(it) && fit(it) > 0 && !L[it.id] && !state.swapped[it.id] && farDate(it))).slice(0, want).map((it) => ({ id: it.id, it, e: null })) : [];
  return { mine, sugg };
}
const weekComplete = () => { const M = moves(); return M.done.length > 0 && !M.open.length && !M.sugg.length; };

// ---------- looks: tone, icons, small pieces ----------
Object.assign(ICONS, {
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4', bookmark: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z',
  down: 'M6 9l6 6 6-6',
  food: 'M4 6c5-2.5 11-2.5 16 0L12 21 4 6zM9 9.5h.01M13.5 11h.01M11.5 14.5h.01', film: 'M4 8h16v11H4zM4 8l2.5-4M9 8l2.5-4M14 8l2.5-4',
  class: 'M3 12h18M6 8v8M18 8v8', crafts: 'M6 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 7.5L20 18M8 16.5L20 6',
  games: 'M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01', show: 'M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
});
const BIG = {
  career: 'M8 18h32a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V20a2 2 0 0 1 2-2zM18 18v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M6 27h36',
  scholarship: 'M4 19l20-9 20 9-20 9-20-9zM12 23v9c3 3.5 7.5 5 12 5s9-1.5 12-5v-9M44 19v11',
  service: 'M24 40S7 30 7 18.5A8.5 8.5 0 0 1 24 15a8.5 8.5 0 0 1 17 3.5C41 30 24 40 24 40z',
  competition: 'M16 8h16v10a8 8 0 0 1-16 0V8zM16 12H8v3a6 6 0 0 0 8 5.6M32 12h8v3a6 6 0 0 1-8 5.6M24 26v8M17 40h14',
  leadership: 'M12 42V8M12 10h22l-5 8 5 8H12',
  program: 'M24 42a18 18 0 1 0 0-36 18 18 0 0 0 0 36zM6 24h36M24 6c6 5 6 31 0 36M24 6c-6 5-6 31 0 36',
  event: 'M6 16a2 2 0 0 1 2-2h32a2 2 0 0 1 2 2v5a4 4 0 0 0 0 8v5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-5a4 4 0 0 0 0-8v-5zM30 15v4M30 23v4M30 31v3',
  music: 'M18 34V12l20-4v22M18 34a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM38 30a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
  sport: 'M24 42a18 18 0 1 0 0-36 18 18 0 0 0 0 36zM8 16c8 4 24 4 32 0M8 32c8-4 24-4 32 0M24 6v36',
  greek: 'M6 16L24 6l18 10H6zM10 20v16M19 20v16M29 20v16M38 20v16M6 40h36',
  star: 'M24 6l5.5 11.5L42 19l-9 8.8L35 40l-11-6-11 6 2-12.2-9-8.8 12.5-1.5L24 6z',
  book: 'M6 10h13a5 5 0 0 1 5 5v25a4 4 0 0 0-4-4H6V10zM42 10H29a5 5 0 0 0-5 5v25a4 4 0 0 1 4-4h14V10z',
};
BIG.globe = BIG.program;
const big = (n) => `<svg class="big" viewBox="0 0 48 48" aria-hidden="true"><path d="${BIG[n] || BIG.star}"/></svg>`;
const LOGO = '<svg class="logo" viewBox="0 0 48 48" aria-hidden="true"><defs><clipPath id="lg"><rect width="48" height="48" rx="13"/></clipPath><linearGradient id="lgsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2230"/><stop offset=".55" stop-color="#b5483a"/><stop offset="1" stop-color="#f0945c"/></linearGradient></defs><g clip-path="url(#lg)"><rect width="48" height="48" fill="url(#lgsky)"/><circle cx="31" cy="23" r="9" fill="#ffe3a3"/><path d="M0 31c8-6 17-6 25-2s16 4 23-2v21H0z" fill="#b9485a"/><path d="M0 37c9-6 19-5 27-2s15 2 21-2v15H0z" fill="#981e32"/></g></svg>';
function look(it) { // [tone, icon] for a listing
  if (it.type === 'club') {
    const c = it.cats || [];
    if (it.kind === 'greek') return ['plum', 'greek'];
    if (it.kind === 'sport' || c.includes('Recreation')) return ['herb', 'sport'];
    if (c.includes('Performing Arts')) return ['honey', 'music'];
    if (c.includes('Cultural') || c.includes('International')) return ['plum', 'globe'];
    if (c.includes('Service/Civic Engagement')) return ['teal', 'service'];
    if (c.includes('Academic') || c.includes('Honor Society') || !c.length) return ['indigo', 'book'];
    return ['tomato', 'star'];
  }
  return { career: ['sky', 'career'], scholarship: ['honey', 'scholarship'], service: ['teal', 'service'], competition: ['tomato', 'competition'],
    leadership: ['indigo', 'leadership'], program: ['plum', 'program'], event: ['gold', 'event'] }[it.type] || ['sky', 'star'];
}
const kindLabel = (it) => (it.sub === 'posting' ? 'Internship' : TYPES[it.type] ? TYPES[it.type][1] : 'Listing');
const PERK_ICON = { Food: 'food', Film: 'film', Class: 'class', Crafts: 'crafts', Games: 'games', 'Live show': 'show' };
function badges(it, max = 3) {
  const out = [], f = it.gone ? 0 : fit(it);
  if (f === 3) out.push(['major', 'Your major']);
  else if (f === 2) out.push(['major', isCarson() ? 'Carson College' : 'Related to your major']);
  if (it.yrs) out.push(['year', it.yrs.length > 1 ? 'First- and second-years' : YEARS[it.yrs[0]] + 's']);
  (it.perks || []).forEach((p) => out.push(['perk', p === 'Food' ? 'Food' : p, PERK_ICON[p]]));
  if (it.wa) out.push(['plain', 'Washington or remote']);
  if (it.scope === 'beyond' && it.sub !== 'posting') out.push(['plain', 'Beyond WSU']);
  if (it.cost === 'paid') out.push(['plain', 'Costs money']);
  if (it.confirm) out.push(['plain', 'Confirm details']);
  if (it.res) out.push(['plain', 'Hall event']);
  return out.slice(0, max).map(([c, t, i]) => `<span class="badge ${c}">${i ? ico(i) : ''}${esc(t)}</span>`).join('');
}
function whenLine(it) {
  if (it.gone) return 'No longer listed';
  const o = occs(it)[0];
  if (it.type === 'event' && o) return `${daysTo(o.s) === 0 ? 'Today' : fmtDay(o.s)}, ${fmtTime(o.s)}${it.loc ? ' · ' + it.loc : ''}`;
  if (it.dates && o) return `${o.label}: ${MON[o.s.getMonth()]} ${o.s.getDate()} (${rel(o.s)})`;
  if (it.meet && !meetBlank(it)) return meetOver(it) ? `Posted meeting has passed: ${it.meet}` : it.meet + (place(it) ? ' · ' + place(it) : '');
  return '';
}
// A link to the club's Instagram, shown only when the club's own WSU Involve page lists one.
const igLink = (it, cls) => (it.ig ? `<a class="${cls}" href="https://www.instagram.com/${esc(it.ig)}/" target="_blank" rel="noopener" aria-label="Instagram: @${esc(it.ig)}">${ico('ext')}Instagram</a>` : '');
const addBtn = (it) => { // Add, or once it is on the plan, a small menu with Mark done, Move and Remove
  const e = state.list[it.id], id = esc(it.id);
  if (!e) return `<button class="add" data-act="add" data-id="${id}" aria-label="Add to my plan: ${esc(it.title)}">${ico('plus')}<span>Add</span></button>`;
  const where = e.later ? 'My List' : 'this week';
  return `<details class="menu added"><summary class="add on" aria-label="On your plan, ${where}. Options for ${esc(it.title)}">${ico('check')}<span>${e.done ? 'Done' : e.later ? 'My List' : 'This week'}</span></summary><div class="menu-list">
    <button data-act="done" data-id="${id}">${e.done ? 'Not done yet' : 'Mark done'}</button>${e.done ? '' : `<button data-act="${e.later ? 'toweek' : 'tolater'}" data-id="${id}">${e.later ? 'Move to this week' : 'Move to My List'}</button>`}
    <button data-act="${e.later ? 'remove' : 'drop'}" data-id="${id}">Remove from ${where}</button></div></details>`;
};
// The Apple Calendar control. Where a ready-made file exists it is a plain link, which iPhone Safari opens straight
// into Add to Calendar. Otherwise it is a button that makes the file in the page. A ready-made file holds one entry:
// an event's own time, or a club's weekly meeting. A dated deadline or a reminder is still made in the page.
const hasIcs = (it, i) => { if (!ICS_FILES.has(it.id)) return false; if (it.type === 'event') return true; const o = calOcc(it, i); return !!(o && o.weekly); };
const appleCtl = (it, i, label, cls) => (hasIcs(it, i)
  ? `<a${cls ? ` class="${cls}"` : ''} href="ics/${esc(it.id)}.ics">${label}</a>`
  : `<button${cls ? ` class="${cls}"` : ''} data-act="apple" data-id="${esc(it.id)}" data-o="${i}">${label}</button>`);
function calMenu(it, i = 'r') {
  const o = it.gone ? null : calOcc(it, i);
  return o ? `<details class="menu"><summary aria-label="Add to calendar: ${esc(it.title)}">${ico('cal')}</summary><div class="menu-list"><a href="${esc(gcal(it, o))}" target="_blank" rel="noopener">Google Calendar</a>${appleCtl(it, i, 'Apple Calendar')}</div></details>` : '';
}
const pills = (key, opts) => `<div class="pills" role="group">${opts.map(([v, l]) => `<button class="pill" data-act="set" data-k="${key}" data-v="${esc(v)}" aria-pressed="${String(ui[key] == null ? '' : ui[key]) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
const moreBtn = (k, shown, total) => (shown < total ? `<div class="more"><button class="btn" data-act="more" data-k="${k}">Show more (${total - shown} left)</button></div>` : '');
// The listing's description, unless it only repeats the title (17 WSU Involve events did on December 8, 2026).
const blurbOf = (it) => { const n = (s) => String(s || '').trim().toLowerCase().replace(/[.!]+$/, ''); return it.sum && n(it.sum) !== n(it.title) ? it.sum : ''; };
const matches = (it, q) => !q || (it.title + ' ' + (it.org || '') + ' ' + (it.sum || '') + ' ' + (it.loc || '') + ' ' + (it.field || '')).toLowerCase().includes(q);
const gradYear = (y) => { const n = new Date(); return (n.getMonth() >= 7 ? n.getFullYear() + 1 : n.getFullYear()) + (4 - y); };
const builtLabel = (s) => { if (!s) return ''; const d = P(s), n = daysTo(d); return (n === 0 ? 'today' : n === -1 ? 'yesterday' : `${MON[d.getMonth()]} ${d.getDate()}`) + (s.includes('T') && n >= -1 ? ' at ' + fmtTime(d) : ''); };
const majorOptions = () => COLLEGES.map(([c, list]) => `<optgroup label="${esc(c)}">${list.map(([, n]) => `<option${state.major === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('');
const yearOptions = () => [1, 2, 3, 4].map((y) => `<option value="${y}"${state.year === y ? ' selected' : ''}>${YEARS[y]}</option>`).join('');
function dd(k, cur, groups, cls, label) { // a themed dropdown; groups: [[heading or null, [[value, text], ...]], ...]
  const flat = groups.flatMap((g) => g[1]), now = flat.find((o) => String(o[0]) === String(cur));
  return `<details class="dd ${cls || ''}"><summary aria-label="${esc(label)}: ${esc(now ? now[1] : '')}"><span>${esc(now ? now[1] : 'Choose')}</span>${ico('down')}</summary><div class="dd-list">${flat.length > 12 ? '<input class="dd-find" type="search" placeholder="Type to find" aria-label="Find in list">' : ''}${groups.map(([head, opts]) => `<div class="dd-group">${head ? `<p>${esc(head)}</p>` : ''}${opts.map(([v, t]) => `<button type="button" data-act="pick" data-k="${k}" data-v="${esc(v)}" aria-selected="${String(v) === String(cur)}">${esc(t)}${String(v) === String(cur) ? ico('check') : ''}</button>`).join('')}</div>`).join('')}</div></details>`;
}
const MAJOR_GROUPS = COLLEGES.map(([c, list]) => [c, list.map(([, n]) => [n, n])]);
const madlib = (lead) => `<div class="madlib">${lead} ${dd('year', state.year, [[null, [1, 2, 3, 4].map((y) => [y, YEARS[y]])]], '', 'Your year')} in ${dd('major', state.major, MAJOR_GROUPS, '', 'Your major')}</div>`;

function oc(it) { // an opportunity card
  const [tone, icon] = look(it), w = whenLine(it);
  return `<article class="oc t-${tone}" data-open="${esc(it.id)}"><button class="oc-top" data-act="open" data-id="${esc(it.id)}"><span class="oc-kind">${kindLabel(it)}</span><strong>${esc(it.title)}</strong>${big(icon)}</button>
    <div class="oc-body"><p class="oc-blurb">${esc(blurbOf(it) || it.org || '')}</p>${w ? `<p class="oc-meta">${ico(it.type === 'event' || it.dates ? 'cal' : 'clock')}<span>${esc(w)}</span></p>` : ''}
    <div class="badges">${badges(it)}</div><div class="oc-foot">${addBtn(it)}${calMenu(it)}${igLink(it, 'oc-ig')}${it.members ? `<span class="oc-n">${it.members} members</span>` : ''}</div></div></article>`;
}
function tile(it) { // an event row
  const t = fmtTime(P(it.start)).split(' ');
  return `<article class="ev" data-open="${esc(it.id)}"><div class="ev-time"><b>${t[0]}</b><span>${t[1]}</span></div><div class="ev-main"><button class="ev-title" data-act="open" data-id="${esc(it.id)}">${esc(it.title)}</button><p>${esc([it.loc, it.org].filter(Boolean).join(' · '))}</p><div class="badges">${badges(it)}</div></div><div class="ev-side">${addBtn(it)}${calMenu(it, 0)}</div></article>`;
}
const MONO = ['sky', 'teal', 'tomato', 'indigo', 'plum', 'herb', 'honey', 'gold'];
const postRow = (it) => `<article class="post" data-open="${esc(it.id)}"><span class="mono t-${MONO[[...it.org].reduce((a, c) => a + c.charCodeAt(0), 0) % MONO.length]}">${esc(it.org[0])}</span><div class="post-main"><button class="ev-title" data-act="open" data-id="${esc(it.id)}">${esc(it.title)}</button><p>${esc(it.org)} · ${esc(it.loc)}</p><div class="badges"><span class="badge plain">${esc(it.field)}</span>${badges(it, 2)}</div></div><div class="ev-side">${addBtn(it)}<a class="iconlink" href="${esc(it.url)}" target="_blank" rel="noopener" aria-label="Open posting: ${esc(it.title)}">${ico('ext')}</a></div></article>`;
function keyDates() {
  const K = [];
  ITEMS.forEach((it) => { if (it.dates && eligible(it) && fit(it) > 0) occs(it).forEach((o, i) => { if (o.key) K.push([it, o, i]); }); });
  return K.sort((a, b) => a[1].s - b[1].s);
}
const dl = ([it, o, i]) => `<article class="dl t-${look(it)[0]}" data-open="${esc(it.id)}"><button class="dl-main" data-act="open" data-id="${esc(it.id)}"><span class="dl-n"><b>${daysTo(o.s)}</b>days</span><span class="dl-txt"><strong>${esc(it.title)}</strong><em>${esc(o.label)} · ${MON[o.s.getMonth()]} ${o.s.getDate()}</em></span></button>${calMenu(it, i)}</article>`;

function ogRow(x, week) { // week: one of this week's actions, shown on My List with the same done and remove buttons
  const { it, e } = x, id = esc(x.id), o = it.gone ? null : occs(it)[0], dated = o && !o.weekly;
  const past = e && !e.done && e.when && e.when < Date.now(), n = dated ? daysTo(o.s) : null;
  const count = e && e.done ? '<b>✓</b>done' : n != null ? `<b>${n}</b>${n === 1 ? 'day' : 'days'}` : week ? '<b class="sm">This</b>week' : '<b class="sm">Any</b>time';
  const sub = it.gone ? 'No longer listed' : past ? 'The date has passed. Did you finish it?' : dated ? `${o.label} · ${MON[o.s.getMonth()]} ${o.s.getDate()}` : it.org || kindLabel(it);
  const side = week ? (e && e.done ? checkBtn(id, 'Done', true, 'Done. Undo: ' + esc(it.title)) : `${checkBtn(id, 'Done', false, 'Mark done: ' + esc(it.title))}<button class="btn" data-act="drop" data-id="${id}" aria-label="Remove from this week: ${esc(it.title)}">Remove</button>`)
    : !e ? `<button class="btn dark" data-act="track" data-id="${id}">${ico('plus')}Add</button>`
    : e.done ? checkBtn(id, 'Done', true, 'Done. Undo: ' + esc(it.title))
    : `<button class="btn" data-act="toweek" data-id="${id}">Do this week</button>${checkBtn(id, 'Done', false, 'Mark done: ' + esc(it.title))}${calMenu(it)}`;
  return `<article class="dl og t-${look(it)[0]}${e || week ? '' : ' suggested'}${e && e.done ? ' done' : ''}" data-open="${id}"><button class="dl-main" data-act="open" data-id="${id}"><span class="dl-n">${count}</span><span class="dl-txt"><strong>${esc(it.title)}</strong><em>${esc(sub)}</em>${it.gone || (e && e.done) ? '' : `<em class="og-next">Next: ${esc(step(it))}</em>`}</span></button><div class="og-side">${side}</div></article>`;
}

// ---------- campus feed ----------
const HTABS = [['you', 'For you'], ['food', 'Free food'], ['fun', 'Fun stuff'], ['all', 'Everything']];
const forYouDate = (it) => eligible(it) && fit(it) > 0 && !it.greek;
const byStart = (a, b) => (a.start < b.start ? -1 : 1);
function eventsFor(day, tab) {
  return ITEMS.filter((it) => it.type === 'event' && occs(it).length && (day === 'all' || it.start.slice(0, 10) === day) && !it.support && (
    tab === 'you' ? forYouDate(it) : tab === 'food' ? (it.perks || []).includes('Food') && !it.greek : tab === 'fun' ? (it.perks || []).some((p) => p !== 'Food') && !it.greek : true)).sort(byStart);
}
function dayPills(n) {
  const t0 = dayStart(new Date()), days = [...Array(n)].map((_, i) => addDays(t0, i));
  if (ui.hDay && !days.some((d) => ymd(d) === ui.hDay)) days.push(P(ui.hDay));
  return `<div class="days" role="group" aria-label="Pick a day">${days.map((d, i) => {
    const k = ymd(d), c = eventsFor(k, ui.hTab).length;
    return `<button class="daypill" data-act="set" data-k="hDay" data-v="${k}" aria-pressed="${ui.hDay === k}" aria-label="${DOWL[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}, ${c} listed"><span>${i === 0 ? 'Today' : i >= n ? MON[d.getMonth()] : DOW[d.getDay()]}</span><b>${d.getDate()}</b><i>${c ? c + (c === 1 ? ' event' : ' events') : 'none'}</i></button>`;
  }).join('')}</div>`;
}
const dayName = (k) => (daysTo(P(k)) === 0 ? 'today' : daysTo(P(k)) < 7 ? 'on ' + DOWL[P(k).getDay()] : `on ${MON[P(k).getMonth()]} ${P(k).getDate()}`);
const emptyDay = () => `<p class="empty">Nothing ${{ you: 'for you', food: 'with food', fun: 'in fun stuff', all: 'listed' }[ui.hTab]} ${dayName(ui.hDay)}. Try another day or switch to Everything.</p>`;
function campus() { // the whole campus feed lives on This week: two weeks of days, filters, and the day's events
  const L = eventsFor(ui.hDay, ui.hTab), short = ui.hTab === 'you' ? ranked(L).slice(0, 6).sort(byStart) : L.slice(0, 6), show = ui.hMore ? L : short;
  return `<section class="block" id="campus"><div class="block-head"><h2>On campus</h2>${pills('hTab', HTABS)}</div>${dayPills(14)}
    ${show.length ? `<div class="evgrid">${show.map(tile).join('')}</div>` : emptyDay()}
    ${L.length > short.length ? `<button class="textlink" data-act="toggle" data-k="hMore">${ui.hMore ? 'Show fewer' : `Show all ${L.length} ${dayName(ui.hDay)}`}</button>` : ''}</section>`;
}

// ---------- This week ----------
function moveCard(m, i) {
  const { it, e } = m, [tone, icon] = look(it), w = whenLine(it), id = esc(m.id);
  const overdue = e && !e.done && e.when && e.when < Date.now() - 36e5;
  const mode = !e ? 'suggested' : e.done ? 'done' : overdue ? 'ask' : 'pinned';
  const actions = {
    // A pick is already one of this week's actions, so it gets the same two buttons as one you added: done, or remove.
    suggested: `${checkBtn(id, 'Mark done')}<button class="btn" data-act="drop" data-id="${id}">${ico('x')}Remove</button>${calMenu(it)}`,
    pinned: `${checkBtn(id, 'Mark done')}<button class="btn" data-act="drop" data-id="${id}">${ico('x')}Remove</button>${calMenu(it)}`,
    ask: `${checkBtn(id, 'I went')}<button class="btn" data-act="remove" data-id="${id}">Missed it</button>`,
    done: checkBtn(id, 'Done', true),
  }[mode];
  return `<article class="move t-${tone} ${mode}" data-open="${id}" style="--i:${i}"><div class="move-band"><span class="move-n">${mode === 'done' ? '✓' : i + 1}</span><span class="eyebrow">${kindLabel(it)}<br>${{ suggested: 'Picked for you', done: 'Done', ask: 'Did you go?', pinned: 'Added by you' }[mode]}</span>${big(icon)}</div>
    <div class="move-body"><h3><button data-act="open" data-id="${id}">${esc(it.title)}</button></h3>
    ${it.gone || mode === 'done' ? '' : `<p class="move-why">${esc(reasons(it).slice(0, 2).join(' · '))}</p><p class="move-next">${esc(step(it))}</p>`}
    <p class="move-meta">${it.type === 'event' ? '' : `<span>${ico('clock')}${mins(it)} min</span>`}${w ? `<span>${ico('cal')}${esc(w)}</span>` : ''}</p>
    <div class="btnrow">${actions}</div></div></article>`;
}
const HILLS = '<svg class="hills" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--hill3)" d="M0 80C150 20 300 30 450 70S750 110 900 60s200-30 300 0v100H0z"/><path fill="var(--hill2)" d="M0 110C200 60 350 110 550 100S850 50 1000 90s150 20 200 5v65H0z"/><path fill="var(--ground)" d="M0 138C180 104 380 142 600 128s350-20 600 4v28H0z"/></svg>';
function cover(o) { // the sunset header on every page; the sun's height is this week's progress
  const M = moves(), p = M.total ? Math.min(1, M.done.length / M.total) : 0, full = M.done.length > 0 && !M.open.length && !M.sugg.length;
  return `<section class="cover${o.mini ? ' mini' : ''}"><div class="cover-in"><div class="cover-text">${o.eyebrow ? `<p class="eyebrow">${o.eyebrow}</p>` : ''}<h1>${o.h1}</h1>${o.lead || ''}${o.extra || ''}</div></div>
    <div class="sun${full ? ' full' : ''}" style="--p:${p.toFixed(3)}"></div>${HILLS}</section>`;
}
function vWeek() {
  const M = moves(), now = new Date(), complete = M.done.length > 0 && !M.open.length && !M.sugg.length;
  const O = ongoing(), og = [...O.mine, ...O.sugg], st = streak();
  return cover({
    eyebrow: `${DOWL[now.getDay()]}, ${MONL[now.getMonth()]} ${now.getDate()} · WSU Pullman`,
    h1: complete ? 'Week complete.' : state.name ? `Hi ${esc(state.name)}. <span class="nw">Here's your week.</span>` : "Here's your week.",
    lead: `<div class="cover-row">${madlib('Picked for a')}<div class="cover-stats"><span>${M.total ? `<b>${M.done.length} of ${M.total}</b> actions done` : 'No actions this week yet'}</span><span><b>${st}</b>-week streak</span></div></div>`,
    extra: `${state.welcome ? `<div class="hello"><input id="wname" placeholder="Your first name" value="${esc(state.name)}" aria-label="Your first name" maxlength="40"><button data-act="savename">That's me</button></div>` : ''}`,
  }) + `<div class="wrap">
    <section class="block"><div class="block-head"><h2>This week's actions</h2><small>${state.away ? 'You are away, so campus actions are paused' : 'Remove what you will not do, or add more'}</small></div>
      ${M.all.length ? `<div class="moves">${M.all.map(moveCard).join('')}</div>` : '<p class="empty">Nothing on this week. Add an action to start.</p>'}
      <div><button class="btn" data-act="another">${ico('plus')}Add another action</button></div></section>
    ${og.length ? `<section class="block"><div class="block-head"><h2>My List</h2><button class="textlink" data-act="go" data-v="list">Open my whole list</button></div>
      <p class="hint" style="margin-top:-6px">Bigger things with later dates. No rush this week.</p><div class="dls ogs">${og.map((x) => ogRow(x)).join('')}</div></section>` : ''}
    ${campus()}
  </div>`;
}

// ---------- My List ----------
function vList() {
  const O = ongoing(6, true), open = O.mine.filter((x) => !x.e.done), done = O.mine.filter((x) => x.e.done), M = moves();
  return `${cover({ mini: true, h1: 'My List', lead: '<div class="madlib">Everything on your plan: this week, then the bigger things.</div>' })}<div class="wrap">
    <section class="block"><div class="block-head"><h2>This week</h2><small>${M.done.length} of ${M.total} done</small></div>
      ${M.all.length ? `<div class="dls ogs">${M.all.map((x) => ogRow(x, true)).join('')}</div>` : '<p class="empty">Nothing on this week. Add an action on This week.</p>'}</section>
    <section class="block"><div class="block-head"><h2>Bigger things</h2><small>${open.length} ${open.length === 1 ? 'thing' : 'things'}, soonest first</small></div>
      ${open.length ? `<div class="dls ogs">${open.map((x) => ogRow(x)).join('')}</div>` : '<p class="empty">Nothing saved yet. Add one from below, or tap Add on any card with a later date.</p>'}</section>
    ${O.sugg.length ? `<section class="block"><div class="block-head"><h2>Worth adding</h2><small>Picked for a ${YEARS[state.year].toLowerCase()} in ${esc(state.major)}</small></div><div class="dls ogs">${O.sugg.map((x) => ogRow(x)).join('')}</div></section>` : ''}
    ${done.length ? `<section class="block"><div class="block-head"><h2>Done</h2><small>Clears at the start of next week</small></div><div class="dls ogs">${done.map((x) => ogRow(x)).join('')}</div></section>` : ''}
    <button class="textlink" data-act="go" data-v="week">Back to this week's ${M.total} actions</button></div>`;
}

// ---------- Calendar: a month view of your plan ----------
function monthData(mo) {
  const days = {}, put = (k) => (days[k] = days[k] || { mine: [], dates: [], n: 0 });
  const y = mo.getFullYear(), m = mo.getMonth(), last = new Date(y, m + 1, 0).getDate(), t0 = dayStart(new Date());
  const inMonth = (d) => d.getFullYear() === y && d.getMonth() === m;
  for (const id of [...Object.keys(state.list), ...moves().sugg.map((x) => x.id)]) { // this week's picks count as on your plan
    const it = BYID[id], e = state.list[id] || { done: false };
    if (!it) continue;
    if (it.type === 'event' && it.start) { const d = P(it.start); if (inMonth(d)) put(ymd(d)).mine.push({ it, t: fmtTime(d), done: e.done }); }
    else if (it.dates && it.dates.length) it.dates.forEach((x) => { if (inMonth(P(x.date))) put(x.date).mine.push({ it, t: x.start ? fmtTime(P(x.date + 'T' + x.start)) : '', label: x.label, done: e.done }); });
    else if (it.days && it.time && !e.done && !meetOver(it)) for (let dd = 1; dd <= last; dd++) { const d = new Date(y, m, dd); if (d >= t0 && it.days.includes(d.getDay())) put(ymd(d)).mine.push({ it, t: fmtTime(P(ymd(d) + 'T' + it.time)), label: 'Weekly meeting' }); }
  }
  for (const [it, o, i] of keyDates()) if (!state.list[it.id] && inMonth(o.s)) put(ymd(o.s)).dates.push({ it, o, i });
  for (const it of ITEMS) if (it.type === 'event' && occs(it).length && forYouDate(it) && !it.support) { const d = P(it.start); if (inMonth(d)) put(ymd(d)).n++; }
  return days;
}
function vCalendar() {
  const now = new Date(), t0 = dayStart(now), today = ymd(t0);
  const mo = ui.calMonth || new Date(now.getFullYear(), now.getMonth(), 1), y = mo.getFullYear(), m = mo.getMonth();
  const D = monthData(mo), n = new Date(y, m + 1, 0).getDate(), blank = { mine: [], dates: [], n: 0 };
  const sel = ui.calSel && ui.calSel.slice(0, 7) === ymd(mo).slice(0, 7) ? ui.calSel : today.slice(0, 7) === ymd(mo).slice(0, 7) ? today : ymd(mo);
  let cells = DOW.map((d) => `<span class="cal-dow">${d}</span>`).join('') + '<i></i>'.repeat(mo.getDay());
  for (let d = 1; d <= n; d++) {
    const date = new Date(y, m, d), k = ymd(date), x = D[k] || blank;
    const chips = [...x.mine.map((c) => `<span class="cchip mine${c.done ? ' done' : ''}">${esc((c.t ? c.t + ' ' : '') + c.it.title)}</span>`), ...x.dates.map((c) => `<span class="cchip date">${esc(c.it.title)}</span>`)];
    cells += `<button class="cal-day${k === today ? ' today' : ''}${date < t0 ? ' past' : ''}" data-act="set" data-k="calSel" data-v="${k}" aria-pressed="${sel === k}" aria-label="${MONL[m]} ${d}: ${x.mine.length} on your plan, ${x.dates.length} key dates, ${x.n} campus events"><b>${d}</b><span class="cchips">${chips.slice(0, 2).join('')}</span>${chips.length > 2 ? `<span class="cmore">+${chips.length - 2} more</span>` : ''}${x.n ? `<em>${x.n} <span class="cw">on campus</span><span class="cn">${x.n === 1 ? 'event' : 'events'}</span></em>` : ''}</button>`;
  }
  const sd = P(sel), x = D[sel] || blank, evs = eventsFor(sel, 'you');
  const planRow = (c) => { const t = c.t ? c.t.split(' ') : ['All', 'day']; return `<article class="ev" data-open="${esc(c.it.id)}"><div class="ev-time"><b>${t[0]}</b><span>${t[1]}</span></div><div class="ev-main"><button class="ev-title" data-act="open" data-id="${esc(c.it.id)}">${esc(c.it.title)}</button><p>${esc([c.label && c.label !== c.it.title ? c.label : '', c.it.loc || place(c.it) || c.it.org].filter(Boolean).join(' · '))}</p></div><div class="ev-side">${calMenu(c.it)}</div></article>`; };
  const onPlan = Object.keys(state.list).some((id) => !state.list[id].done && BYID[id]);
  const canPrev = mo > new Date(now.getFullYear(), now.getMonth(), 1), canNext = mo < new Date(now.getFullYear(), now.getMonth() + 8, 1);
  return `${cover({ mini: true, h1: 'Calendar', lead: madlib('Your month as a') })}<div class="wrap">
    <div class="calwrap"><section class="block">
      <div class="cal-head"><h2>${MONL[m]} ${y}</h2><button class="menu-btn" data-act="calmonth" data-v="-1" aria-label="Previous month"${canPrev ? '' : ' disabled'}>${ico('left')}</button><button class="menu-btn" data-act="calmonth" data-v="1" aria-label="Next month"${canNext ? '' : ' disabled'}>${ico('right')}</button></div>
      <div class="cal-grid">${cells}</div>
      <div class="btnrow"><span class="cchip mine">On your plan</span><span class="cchip date">Key dates that fit you</span>${onPlan ? `<button class="btn" data-act="exportall" style="margin-left:auto">${ico('cal')}Send my plan to Apple Calendar</button>` : ''}</div>
      <p class="hint">This shows what is in Sundae. It cannot read your own calendar, so use the calendar buttons to send things there.</p></section>
    <section class="panel"><h2>${fmtDay(sd)} <small class="hint">${rel(sd)}</small></h2>
      ${x.mine.length ? `<div class="lab">On your plan<div class="list">${x.mine.map(planRow).join('')}</div></div>` : ''}
      ${x.dates.length ? `<div class="lab">Key dates that fit you<div class="list">${x.dates.map((c) => dl([c.it, c.o, c.i])).join('')}</div></div>` : ''}
      ${evs.length ? `<div class="lab">On campus for you<div class="list">${ranked(evs).slice(0, 4).sort(byStart).map(tile).join('')}</div></div>${evs.length > 4 ? `<button class="textlink" data-act="hday" data-v="${sel}">See all ${evs.length} that day</button>` : ''}` : ''}
      ${!x.mine.length && !x.dates.length && !evs.length ? '<p class="empty">Nothing here yet. Add actions or events and they show up on your month.</p>' : ''}</section></div></div>`;
}

// ---------- Clubs ----------
function clubResults() {
  const q = ui.clubQ.trim().toLowerCase(), filtered = q || ui.clubDay !== '' || ui.clubCat;
  let L = ITEMS.filter((it) => it.type === 'club' && matches(it, q));
  if (ui.clubDay !== '') L = L.filter((it) => (it.days || []).includes(Number(ui.clubDay)) && !meetOver(it));
  if (ui.clubCat === 'greek' || ui.clubCat === 'sport') L = L.filter((it) => it.kind === ui.clubCat);
  else if (ui.clubCat) L = L.filter((it) => (it.cats || []).includes(ui.clubCat));
  // A typed search looks through every undergraduate club, the same as Search does: someone who types a club's name
  // should find it even when it is not tied to their major. Browsing without a search still shows what fits.
  if (!ui.clubAll) L = q ? L.filter((it) => !it.grad) : L.filter((it) => eligible(it) && fit(it) > 0 && (it.kind !== 'greek' || ui.clubCat === 'greek'));
  L = ui.clubAll ? L.sort((a, b) => a.title.localeCompare(b.title)) : ranked(L);
  if (!L.length) return '<p class="empty">No clubs match. Try another day or clear the search.</p>';
  const mine = L.filter((it) => fit(it) >= 2);
  if (!filtered && !ui.clubAll && mine.length && group() !== 'undecided') {
    const rest = L.filter((it) => fit(it) < 2);
    return `<section class="block"><div class="block-head"><h2>Tied to ${esc(state.major)}</h2><small>${mine.length} clubs</small></div><div class="grid">${mine.map(oc).join('')}</div></section>
      <section class="block"><div class="block-head"><h2>Open to everyone</h2><small>${rest.length} clubs, biggest first</small></div><div class="grid">${rest.slice(0, ui.lim.clubs).map(oc).join('')}</div>${moreBtn('clubs', Math.min(ui.lim.clubs, rest.length), rest.length)}</section>`;
  }
  return `<p class="hint">${L.length} ${L.length === 1 ? 'club' : 'clubs'}</p><div class="grid">${L.slice(0, ui.lim.clubs).map(oc).join('')}</div>${moreBtn('clubs', Math.min(ui.lim.clubs, L.length), L.length)}`;
}
function vClubs() {
  const cats = [['', 'Any kind'], ['Academic', 'Academic'], ['Cultural', 'Cultural'], ['Recreation', 'Recreation'], ['Service/Civic Engagement', 'Service'], ['Performing Arts', 'Performing arts'], ['Special Interest', 'Special interest'], ['sport', 'Sport clubs'], ['greek', 'Greek life']];
  return `${cover({ mini: true, h1: 'Clubs', lead: madlib('Clubs for a') })}<div class="wrap">
    <div class="tools"><input class="field" type="search" data-in="clubQ" value="${esc(ui.clubQ)}" placeholder="Search ${ITEMS.filter((it) => it.type === 'club').length} clubs by name or interest" aria-label="Search clubs">
      <div class="btnrow"><span class="hint">I'm free on</span>${pills('clubDay', [['', 'Any day'], ...[1, 2, 3, 4, 5, 6, 0].map((d) => [d, DOW[d]])])}</div>
      <div class="btnrow">${pills('clubCat', cats)}<button class="pill" data-act="toggle" data-k="clubAll" aria-pressed="${ui.clubAll}">Show every club A to Z</button></div></div>
    <div id="results" class="tools" style="gap:32px">${clubResults()}</div></div>`;
}

// ---------- Internships ----------
const YEAR_NOTE = ['',
  'Most summer internships go to juniors. In your first year, the programs below are the ones built for you. Browse the open postings to learn what employers ask for.',
  'Early-insight programs for sophomores come first. Apply to a few open postings too, because some take sophomores.',
  'This is your main internship cycle. Many summer postings open in the fall and fill early, so apply as you find them.',
  'Full-time roles live on Handshake. The postings below can still fit a gap before a job or grad school.'];
function jobResults() {
  const L = ITEMS.filter((it) => it.sub === 'posting' && (!ui.jobField || it.field === ui.jobField) && (!ui.jobWA || it.wa) && !state.dismissed[it.id])
    .sort((a, b) => fit(b) - fit(a) || (a.posted < b.posted ? 1 : -1));
  if (!L.length) return '<p class="empty">No postings match these filters.</p>';
  return `<div class="list">${L.slice(0, ui.lim.jobs).map(postRow).join('')}</div>${moreBtn('jobs', Math.min(ui.lim.jobs, L.length), L.length)}`;
}
// Plain links out. The app does not read Handshake or the career center's site: both need WSU's permission first.
const HS_LINKS = [['Jobs and internships', 'https://wsu.joinhandshake.com/stu/postings'], ['Career events', 'https://wsu.joinhandshake.com/stu/events'], ['Career center calendar', 'https://ascc.wsu.edu/events/']];
function vInternships() {
  const prog = ranked(ITEMS.filter((it) => it.src === 'curated' && ['career', 'program', 'competition', 'scholarship'].includes(it.type) && eligible(it) && fit(it) > 0)).slice(0, 6);
  const evs = ITEMS.filter((it) => it.type === 'event' && it.career && occs(it).length && !it.greek).sort(byStart).slice(0, 4);
  const posts = ITEMS.filter((it) => it.sub === 'posting'), fields = [...new Set(posts.map((it) => it.field))].sort();
  return `${cover({ mini: true, h1: 'Internships', lead: madlib('Career options for a') })}<div class="wrap">
    <p class="note"><b>${YEARS[state.year]}:</b> ${YEAR_NOTE[state.year]}</p>
    <section class="block"><div class="block-head"><h2>Start here</h2><small>Hand-checked programs, fairs and applications</small></div><div class="grid">${prog.map(oc).join('') || '<p class="empty">Nothing matches your settings. Check You.</p>'}</div></section>
    ${evs.length ? `<section class="block"><div class="block-head"><h2>Career events on campus</h2><small>From WSU Involve</small></div><div class="evgrid">${evs.map((it) => oc(it)).join('')}</div></section>` : ''}
    <section class="block"><div class="block-head"><h2>Open postings</h2><small>${posts.length} live from employer career pages</small></div>
      <div class="btnrow">${pills('jobField', [['', 'All fields'], ...fields.map((f) => [f, f])])}<button class="pill" data-act="toggle" data-k="jobWA" aria-pressed="${ui.jobWA}">Washington or remote</button></div>
      <div id="results" class="tools">${jobResults()}</div></section>
    <section class="block"><div class="block-head"><h2>See more on Handshake</h2><small>WSU's job board. You sign in with your WSU account.</small></div>
      <div class="btnrow">${HS_LINKS.map(([label, url]) => `<a class="btn" href="${url}" target="_blank" rel="noopener">${ico('ext')}${label}</a>`).join('')}</div></section></div>`;
}

// ---------- Search ----------
function searchResults() {
  const q = ui.exQ.trim().toLowerCase();
  const L = ranked(ITEMS.filter((it) => (!ui.exType || it.type === ui.exType) && (!ui.exScope || it.scope === ui.exScope) && matches(it, q) && (it.type !== 'event' || occs(it).length) && (!it.support || q) && !it.grad));
  if (!L.length) return '<p class="empty">Nothing matches. Try a shorter word or fewer filters.</p>';
  return `<p class="hint">${L.length} ${L.length === 1 ? 'result' : 'results'}${q ? '' : ', best matches for you first'}</p><div class="grid">${L.slice(0, ui.lim.ex).map(oc).join('')}</div>${moreBtn('ex', Math.min(ui.lim.ex, L.length), L.length)}`;
}
function vSearch() {
  return `${cover({ mini: true, h1: 'Search', lead: madlib('Everything for a') })}<div class="wrap">
    <div class="tools"><input class="field" type="search" id="sq" data-in="exQ" value="${esc(ui.exQ)}" placeholder="Try pizza, robotics, scholarship, Stripe" aria-label="Search everything" style="font-size:19px;padding:15px 18px">
      ${pills('exType', [['', 'All'], ...Object.keys(TYPES).map((k) => [k, TYPES[k][0]])])}${pills('exScope', [['', 'Anywhere'], ['wsu', 'At WSU'], ['beyond', 'Beyond WSU']])}</div>
    <div id="results" class="tools">${searchResults()}</div></div>`;
}

// ---------- You ----------
const SUM_IT = { id: 'weekly-review', title: 'Plan my week', url: '', step: 'Open Sundae, check off what you did, and pick your actions for the week.', min: 15 };
function vYou() {
  const so = reminderOcc(SUM_IT), rule = 'FREQ=WEEKLY;BYDAY=' + BYDAY[Number(state.sumDay)];
  const tog = (k, v, l) => `<button class="pill" data-act="ptoggle" data-k="${k}" data-v="${esc(v)}" aria-pressed="${state[k].includes(v)}">${esc(l)}</button>`;
  const pick = (k, opts) => `<div class="pills" role="group">${opts.map(([v, l]) => `<button class="pill" data-act="pset" data-k="${k}" data-v="${esc(v)}" aria-pressed="${String(state[k]) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
  const hours = [...Array(17)].map((_, i) => pad(i + 6) + ':00');
  return `${cover({ mini: true, h1: 'You', lead: `<div class="madlib">${remoteOK ? 'Saved to your account, so your plan follows you across devices.' : 'Saved in this browser.'}</div>` })}<div class="wrap">
  <div class="cols"><div class="tools">
    <section class="panel"><h2>The basics</h2>
      <div class="two"><label class="lab">First name<input class="field" data-ch="name" value="${esc(state.name)}" placeholder="Optional" maxlength="40"></label>
      <div class="lab">Year${dd('year', state.year, [[null, [1, 2, 3, 4].map((y) => [y, `${YEARS[y]} · class of ${gradYear(y)}`])]], 'box', 'Year')}</div></div>
      <div class="lab">Major${dd('major', state.major, MAJOR_GROUPS, 'box', 'Major')}</div></section>
    <section class="panel"><h2>What goes in your week</h2>
      <div class="lab">Actions each week<span class="hint">Every week starts with ${START_PICKS} picked actions. Remove the ones you will not do, or add more, on This week.</span></div>
      <div class="lab">I want more of<div class="pills">${Object.keys(TYPES).map((k) => tog('interests', k, TYPES[k][0])).join('')}</div></div>
      <div class="lab">Where to look${pick('scope', [['wsu', 'WSU only'], ['both', 'WSU and beyond']])}</div>
      <div class="lab">Things that cost money${pick('paid', [['false', 'Hide them'], ['true', 'Show them']])}</div>
      <div class="lab">Busy days<div class="pills">${[1, 2, 3, 4, 5, 6, 0].map((d) => tog('busy', d, DOW[d])).join('')}</div><span class="hint">Events on busy days rank lower.</span></div>
      <div class="lab">Right now I am${pick('away', [['false', 'In Pullman'], ['true', 'Away or on break']])}</div></section>
  </div><div class="tools">
    <section class="panel"><h2>So far</h2><div class="bigstats"><div><b>${state.doneLog.length}</b><span>actions done</span></div><div><b>${streak()}</b><span>week streak</span></div><div><b>${new Set([...Object.keys(state.list), ...moves().sugg.map((x) => x.id)]).size}</b><span>on your plan</span></div></div></section>
    <section class="panel"><h2>Weekly planning reminder</h2>
      <div class="two"><div class="lab">Day${dd('sumDay', state.sumDay, [[null, DOWL.map((d, i) => [i, d])]], 'box', 'Reminder day')}</div>
      <div class="lab">Time${dd('sumTime', state.sumTime, [[null, hours.map((h) => [h, fmtTime(P('2000-01-01T' + h))])]], 'box', 'Reminder time')}</div></div>
      ${so ? `<div class="btnrow"><a class="btn dark" href="${esc(gcal(SUM_IT, { ...so, label: 'Plan my week' }) + '&recur=' + encodeURIComponent('RRULE:' + rule))}" target="_blank" rel="noopener">Add to Google Calendar</a><button class="btn" data-act="applesum">Apple Calendar</button></div>` : ''}
      <span class="hint">A repeating 15-minute block on your own calendar. Things with no date land on this slot when you add them to a calendar.</span></section>
    <section class="panel"><h2>Where the data comes from</h2><dl class="facts">
      ${META.inv ? `<dt>Campus</dt><dd>${META.inv.clubs} clubs and ${META.inv.events} events from WSU Involve, updated ${builtLabel(META.inv.builtAt)}</dd>` : ''}
      ${META.jobs ? `<dt>Internships</dt><dd>${META.jobs.jobs} postings from ${META.jobs.boards} employer career pages, updated ${builtLabel(META.jobs.builtAt)}</dd>` : ''}
      ${META.cur ? `<dt>Programs</dt><dd>${META.cur.count} hand-checked WSU and outside programs, checked ${builtLabel(META.cur.checked)}</dd>` : ''}</dl>
      ${ui.confirmReset ? `<div class="btnrow"><button class="btn dark" data-act="reset">Yes, clear everything</button><button class="btn" data-act="resetcancel">Cancel</button></div>` : `<div><button class="textlink" data-act="resetask">Clear my plan and settings</button></div>`}</section>
  </div></div></div>`;
}

// ---------- details sheet ----------
function sheet() {
  const wrap = $('#sheetwrap'), el = $('#sheet'), it = ui.open && getItem(ui.open);
  if (!it) { wrap.hidden = true; $('#scrim').hidden = true; return; }
  const [tone, icon] = look(it), O = it.gone ? [] : occs(it), e = state.list[it.id], id = esc(it.id);
  const facts = [];
  if (it.type === 'event' && O[0]) facts.push(['When', `${fmtDay(O[0].s)}, ${fmtTime(O[0].s)}${O[0].e ? ' to ' + fmtTime(O[0].e) : ''} (${rel(O[0].s)})${O[0].thru ? `. WSU Involve lists it through ${fmtDay(O[0].thru)}, so check the listing.` : ''}`]);
  if (it.loc) facts.push([it.sub === 'posting' ? 'Location' : 'Where', it.loc]);
  if (it.meet && meetBlank(it)) { if (place(it)) facts.push(['Where', place(it)]); }
  else if (it.meet) facts.push(meetOver(it) ? ['Last posted', it.meet + (place(it) ? ' · ' + place(it) : '') + '. That date has passed.'] : ['Meets', it.meet + (place(it) ? ' · ' + place(it) : '')]);
  if (it.members) facts.push(['Members', it.members + ' on WSU Involve']);
  if (it.ig) facts.push(['Instagram', '@' + it.ig + '. Check it for last-minute changes.']);
  if (it.who) facts.push(['Who', it.who]);
  if (it.posted) facts.push(['Updated', fmtDay(P(it.posted))]);
  if (it.src === 'curated') facts.push(['Cost', it.cost === 'paid' ? 'Costs money. Compare the price first.' : 'Free']);
  const rem = !O.length && !it.gone ? reminderOcc(it) : null;
  const calRow = (o, i, title, sub) => `<div class="calrow"><div><strong>${esc(title)}</strong><span>${esc(sub)}</span></div><a class="btn" href="${esc(gcal(it, o))}" target="_blank" rel="noopener">Google</a>${appleCtl(it, i, 'Apple', 'btn')}</div>`;
  el.className = 'sheet t-' + tone;
  el.innerHTML = `<header class="sheet-band"><button class="close" data-act="close" aria-label="Close">${ico('x')}</button><span class="eyebrow">${kindLabel(it)}</span><h2>${esc(it.title)}</h2>${it.org ? `<p>${esc(it.org)}</p>` : ''}${big(icon)}</header>
    <div class="sheet-body"><div class="badges">${badges(it, 5)}</div>${blurbOf(it) ? `<p>${esc(it.sum)}</p>` : ''}
    ${it.gone ? '' : `<div class="nextbox"><b>Next step</b><span>${esc(step(it))}</span>${nextNote(it) ? `<small>${esc(nextNote(it))}</small>` : ''}</div>`}
    ${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
    <div class="btnrow">${it.gone ? `<button class="btn" data-act="remove" data-id="${id}">Remove</button>` : e ? `${checkBtn(id, 'Mark done', e.done)}<button class="btn" data-act="${e.later ? 'remove' : 'drop'}" data-id="${id}">${ico('x')}Remove from ${e.later ? 'My List' : 'this week'}</button>${e.done ? '' : `<button class="btn" data-act="${e.later ? 'toweek' : 'tolater'}" data-id="${id}">${e.later ? 'Move to this week' : 'Move to My List'}</button>`}` : moves().sugg.some((x) => x.id === it.id) ? `${checkBtn(id, 'Mark done')}<button class="btn" data-act="drop" data-id="${id}">${ico('x')}Remove from this week</button>${it.type === 'event' ? '' : `<button class="btn" data-act="track" data-id="${id}">${ico('bookmark')}Move to My List</button>`}`
      : `<button class="btn dark" data-act="add" data-b="week" data-id="${id}">${ico('plus')}Add to this week</button>${it.type === 'event' ? '' : `<button class="btn" data-act="track" data-id="${id}">${ico('bookmark')}Save to My List</button>`}`}
      ${it.url ? `<a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">${ico('ext')}${it.sub === 'posting' ? 'Open posting' : esc(it.cta || (it.type === 'event' ? 'Event page' : it.type === 'club' ? 'Club page on Involve' : 'Open page'))}</a>` : ''}${igLink(it, 'btn')}</div>
    ${it.gone ? '' : `<div><b>Add to your calendar</b>${O.slice(0, 4).map((o, i) => calRow(o, i, o.weekly ? 'Weekly meeting' : o.label, `${fmtDay(o.s)}${o.allDay ? '' : ', ' + fmtTime(o.s)}${o.weekly ? ', repeats weekly' : ''}`)).join('') || (rem ? calRow(rem, 'r', 'No fixed date', `Reminder on ${DOWL[rem.s.getDay()]} at ${fmtTime(rem.s)}, your planning time`) : '')}</div>`}
    ${!it.gone && (it.ask || (it.type === 'club' && !meets(it))) ? `<div class="askbox"><b>Ask the organizer</b><span id="asktext">${esc(askText(it))}</span><div><button class="btn" data-act="copyask">Copy message</button></div></div>` : ''}
    <p class="sheet-foot">${it.src === 'curated' ? `Hand-checked ${builtLabel(it.checked)}.` : it.src === 'involve' ? `From WSU Involve, updated ${builtLabel(META.inv && META.inv.builtAt)}.` : it.src === 'employer' ? `From the employer's career page, updated ${builtLabel(META.jobs && META.jobs.builtAt)}.` : ''} ${it.sub === 'posting' ? 'Check the posting itself before you apply.' : 'Confirm details with the organizer before you go.'}${it.gone || e ? '' : ` <button class="textlink" data-act="never" data-id="${id}">Don't suggest this again</button>`}</p></div>`;
  wrap.hidden = false; $('#scrim').hidden = false;
}

// ---------- Ask: a small helper that answers from the catalog (uses the viewer's own Claude) ----------
const ASK = { fn: null, busy: false, turns: [], pending: null, ctl: null };
const ASK_RULES = `You are the helper inside Sundae, a weekly planner for Washington State University (Pullman) students. Answer the student's question in 2 to 5 short sentences of plain text. No markdown, no lists, no headings.
Use only the LISTINGS given with the question for facts about clubs, events, internships, programs and dates. Never invent a date, time, place, link or listing. If the answer is not in the listings, say you do not see it and point to the page of the app where they can look.
When you name a listing, put its id token right after its title, exactly like this: FIRE Club [#fire-club]. To send them to a page, add a page token: [page:week], [page:list], [page:calendar], [page:clubs], [page:internships], [page:search] or [page:you].
How the app works: This week shows a few actions picked for their major and year; they can add one to their week, swap it, or mark it done, and the sun on the cover rises as they finish. My List (its own page, also shown on This week) holds bigger things with later deadlines, like applications, with a countdown; they can add one, move it to this week, or mark it done. On the same page, On campus lists events day by day for two weeks with Free food and Fun stuff filters. Calendar is a month view of their plan and key dates. Clubs lists clubs tied to their major first and can filter by the days they are free. Internships shows programs built for their year and live postings. Search covers everything. You is where they change name, major, year, how many actions a week, and the weekly reminder. Every card has a calendar button for Google Calendar or Apple Calendar, and tapping a card opens its details.
Be warm and direct, like a friendly upperclassman. Prefer things that fit their major and year.`;
const ASK_STOP = new Set('the and for with are was can you your this that what which who when where how any some there have has get want need should could would about from into does did not out off its our they them their near more most best good find show tell give help please'.split(' '));
const ASK_IDEAS = ['What should I do this week?', 'Any free food coming up?', 'Which clubs fit my major?', 'How do I add something to my calendar?'];
const askLine = (it) => `${it.id} | ${kindLabel(it)} | ${it.title} | ${[whenLine(it), it.sub === 'posting' ? `${it.org}, ${it.loc}` : it.type === 'event' ? '' : it.org, (it.perks || []).join(', '), it.yrs ? 'for years ' + it.yrs.join(',') : '', fit(it) >= 2 ? 'fits their major' : ''].filter(Boolean).join(' | ')}`.slice(0, 200);
function askContext(q) {
  const low = q.toLowerCase(), words = (low.match(/[a-z0-9]+/g) || []).filter((w) => w.length > 2 && !ASK_STOP.has(w)).map((w) => w.replace(/(ies|s)$/, ''));
  const seen = new Set(), out = [], t0 = dayStart(new Date());
  const take = (title, list, max = 10) => { const L = list.filter((it) => it && !it.gone && !seen.has(it.id)).slice(0, max); if (!L.length) return; L.forEach((it) => seen.add(it.id)); out.push('## ' + title, ...L.map(askLine)); };
  take('Their actions this week (on their plan or suggested)', moves().all.map((x) => x.it));
  take('Their My List (bigger things with later dates)', ongoing().mine.map((x) => x.it));
  if (words.length) {
    const scored = [];
    for (const it of ITEMS) {
      if (it.grad || (it.type === 'event' && !occs(it).length)) continue;
      const t = it.title.toLowerCase(), o = `${it.org || ''} ${it.field || ''} ${it.loc || ''} ${(it.perks || []).join(' ')} ${(it.cats || []).join(' ')}`.toLowerCase(), d = (it.sum || '').toLowerCase();
      let n = 0;
      for (const w of words) n += (t.includes(w) ? 3 : 0) + (o.includes(w) ? 2 : 0) + (d.includes(w) ? 1 : 0);
      if (n) scored.push([n + fit(it), it]);
    }
    take('Best matches for the question', scored.sort((a, b) => b[0] - a[0]).map((x) => x[1]), 14);
  }
  take('Events today and tomorrow that fit them', ranked([...eventsFor(ymd(t0), 'you'), ...eventsFor(ymd(addDays(t0, 1)), 'you')]), 8);
  take('Events with food in the next 7 days', eventsFor('all', 'food').filter((it) => P(it.start) < addDays(t0, 7)), 8);
  take('Key dates and deadlines', keyDates().map((x) => x[0]), 5);
  if (/club|join|org|meet|friend|people/.test(low)) take('Top clubs for them', ranked(ITEMS.filter((it) => it.type === 'club' && eligible(it) && fit(it) > 0 && it.kind !== 'greek')), 8);
  if (/intern|job|career|work|resume|apply|program/.test(low)) take('Internships and career options for them', ranked(ITEMS.filter((it) => (it.type === 'career' || it.type === 'program') && eligible(it) && fit(it) > 0)), 10);
  return out.join('\n');
}
function askFormat(text, streaming) {
  let t = esc(streaming ? text.replace(/\[[^\]]*$/, '') : text);
  t = t.replace(/\s*\[#([A-Za-z0-9._:@+~-]+)\]/g, (x, id) => (BYID[id] ? ` <button class="aichip" data-act="open" data-id="${id}">${ico('ext')}Open</button>` : ''));
  t = t.replace(/\s*\[page:([a-z]+)\]/g, (x, p) => (PAGE_NAMES[p] ? ` <button class="aichip" data-act="go" data-v="${p}">${ico('right')}${PAGE_NAMES[p]}</button>` : ''));
  return t.replace(/\n+/g, '<br>');
}
function askLog() {
  const log = $('#asklog');
  log.innerHTML = (ASK.turns.length ? '' : `<div class="msg ai">Hi${state.name ? ' ' + esc(state.name) : ''}. Ask me what's on, what to do next, or how anything here works.</div><div class="ask-sugg">${ASK_IDEAS.map((q) => `<button class="pill" data-act="asksugg" data-v="${esc(q)}">${esc(q)}</button>`).join('')}</div>`)
    + ASK.turns.map((t) => `<div class="msg ${t.role === 'user' ? 'me' : 'ai'}${t.err ? ' err' : ''}">${t.role === 'user' ? esc(t.content) : askFormat(t.content)}</div>`).join('')
    + (ASK.busy ? `<div class="msg ai">${ASK.pending ? askFormat(ASK.pending, true) : 'Thinking…'}</div>` : '');
  log.scrollTop = log.scrollHeight;
  $('#asksend').hidden = ASK.busy; $('#askstop').hidden = !ASK.busy;
}
function askToggle(open) {
  $('#ask').hidden = !open; $('#askfab').hidden = open || !ASK.fn;
  if (open) { askLog(); $('#askq').focus(); }
}
const ASK_ERR = { rate_limited: 'You have hit a usage limit for now. Try again in a little while.', session_expired: 'Sign in to Claude again, then ask once more.', refused: 'I cannot help with that one. Try asking it another way.', prompt_too_large: 'That was too much to read at once. Ask a shorter question.' };
async function askSend(q) {
  q = (q || '').trim().slice(0, 400);
  if (!q || ASK.busy || !ASK.fn) return;
  const history = ASK.turns.filter((t) => !t.err).slice(-6).map((t) => ({ role: t.role, content: t.content }));
  const now = new Date();
  const input = [{ role: 'user', content: ASK_RULES }, ...history, { role: 'user', content: `STUDENT: ${state.name || 'A student'}, ${YEARS[state.year]} in ${state.major}. Now: ${fmtDay(now)}, ${fmtTime(now)} ${TZ}.\n\nLISTINGS (id | kind | title | details):\n${askContext(q)}\n\nQUESTION: ${q}` }];
  ASK.turns.push({ role: 'user', content: q });
  ASK.busy = true; ASK.pending = null; ASK.ctl = new AbortController();
  askLog();
  try {
    const { text } = await ASK.fn(input, { modelTier: 'quick', cache: false, signal: ASK.ctl.signal, onText: ({ text: tx }) => { ASK.pending = tx; askLog(); } });
    ASK.turns.push({ role: 'assistant', content: text });
  } catch (e) {
    const code = e && e.code;
    if (code === 'cancelled') { if (e.text) ASK.turns.push({ role: 'assistant', content: e.text }); }
    else if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(code)) { ASK.fn = null; ASK.turns.push({ role: 'assistant', err: true, content: 'Ask is not available in this view.' }); }
    else ASK.turns.push({ role: 'assistant', err: true, content: ASK_ERR[code] || 'Something went wrong. Try again.' });
  }
  ASK.busy = false; ASK.pending = null;
  askLog();
}
document.addEventListener('submit', (ev) => {
  if (ev.target.id !== 'askform') return;
  ev.preventDefault();
  const box = $('#askq'), q = box.value;
  box.value = '';
  askSend(q);
});

// ---------- shell, routing, painting ----------
const RENDER = { week: vWeek, list: vList, calendar: vCalendar, clubs: vClubs, internships: vInternships, search: vSearch, you: vYou };
const RESULTS = { clubs: clubResults, internships: jobResults, search: searchResults };
const LIMITS = { clubs: 12, jobs: 15, ex: 18 };
function shell() {
  const M = moves(), n = M.open.length + M.sugg.length, nl = Object.values(state.list).filter((e) => !e.done && e.later).length;
  const badge = (v) => (v === 'week' ? n : v === 'list' ? nl : 0);
  $('#bar').innerHTML = `<a class="brand" href="#week" aria-label="Sundae, this week">${LOGO}<span>Sundae</span></a>`
    + `<div class="tabs" role="group" aria-label="Pages">` + VIEWS.map(([v, l]) => `<a class="tab" href="#${v}"${ui.view === v ? ' aria-current="page"' : ''}>${l}${badge(v) ? `<span class="n">${badge(v)}</span>` : ''}</a>`).join('') + `</div>`
    + (ASK.fn ? `<button class="pill askpill" data-act="askopen">${ico('spark')}Ask</button>` : '')
    + `<a class="iconbtn" href="#search" aria-label="Search"${ui.view === 'search' ? ' aria-current="page"' : ''}>${ico('search')}</a><a class="pill you" href="#you" aria-label="You and settings">${esc((state.name || 'You')[0].toUpperCase())}</a>`;
  const TAB_ICON = { week: 'sun', list: 'bookmark', calendar: 'cal', clubs: 'users', internships: 'brief' };
  $('#tabbar').innerHTML = VIEWS.map(([v, l]) => `<a href="#${v}"${ui.view === v ? ' aria-current="page"' : ''}>${ico(TAB_ICON[v])}<span>${l}</span>${badge(v) ? `<i>${badge(v)}</i>` : ''}</a>`).join('');
  const stale = META.inv && daysTo(P(META.inv.builtAt)) < -3;
  $('#foot').innerHTML = `<svg class="foot-hills" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--hill3)" d="M0 0h1200v74c-150 30-300 28-450 0S300 36 150 62 50 96 0 84z"/><path fill="var(--hill2)" d="M0 0h1200v50c-200 34-350 20-550 6S250 32 0 62z"/><path fill="var(--ground)" d="M0 0h1200v26c-250 26-450 12-650 2S200 14 0 38z"/></svg>
    <div class="foot-in">${LOGO}<p>Times are ${TZ}. Confirm details with the organizer before you go.${stale ? ' <b>The daily refresh looks stalled.</b>' : ''}</p></div>`;
}
const meas = document.createElement('canvas').getContext('2d');
function fitSelects() { // size each sentence dropdown to its chosen word
  document.querySelectorAll('.sel select').forEach((s) => {
    const o = s.options[s.selectedIndex], cs = getComputedStyle(s);
    meas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    s.style.width = Math.ceil(meas.measureText(o ? o.text : '').width) + 26 + 'px';
  });
}
function paint() {
  memoOcc = new Map(); memoScore = new Map(); memoFit = new Map();
  if (!loaded) return;
  $('#view').innerHTML = RENDER[ui.view]();
  shell(); sheet(); fitSelects();
  const day = document.querySelector('.daypill[aria-pressed="true"]');
  if (day) day.parentElement.scrollLeft = Math.max(0, day.offsetLeft - 90);
}
function refreshResults() {
  memoOcc = new Map(); memoScore = new Map(); memoFit = new Map();
  const el = $('#results');
  if (el && RESULTS[ui.view]) el.innerHTML = RESULTS[ui.view](); else paint();
}
function commit() { save(); paint(); }
function route() {
  const v = (location.hash || '#week').slice(1);
  if (v === 'happening') ui.scrollTo = 'campus'; // old links to the Happening page land on the campus feed
  ui.view = RENDER[v] ? v : 'week';
  ui.confirmReset = false; ui.lim = { ...LIMITS }; ui.open = null;
  paint();
  const spot = ui.scrollTo && document.getElementById(ui.scrollTo);
  ui.scrollTo = null;
  if (spot) spot.scrollIntoView(); else window.scrollTo(0, 0);
  if (ui.view === 'search') { const s = $('#sq'); if (s) s.focus(); }
}
let toastTimer = null;
function toast(msg, undoId, undoAct = 'remove') { // undoId: show an Undo button. By default it takes that item back off the plan
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undoId ? `<button data-act="${undoAct}" data-id="${esc(undoId)}">Undo</button>` : ''}`;
  t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, undoId ? 4500 : 2600);
}
function confetti() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#fx'), x = c.getContext('2d'), W = (c.width = window.innerWidth), H = (c.height = window.innerHeight);
  const cols = ['#981e32', '#f0945c', '#f0c27a', '#a9c4d8', '#a9c99a', '#ffe3a3', '#8d8a8b'];
  const bits = [...Array(140)].map(() => ({ x: W / 2 + (Math.random() - 0.5) * W * 0.5, y: H * 0.38, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4, r: Math.random() * 7 + 5, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6 }));
  let t = 0;
  (function frame() {
    x.clearRect(0, 0, W, H);
    for (const b of bits) { b.vy += 0.45; b.x += b.vx; b.y += b.vy; b.a += 0.2; x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.fillStyle = b.c; x.fillRect(-b.r / 2, -b.r / 2, b.r, b.r * 0.6); x.restore(); }
    if (++t < 120) requestAnimationFrame(frame); else x.clearRect(0, 0, W, H);
  })();
}

// ---------- events ----------
document.addEventListener('click', (ev) => {
  document.querySelectorAll('details.menu[open], details.dd[open]').forEach((d) => { if (!d.contains(ev.target)) d.removeAttribute('open'); });
  if (ev.target.id === 'scrim') { ui.open = null; sheet(); return; }
  const b = ev.target.closest('[data-act]');
  if (!b) { // a click anywhere on a card opens its details
    const c = ev.target.closest('[data-open]');
    if (c && !ev.target.closest('a, button, summary, details, input, select, label')) { ui.open = c.dataset.open; sheet(); }
    return;
  }
  const { act, id, k, v } = b.dataset;
  const it = id ? getItem(id) : null;
  switch (act) {
    case 'open': ui.open = id; sheet(); break;
    case 'close': ui.open = null; sheet(); break;
    case 'add': { // "Add to this week" in the details panel says where it goes. A plain Add puts an event by its date and everything else (clubs, internships, programs) on My List.
      const byDate = (BYID[id] || {}).type === 'event';
      const where = addToList(id, b.dataset.b ? b.dataset.b === 'later' : byDate ? undefined : true);
      commit(); toast(where === 'later' ? (byDate ? 'Saved to My List. It has a later date.' : 'Saved to My List') : 'Added to this week', id); break; }
    case 'track': addToList(id, true); commit(); toast('Saved to My List', id); break;
    case 'toweek': if (state.list[id]) { state.list[id].later = false; toast('Moved to this week'); commit(); } break;
    case 'tolater': if (state.list[id]) { state.list[id].later = true; toast('Moved to My List'); commit(); } break;
    case 'remove': delete state.list[id]; commit(); toast('Removed from your plan'); break;
    case 'done': {
      const was = weekComplete();
      if (!state.list[id]) addToList(id, false);
      toggleDone(id); commit();
      if (state.list[id] && state.list[id].done) { if (!was && weekComplete()) { confetti(); toast('Week complete. The sun is up.'); } else toast('Done. Nice work.'); }
      break;
    }
    case 'drop': { // take an action off this week. Nothing replaces it: the week just gets shorter
      const i = (state.picks || []).indexOf(id);
      ui.dropped = { id, e: state.list[id] || null, i };
      delete state.list[id]; state.swapped[id] = Date.now();
      if (i >= 0) state.picks.splice(i, 1);
      commit(); toast('Removed from this week', id, 'undrop'); break; }
    case 'undrop': { const d = ui.dropped;
      if (d && d.id === id) {
        delete state.swapped[id];
        if (d.e) state.list[id] = d.e; else if (d.i >= 0 && state.picks) state.picks.splice(Math.min(d.i, state.picks.length), 0, id);
        ui.dropped = null; commit(); toast('Back on this week');
      }
      break; }
    case 'another': { // one more picked action for this week
      const have = new Set(state.picks || []), next = picks(40).find((it) => !have.has(it.id));
      if (next) { state.picks = [...(state.picks || []), next.id]; commit(); }
      else toast('Nothing else fits right now. Add your own from Clubs or Internships.');
      break; }
    case 'never': state.dismissed[id] = 1; state.skips.push({ id, t: Date.now(), type: it && it.type, reason: 'Not interested' }); ui.open = null; toast('Got it. You will see less like this.'); commit(); break;
    case 'apple': { const o = it && calOcc(it, b.dataset.o); if (o) saveIcs(fileName(it.title), ics([[it, o]])); break; }
    case 'applesum': { const o = reminderOcc(SUM_IT); if (o) saveIcs('Sundae weekly reminder.ics', ics([[SUM_IT, { ...o, label: 'Plan my week' }, 'FREQ=WEEKLY;BYDAY=' + BYDAY[Number(state.sumDay)]]])); break; }
    case 'copyask': { const t = $('#asktext').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject(new Error('no clipboard'))).then(() => toast('Message copied')).catch(() => toast('Select the message and copy it')); break; }
    case 'go': location.hash = v; break;
    case 'pick': state[k] = k === 'year' || k === 'sumDay' ? Number(v) : v; if (REPLAN.includes(k)) state.picks = null; commit(); break;
    case 'hday': ui.hDay = v; ui.hTab = 'you'; ui.hMore = true; ui.scrollTo = 'campus'; if (ui.view === 'week') route(); else location.hash = 'week'; break;
    case 'calmonth': { const now = new Date(), mo = ui.calMonth || new Date(now.getFullYear(), now.getMonth(), 1); ui.calMonth = new Date(mo.getFullYear(), mo.getMonth() + Number(v), 1); ui.calSel = ''; paint(); break; }
    case 'exportall': { const E = Object.keys(state.list).filter((x) => !state.list[x].done).map((x) => BYID[x]).filter(Boolean).map((x) => [x, calOcc(x, 'r')]).filter((x) => x[1]); if (E.length) saveIcs('Sundae my plan.ics', ics(E)); break; }
    case 'askopen': askToggle(true); break;
    case 'askclose': askToggle(false); break;
    case 'asksugg': askSend(v); break;
    case 'askstop': if (ASK.ctl) ASK.ctl.abort(); break;
    case 'set': ui[k] = v; ui.lim = { ...LIMITS }; if (k === 'hDay' || k === 'hTab') ui.hMore = false; paint(); break;
    case 'toggle': ui[k] = !ui[k]; ui.lim = { ...LIMITS }; paint(); break;
    case 'more': ui.lim[k] += LIMITS[k]; refreshResults(); break;
    case 'pset': state[k] = v === 'true' ? true : v === 'false' ? false : v; if (REPLAN.includes(k)) state.picks = null; commit(); break;
    case 'ptoggle': { const val = k === 'busy' ? Number(v) : v; state[k] = state[k].includes(val) ? state[k].filter((x) => x !== val) : [...state[k], val]; if (REPLAN.includes(k)) state.picks = null; commit(); break; }
    case 'savename': state.name = ($('#wname').value || '').trim().slice(0, 40); state.welcome = false; commit(); break;
    case 'resetask': ui.confirmReset = true; paint(); break;
    case 'resetcancel': ui.confirmReset = false; paint(); break;
    case 'reset': state = normalize(null); ui.confirmReset = false; commit(); toast('Cleared'); break;
    default: break;
  }
});
document.addEventListener('change', (ev) => {
  const t = ev.target;
  if (t.id === 'major') { state.major = t.value; commit(); return; }
  if (t.id === 'year') { state.year = Number(t.value); commit(); return; }
  if (t.dataset.ch) { const k = t.dataset.ch; state[k] = k === 'year' || k === 'sumDay' ? Number(t.value) : k === 'name' ? t.value.trim().slice(0, 40) : t.value; if (k === 'name') state.welcome = false; if (REPLAN.includes(k)) state.picks = null; commit(); }
});
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.classList.contains('dd-find')) { // filter a long dropdown as you type
    const q = t.value.trim().toLowerCase();
    t.closest('.dd-list').querySelectorAll('.dd-group').forEach((g) => { let any = false; g.querySelectorAll('button').forEach((b) => { const ok = b.textContent.toLowerCase().includes(q); b.hidden = !ok; any = any || ok; }); g.hidden = !any; });
    return;
  }
  if (t.dataset.in) { ui[t.dataset.in] = t.value; ui.lim = { ...LIMITS }; refreshResults(); }
});
document.addEventListener('toggle', (ev) => { // dropdowns: keep the list on screen and show the current choice
  const d = ev.target;
  if (!d.matches || !d.matches('details.dd') || !d.open) return;
  const list = d.querySelector('.dd-list'), over = list.getBoundingClientRect().right - (document.documentElement.clientWidth - 12);
  list.style.marginLeft = over > 0 ? -over + 'px' : '';
  const cur = list.querySelector('[aria-selected="true"]'), find = list.querySelector('.dd-find');
  if (cur) list.scrollTop = Math.max(0, cur.offsetTop - 90);
  if (find && window.matchMedia('(hover: hover)').matches) find.focus();
}, true);
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') document.querySelectorAll('details.dd[open], details.menu[open]').forEach((d) => d.removeAttribute('open'));
  if (ev.key === 'Enter' && ev.target.classList && ev.target.classList.contains('dd-find')) { ev.preventDefault(); const b = ev.target.closest('.dd-list').querySelector('.dd-group:not([hidden]) button:not([hidden])'); if (b) b.click(); return; }
  if (ev.key === 'Escape' && ui.open) { ui.open = null; sheet(); }
  if (ev.key === 'Enter' && ev.target.id === 'wname') { ev.preventDefault(); state.name = ev.target.value.trim().slice(0, 40); state.welcome = false; commit(); }
  if (ev.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { ev.preventDefault(); location.hash = 'search'; }
});
window.addEventListener('hashchange', route);

// ---------- start ----------
shell();
initCapabilities();
loadData().then(() => {
  if (!ITEMS.length) { $('#view').innerHTML = '<p class="loading">The catalog could not be loaded. Reload the page to try again.</p>'; return; }
  rollover();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSelects);
  const t0 = dayStart(new Date());
  ui.hDay = ymd(t0);
  for (let i = 0; i < 7; i++) { const k = ymd(addDays(t0, i)); if (eventsFor(k, 'you').length) { ui.hDay = k; break; } }
  route();
});
})();
