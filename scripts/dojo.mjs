#!/usr/bin/env node
// Senior Dojo engine: curriculum position, XP, streaks, spaced repetition, badges, SQL sandbox.
// Usage:
//   node scripts/dojo.mjs next                 today's lesson + due reviews (JSON)
//   node scripts/dojo.mjs status               markdown scoreboard
//   node scripts/dojo.mjs lesson <id>          print one lesson spec (JSON)
//   node scripts/dojo.mjs record <id> --correct N --total N [--practical P --practicalMax M]
//                                   [--reviews id:1,id:0] [--mode lesson|redo|review]
//   node scripts/dojo.mjs sql "<query>"        run SQL against the sandbox DB
//   node scripts/dojo.mjs sql --file path.sql  run a file
//   node scripts/dojo.mjs sql --schema         show sandbox tables
//   node scripts/dojo.mjs sql --reset          rebuild the sandbox DB
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CURRICULUM = path.join(ROOT, 'curriculum', 'curriculum.json');
const PROGRESS = path.join(ROOT, 'progress', 'progress.json');
const DB_PATH = path.join(ROOT, 'sandbox', 'dojo.db');

const LEVELS = [
  [0, 'Junior Dev'], [400, 'Mid-Level I'], [1000, 'Mid-Level II'], [1800, 'Mid-Level III'],
  [2800, 'Senior I'], [4000, 'Senior II'], [5400, 'Senior III'], [7000, 'Staff Engineer'], [9000, 'Principal Engineer'],
];
const REVIEW_INTERVALS = [2, 7, 21, 60]; // Leitner box -> days until next review

export const today = () => new Date().toLocaleDateString('en-CA');
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

export const loadCurriculum = () => JSON.parse(fs.readFileSync(CURRICULUM, 'utf8'));
export function loadProgress() {
  if (!fs.existsSync(PROGRESS)) {
    return { startedAt: today(), xp: 0, streak: { current: 0, best: 0, lastDate: null, freezes: 0 }, lessons: {}, sessions: [], badges: [] };
  }
  return JSON.parse(fs.readFileSync(PROGRESS, 'utf8'));
}
export function saveProgress(p) {
  fs.mkdirSync(path.dirname(PROGRESS), { recursive: true });
  fs.writeFileSync(PROGRESS, JSON.stringify(p, null, 2));
}

export function levelFor(xp) {
  let idx = 0;
  LEVELS.forEach(([min], i) => { if (xp >= min) idx = i; });
  const [min, name] = LEVELS[idx];
  const next = LEVELS[idx + 1];
  return { index: idx + 1, name, xp, floor: min, nextAt: next ? next[0] : null, nextName: next ? next[1] : null };
}

const bar = (pct, width = 20) => '█'.repeat(Math.round((pct / 100) * width)).padEnd(width, '░');

function allLessons(cur) { return cur.path; }
export function lessonById(cur, id) {
  return cur.path.find(l => l.id === id) || (cur.bonus || []).find(l => l.id === id) || loadCustom().find(l => l.id === id);
}

// ---------- custom stages (made with the dojo-stage skill or the site's Create a stage button) ----------
const CUSTOM = path.join(ROOT, 'curriculum', 'custom.json');
export function loadCustom() { try { return JSON.parse(fs.readFileSync(CUSTOM, 'utf8')); } catch { return []; } }
export function addStage(spec) {
  const required = ['title', 'objectives', 'mustCover', 'pitfalls', 'exercise', 'interviewQ', 'onTheJob'];
  const missing = required.filter(k => !spec[k]);
  if (missing.length) throw new Error('Stage spec is missing: ' + missing.join(', '));
  const all = loadCustom();
  const slug = String(spec.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  let id = 'custom-' + slug, n = 2; while (all.some(l => l.id === id) || lessonById(loadCurriculum(), id)) id = 'custom-' + slug + '-' + n++;
  spec.onTheJob = (spec.onTheJob || []).slice(0, 2);
  const stage = { id, week: 'custom', phase: 0, type: 'lesson', track: 'custom', difficulty: Math.max(1, Math.min(5, Number(spec.difficulty) || 2)), theme: spec.theme || '', short: spec.short || spec.title, createdAt: today(), ...spec, id };
  all.push(stage);
  fs.writeFileSync(CUSTOM, JSON.stringify(all, null, 2));
  return stage;
}
function cmdAddStage(args) { const file = args[0]; if (!file) throw new Error('Usage: add-stage <spec.json>'); console.log(JSON.stringify(addStage(JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'))), null, 2)); }

export function nextLesson(cur, prog) {
  const main = cur.path.find(l => prog.lessons[l.id]?.status !== 'done');
  if (main) return main;
  return (cur.bonus || []).find(l => prog.lessons[l.id]?.status !== 'done') || null;
}

export function dueReviews(cur, prog, limit = 2) {
  const t = today();
  return Object.entries(prog.lessons)
    .filter(([, s]) => s.nextReview && s.nextReview <= t && s.lastSession !== t)
    .sort((a, b) => a[1].nextReview.localeCompare(b[1].nextReview))
    .slice(0, limit)
    .map(([id, s]) => {
      const l = lessonById(cur, id);
      return { id, title: l?.title, track: l?.track, box: s.box, mustCover: l?.mustCover };
    });
}

export function trackStats(cur, prog) {
  const out = {};
  for (const t of cur.tracks) {
    const ls = cur.path.filter(l => l.track === t.id);
    const done = ls.filter(l => prog.lessons[l.id]?.status === 'done');
    const mastery = done.length ? Math.round(done.reduce((s, l) => s + (prog.lessons[l.id].bestPct || 0), 0) / done.length) : 0;
    out[t.id] = { name: t.name, badge: t.badge, total: ls.length, done: done.length, mastery };
  }
  return out;
}

function streakAtRisk(prog) {
  const last = prog.streak.lastDate;
  if (!last) return false;
  return daysBetween(last, today()) >= 1;
}

export function nextInfo() {
  const cur = loadCurriculum();
  const prog = loadProgress();
  const lesson = nextLesson(cur, prog);
  const idx = lesson ? cur.path.findIndex(l => l.id === lesson.id) : -1;
  const redo = Object.entries(prog.lessons).filter(([, s]) => s.status === 'redo').map(([id]) => ({ id, title: lessonById(cur, id)?.title }));
  const lastSession = prog.sessions.at(-1) || null;
  const gap = prog.streak.lastDate ? daysBetween(prog.streak.lastDate, today()) : null;
  const out = {
    date: today(),
    player: { ...levelFor(prog.xp), streak: prog.streak, badges: prog.badges.length },
    doneToday: prog.streak.lastDate === today(),
    daysSinceLastSession: gap,
    position: idx >= 0 ? (() => {
      const phaseLessons = cur.path.filter(l => (l.phase || 1) === (lesson.phase || 1));
      const phaseDay = phaseLessons.findIndex(l => l.id === lesson.id) + 1;
      return { day: idx + 1, of: cur.path.length, week: lesson.week, phase: lesson.phase || 1, phaseName: cur.phases?.find(p => p.id === (lesson.phase || 1))?.name, phaseDay, phaseOf: phaseLessons.length, phaseStart: phaseDay === 1 };
    })() : { bonus: true },
    lesson: lesson ? { ...lesson, track: cur.tracks.find(t => t.id === lesson.track) } : null,
    previousLesson: lastSession ? { id: lastSession.lessonId, title: lessonById(cur, lastSession.lessonId)?.title, pct: lastSession.pct } : null,
    dueReviews: dueReviews(cur, prog),
    redo,
    mistakesFile: 'journal/mistakes.md',
  };
  return out;
}
function cmdNext() { console.log(JSON.stringify(nextInfo(), null, 2)); }

function parseFlags(args) {
  const f = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const k = args[i].slice(2);
      const v = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true;
      f[k] = v;
    } else (f._ ||= []).push(args[i]);
  }
  return f;
}

function awardBadge(prog, id, name, earned) {
  if (prog.badges.some(b => b.id === id)) return;
  const b = { id, name, date: today() };
  prog.badges.push(b);
  earned.push(b);
}

export function record(id, f = {}) {
  const cur = loadCurriculum();
  const lesson = lessonById(cur, id);
  if (!lesson) throw new Error(`Unknown lesson id: ${id}`);
  const prog = loadProgress();
  const t = today();
  const mode = f.mode || 'lesson';
  const correct = Number(f.correct || 0), total = Number(f.total || 0);
  const practical = Number(f.practical || 0), practicalMax = Number(f.practicalMax || 0);
  const pct = Math.round(((correct * 10 + practical) / Math.max(1, total * 10 + practicalMax)) * 100);

  // streak
  const s = prog.streak;
  const gap = s.lastDate ? daysBetween(s.lastDate, t) : null;
  let freezeUsed = false;
  if (gap === null) s.current = 1;
  else if (gap === 0) { /* same day */ }
  else if (gap === 1) s.current += 1;
  else if (gap === 2 && s.freezes > 0) { s.freezes -= 1; s.current += 1; freezeUsed = true; }
  else s.current = 1;
  if (gap !== 0 && s.current > 0 && s.current % 7 === 0) s.freezes = Math.min(2, s.freezes + 1);
  s.best = Math.max(s.best, s.current);
  s.lastDate = t;

  // xp
  const isBoss = lesson.type === 'boss';
  const perfect = total > 0 && correct === total && practical === practicalMax;
  let base = mode === 'review' ? correct * 8 : correct * 10 + practical;
  if (perfect && mode !== 'review') base += 25;
  if (isBoss && mode !== 'review') base *= 2;
  if (mode === 'redo') base = Math.round(base * 0.75);
  const streakMult = 1 + 0.05 * Math.min(s.current, 10);

  // reviews: --reviews id:1,id:0
  const reviewResults = [];
  let reviewXp = 0;
  if (f.reviews && f.reviews !== true) {
    for (const pair of String(f.reviews).split(',')) {
      const [rid, ok] = pair.split(':');
      const st = prog.lessons[rid];
      if (!st) continue;
      const passed = ok === '1';
      st.box = passed ? Math.min(REVIEW_INTERVALS.length, (st.box || 1) + 1) : 1;
      st.nextReview = passed && st.box >= REVIEW_INTERVALS.length && st.graduated ? null : addDays(t, REVIEW_INTERVALS[st.box - 1]);
      if (passed && st.box === REVIEW_INTERVALS.length) st.graduated = true;
      st.lastSession = t;
      if (passed) reviewXp += 15;
      reviewResults.push({ id: rid, passed, box: st.box, nextReview: st.nextReview });
    }
  }
  const xp = Math.round((base + reviewXp) * streakMult);
  const before = levelFor(prog.xp);
  prog.xp += xp;
  const after = levelFor(prog.xp);

  // lesson state
  if (mode !== 'review') {
    const st = (prog.lessons[id] ||= { attempts: 0, box: 1 });
    st.attempts += 1;
    st.bestPct = Math.max(st.bestPct || 0, pct);
    st.lastPct = pct;
    st.lastSession = t;
    st.status = pct >= 60 ? 'done' : 'redo';
    st.box = pct >= 85 ? 2 : 1;
    st.nextReview = addDays(t, REVIEW_INTERVALS[st.box - 1]);
  }

  prog.sessions.push({ date: t, lessonId: id, mode, correct, total, practical, practicalMax, pct, xp, reviews: reviewResults.length });

  // badges
  const earned = [];
  awardBadge(prog, 'first-blood', 'First Blood — first session complete', earned);
  if (perfect && mode !== 'review') awardBadge(prog, 'flawless', 'Flawless — first perfect score', earned);
  for (const n of [7, 30, 60]) if (s.current >= n) awardBadge(prog, `streak-${n}`, `${n}-Day Streak`, earned);
  if (gap !== null && gap >= 4) awardBadge(prog, 'comeback', 'Comeback Kid — returned after a break', earned);
  if (isBoss && pct >= 60 && mode !== 'review') awardBadge(prog, `boss-${id}`, `Boss Slayer: ${lesson.title}`, earned);
  for (const [tid, ts] of Object.entries(trackStats(cur, prog))) {
    if (ts.total && ts.done === ts.total) awardBadge(prog, `track-${tid}`, `${ts.badge} — ${ts.name} track complete`, earned);
  }
  const phaseDone = n => cur.path.filter(l => (l.phase || 1) === n).every(l => prog.lessons[l.id]?.status === 'done');
  if (phaseDone(1)) awardBadge(prog, 'senior-certified', 'Senior Certified — Phase 1 complete', earned);
  if (phaseDone(2)) awardBadge(prog, 'staff-certified', 'Staff Certified — Phase 2 complete', earned);

  saveProgress(prog);
  return {
    lesson: id, mode, pct, status: prog.lessons[id]?.status, xpGained: xp, streakMultiplier: streakMult,
    totalXp: prog.xp, level: after, levelUp: after.index > before.index, streak: s, freezeUsed,
    badgesEarned: earned, reviews: reviewResults,
  };
}
function cmdRecord(args) { const f = parseFlags(args); console.log(JSON.stringify(record(f._?.[0], f), null, 2)); }

function cmdStatus() {
  const cur = loadCurriculum();
  const prog = loadProgress();
  const lv = levelFor(prog.xp);
  const lvPct = lv.nextAt ? Math.round(((prog.xp - lv.floor) / (lv.nextAt - lv.floor)) * 100) : 100;
  const doneCount = cur.path.filter(l => prog.lessons[l.id]?.status === 'done').length;
  const lines = [];
  lines.push(`## 🥋 Senior Dojo — Lv ${lv.index} ${lv.name}`);
  lines.push('');
  lines.push(`\`${bar(lvPct)}\` ${prog.xp} XP${lv.nextAt ? ` · ${lv.nextAt - prog.xp} to ${lv.nextName}` : ' · max level'}`);
  lines.push(`🔥 Streak ${prog.streak.current} (best ${prog.streak.best}) · 🧊 freezes ${prog.streak.freezes} · 🏅 badges ${prog.badges.length}`);
  for (const ph of cur.phases || [{ id: 1, name: 'Path' }]) {
    const ls = cur.path.filter(l => (l.phase || 1) === ph.id);
    const d = ls.filter(l => prog.lessons[l.id]?.status === 'done').length;
    lines.push(`📍 Phase ${ph.id} ${ph.name}: ${d}/${ls.length} \`${bar(Math.round((d / ls.length) * 100))}\``);
  }
  void doneCount;
  lines.push('');
  lines.push('| Track | Done | Mastery |');
  lines.push('|---|---|---|');
  for (const ts of Object.values(trackStats(cur, prog))) {
    if (!ts.total) continue;
    lines.push(`| ${ts.name} | ${ts.done}/${ts.total} | \`${bar(ts.mastery, 10)}\` ${ts.mastery}% |`);
  }
  const due = dueReviews(cur, prog, 10);
  const redo = Object.entries(prog.lessons).filter(([, s]) => s.status === 'redo');
  lines.push('');
  lines.push(`🔁 Reviews due: ${due.length ? due.map(d => d.title).join(', ') : 'none'}`);
  if (redo.length) lines.push(`↩️ To redo: ${redo.map(([id]) => lessonById(cur, id)?.title).join(', ')}`);
  const nxt = nextLesson(cur, prog);
  if (nxt) lines.push(`⏭️ Next: **${nxt.title}** (${nxt.type === 'boss' ? 'BOSS FIGHT' : cur.tracks.find(t => t.id === nxt.track)?.name})`);
  if (prog.badges.length) lines.push(`\n🏅 ${prog.badges.map(b => b.name.split(' — ')[0]).join(' · ')}`);
  console.log(lines.join('\n'));
}

function cmdLesson(args) {
  const cur = loadCurriculum();
  const l = lessonById(cur, args[0]);
  if (!l) throw new Error(`Unknown lesson id: ${args[0]}. Known: ${cur.path.map(x => x.id).join(', ')}`);
  console.log(JSON.stringify({ ...l, track: cur.tracks.find(t => t.id === l.track) }, null, 2));
}

// ---------- SQL sandbox (node:sqlite) ----------
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296); }

export async function openDb(reset = false) {
  const { DatabaseSync } = await import('node:sqlite');
  if (reset && fs.existsSync(DB_PATH)) fs.rmSync(DB_PATH);
  const fresh = !fs.existsSync(DB_PATH);
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  if (fresh) seedDb(db);
  return db;
}

function seedDb(db) {
  db.exec(fs.readFileSync(path.join(ROOT, 'sandbox', 'schema.sql'), 'utf8'));
  const r = rng(42);
  const pick = a => a[Math.floor(r() * a.length)];
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const date = (startDaysAgo, endDaysAgo = 0) => {
    const d = new Date('2026-11-01T09:00:00Z');
    d.setUTCDate(d.getUTCDate() - int(endDaysAgo, startDaysAgo));
    d.setUTCMinutes(int(0, 600));
    return d.toISOString().slice(0, 19).replace('T', ' ');
  };
  const firsts = ['Ava', 'Ben', 'Chloe', 'Dev', 'Ella', 'Finn', 'Grace', 'Hari', 'Isla', 'Jack', 'Kai', 'Leah', 'Maya', 'Noah', 'Olu', 'Priya', 'Quinn', 'Rory', 'Sana', 'Theo'];
  const lasts = ['Shaw', 'Patel', 'Okafor', 'Nguyen', 'Smith', 'Khan', 'Murphy', 'Jones', 'Ali', 'Evans'];

  const tenants = [
    ['Acme Health', 'enterprise', 'eu-west-2'], ['Brightside Clinics', 'growth', 'eu-west-2'], ['Cobalt Labs', 'starter', 'eu-central-1'],
    ['Dovetail Care', 'growth', 'eu-west-2'], ['Ember MedTech', 'enterprise', 'eu-central-1'], ['Fable Pharmacy', 'starter', 'eu-west-2'],
    ['Granite Systems', 'growth', 'eu-west-1'], ['Harbor Digital', 'starter', 'eu-west-2'],
  ];
  const insT = db.prepare('INSERT INTO tenants (id, name, plan, region, created_at) VALUES (?,?,?,?,?)');
  tenants.forEach((t, i) => insT.run(i + 1, t[0], t[1], t[2], date(900, 300)));
  // tenant 8 deliberately has no users/controls (anti-join exercises)

  const insU = db.prepare('INSERT INTO users (id, tenant_id, email, full_name, role, manager_id, created_at, last_login_at) VALUES (?,?,?,?,?,?,?,?)');
  let uid = 0;
  const usersByTenant = {};
  for (let t = 1; t <= 7; t++) {
    const n = int(8, 22);
    usersByTenant[t] = [];
    for (let k = 0; k < n; k++) {
      uid++;
      const fn = pick(firsts), ln = pick(lasts);
      const role = k === 0 ? 'admin' : pick(['member', 'member', 'member', 'auditor', 'admin']);
      const manager = k === 0 ? null : usersByTenant[t][Math.floor(r() * Math.min(k, 4))];
      const email = (t === 2 && k === 1) ? 'sam.jones@example.com' : (t === 5 && k === 3) ? 'sam.jones@example.com' : `${fn}.${ln}${uid}@${tenants[t - 1][0].split(' ')[0].toLowerCase()}.example`.toLowerCase();
      insU.run(uid, t, email, `${fn} ${ln}`, role, manager, date(600, 200), r() < 0.15 ? null : date(60, 0));
      usersByTenant[t].push(uid);
    }
  }

  const fws = [['ISO27001', 'ISO/IEC 27001:2022'], ['SOC2', 'SOC 2 Type II'], ['GDPR', 'UK GDPR'], ['PCIDSS', 'PCI DSS v4'], ['CEPLUS', 'Cyber Essentials Plus']];
  const insF = db.prepare('INSERT INTO frameworks (id, code, name) VALUES (?,?,?)');
  fws.forEach((f, i) => insF.run(i + 1, f[0], f[1]));

  const titles = ['Access control policy', 'MFA enforced', 'Encryption at rest', 'Backup & restore tested', 'Vendor risk reviews', 'Incident response plan', 'Secure SDLC', 'Asset inventory', 'Logging & monitoring', 'Joiners/movers/leavers', 'Vulnerability scanning', 'Change management', 'Business continuity', 'Data retention', 'Penetration testing', 'Security awareness training'];
  const insC = db.prepare('INSERT INTO controls (id, tenant_id, ref, title, status, owner_id, updated_at) VALUES (?,?,?,?,?,?,?)');
  const insCF = db.prepare('INSERT OR IGNORE INTO control_frameworks (control_id, framework_id) VALUES (?,?)');
  let cid = 0;
  const controlsByTenant = {};
  for (let t = 1; t <= 7; t++) {
    controlsByTenant[t] = [];
    const n = int(35, 70);
    for (let k = 0; k < n; k++) {
      cid++;
      const owner = r() < 0.2 ? null : pick(usersByTenant[t]);
      insC.run(cid, t, `CTL-${String(k + 1).padStart(3, '0')}`, pick(titles), pick(['implemented', 'implemented', 'in_progress', 'not_started']), owner, date(200, 0));
      const nfw = int(1, 3);
      for (let j = 0; j < nfw; j++) insCF.run(cid, int(1, 5));
      controlsByTenant[t].push(cid);
    }
  }

  const insE = db.prepare('INSERT INTO evidence (id, tenant_id, control_id, kind, title, uploaded_by, uploaded_at, expires_at) VALUES (?,?,?,?,?,?,?,?)');
  let eid = 0;
  for (let t = 1; t <= 7; t++) {
    for (const c of controlsByTenant[t]) {
      const n = r() < 0.25 ? 0 : int(1, 4);
      for (let k = 0; k < n; k++) {
        eid++;
        const up = date(400, 0);
        insE.run(eid, t, c, pick(['document', 'document', 'integration', 'manual']), `Evidence ${eid}`, pick(usersByTenant[t]), up, r() < 0.4 ? null : date(120, -240));
      }
    }
  }

  const riskTitles = ['Ransomware on endpoints', 'Supplier data breach', 'Misconfigured S3 bucket', 'Payment data mishandled', 'Key person dependency', 'Phishing of admins', 'Unpatched dependencies', 'Cloud region outage', 'Insider data exfiltration', 'Expired certificates'];
  const insR = db.prepare('INSERT INTO risks (id, tenant_id, title, likelihood, impact, status, owner_id, raised_at, closed_at) VALUES (?,?,?,?,?,?,?,?,?)');
  let rid = 0;
  for (let t = 1; t <= 7; t++) {
    const n = int(15, 45);
    for (let k = 0; k < n; k++) {
      rid++;
      const status = pick(['open', 'open', 'mitigated', 'accepted', 'closed']);
      const raised = date(500, 30);
      insR.run(rid, t, pick(riskTitles), int(1, 5), int(1, 5), status, r() < 0.1 ? null : pick(usersByTenant[t]), raised, status === 'closed' ? date(29, 0) : null);
    }
  }

  const insA = db.prepare('INSERT INTO audit_log (tenant_id, user_id, action, entity, entity_id, at) VALUES (?,?,?,?,?,?)');
  db.exec('BEGIN');
  for (let k = 0; k < 6000; k++) {
    const t = int(1, 7);
    const entity = pick(['control', 'evidence', 'risk', 'user']);
    insA.run(t, pick(usersByTenant[t]), pick(['create', 'update', 'update', 'view', 'delete']), entity, int(1, 300), date(180, 0));
  }
  db.exec('COMMIT');
}

function printRows(rows) {
  if (!rows.length) { console.log('(0 rows)'); return; }
  const cols = Object.keys(rows[0]);
  const shown = rows.slice(0, 50);
  const w = cols.map(c => Math.min(40, Math.max(c.length, ...shown.map(r => String(r[c] ?? 'NULL').length))));
  const fmt = vals => '| ' + vals.map((v, i) => String(v ?? 'NULL').slice(0, 40).padEnd(w[i])).join(' | ') + ' |';
  console.log(fmt(cols));
  console.log('|' + w.map(x => '-'.repeat(x + 2)).join('|') + '|');
  shown.forEach(r => console.log(fmt(cols.map(c => r[c]))));
  console.log(`(${rows.length} row${rows.length === 1 ? '' : 's'}${rows.length > 50 ? ', first 50 shown' : ''})`);
}

async function cmdSql(args) {
  const f = parseFlags(args);
  const db = await openDb(!!f.reset);
  if (f.reset) { console.log('Sandbox rebuilt: ' + DB_PATH); return; }
  if (f.schema) {
    printRows(db.prepare("SELECT name, sql FROM sqlite_master WHERE type IN ('table','index') AND name NOT LIKE 'sqlite_%' ORDER BY type DESC, name").all().map(r => ({ name: r.name, sql: r.sql.replace(/\s+/g, ' ') })));
    return;
  }
  const sql = f.file ? fs.readFileSync(path.resolve(f.file), 'utf8') : (f._ || []).join(' ');
  if (!sql.trim()) throw new Error('No SQL given');
  // split on semicolons outside single-quoted strings; drop comment-only chunks
  const statements = sql.split(/;(?=(?:[^']*'[^']*')*[^']*$)/)
    .map(s => s.trim())
    .filter(s => s.replace(/--.*$/gm, '').trim());
  for (const stmt of statements) {
    if (statements.length > 1) console.log(`\n> ${stmt.split('\n')[0].slice(0, 80)}`);
    const t0 = performance.now();
    const rows = db.prepare(stmt).all();
    printRows(rows);
    console.log(`(${(performance.now() - t0).toFixed(1)} ms)`);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const [cmd, ...rest] = isMain ? process.argv.slice(2) : [];
if (isMain) try {
  switch (cmd) {
    case 'next': cmdNext(); break;
    case 'status': cmdStatus(); break;
    case 'lesson': cmdLesson(rest); break;
    case 'record': cmdRecord(rest); break;
    case 'sql': await cmdSql(rest); break;
    case 'add-stage': cmdAddStage(rest); break;
    default: console.log('Commands: next | status | lesson <id> | record <id> ... | sql "<query>"');
  }
} catch (e) {
  console.error('dojo error: ' + e.message);
  process.exit(1);
}
