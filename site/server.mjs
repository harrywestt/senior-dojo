// Senior Dojo local server. No dependencies.
// Claude is only called from the /api/claude/* endpoints, which the UI hits only on 🪙 button presses.
// Everything Claude generates is saved under content/ so revisiting is free.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as dojo from '../scripts/dojo.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'site', 'public');
const CONTENT = path.join(ROOT, 'content');
const JOURNAL = path.join(ROOT, 'journal');
const PORT = Number(process.env.PORT || 4747);

const WORLDS = ['Query Swamp', 'Schema Woods', 'Index Caves', 'Pattern Peaks', "Architect's Keep", 'Auth Fortress', 'Cloud Highlands', 'Event Harbour',
  'Distributed Dunes', 'Pipeline Works', 'Runtime Ruins', 'Design Summit', 'Terraform Forge', 'Prompt Lab', 'Flow River', 'Agent Arena', 'Review Tower', 'Staff Spire'];

// ---------- content cache ----------
const cpath = (id, kind) => path.join(CONTENT, 'lessons', `${id}.${kind}.json`);
const readJson = (p, fallback = null) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; } };
const writeJson = (p, v) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2)); };

// ---------- Claude (headless Claude Code on the user's own plan) ----------
const SYSTEM = `You are the sensei of Senior Dojo, a course that rebuilds senior software-engineering skill for an experienced engineer whose stack is .NET 10 / C# / EF Core / Postgres, Next.js + React 19 + TypeScript + TanStack Query, Auth0, AWS (Lambda, ECS, Step Functions, S3, RDS, SQS) and Terraform.
Teach general, transferable principles through realistic production situations (B2B SaaS, ordering, bookings, payments, notifications). Never mention or invent a real employer. Use British English.
Voice: a sharp senior colleague explaining at a whiteboard to someone they respect. Plain English, short sentences, one idea at a time. Start with what actually happens and why it bites, using a concrete example, then give the proper name for it, e.g. "When you compare anything to NULL, SQL doesn't answer yes or no. It answers 'don't know' — and WHERE throws away anything that isn't a clear yes. (That's three-valued logic.)" Explain jargon the first time you use it. Never stack terms ("predicate evaluates to UNKNOWN under 3VL"). Precise, but never dense. Real trade-offs, idiomatic modern code. No filler, no praise.
When asked for JSON, output only one valid JSON object and nothing else — no prose, no code fences around it.`;

fs.mkdirSync(path.join(CONTENT, 'lessons'), { recursive: true });
const SYSTEM_FILE = path.join(CONTENT, '.system-prompt.txt');
fs.writeFileSync(SYSTEM_FILE, SYSTEM);

const inflight = new Map();
// cheaper models by default: Sonnet writes lessons/battles/stages and grades, Haiku does the small extras and chat.
// Override with DOJO_MODEL_BIG / DOJO_MODEL_SMALL (or DOJO_MODEL for both).
const MODELS = { big: process.env.DOJO_MODEL_BIG || process.env.DOJO_MODEL || 'sonnet', small: process.env.DOJO_MODEL_SMALL || process.env.DOJO_MODEL || 'haiku' };
function claude(prompt, { json = true, tier = 'small' } = {}) {
  // prompt goes over stdin and the system prompt via a file, so nothing multi-line passes through the shell
  const args = ['-p', '--output-format', 'json', '--tools', '""', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--system-prompt-file', `"${SYSTEM_FILE}"`, '--model', MODELS[tier] || MODELS.small];
  return new Promise((resolve, reject) => {
    const child = spawn('claude', args, { shell: true, cwd: CONTENT, windowsHide: true });
    let out = '', err = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error('Claude timed out after 7 minutes')); }, 420000);
    child.stdout.on('data', d => (out += d));
    child.stderr.on('data', d => (err += d));
    child.on('error', e => { clearTimeout(timer); reject(e); });
    child.on('close', code => {
      clearTimeout(timer);
      let env;
      try { env = JSON.parse(out); } catch { return reject(new Error(`Claude returned no JSON envelope (exit ${code}): ${(err || out).slice(0, 400)}`)); }
      if (env.is_error) return reject(new Error(env.result || 'Claude reported an error'));
      addCoin(env.total_cost_usd);
      console.log(`[claude] ${new Date().toISOString()} ${Object.keys(env.modelUsage || {}).join('+') || MODELS[tier]} $${(env.total_cost_usd || 0).toFixed(4)} ${Math.round((env.duration_ms || 0) / 1000)}s`);
      const text = String(env.result || '');
      if (!json) return resolve(text.trim());
      const a = text.indexOf('{'), b = text.lastIndexOf('}');
      try { resolve(JSON.parse(text.slice(a, b + 1))); }
      catch { reject(new Error('Claude did not return valid JSON: ' + text.slice(0, 300))); }
    });
    child.stdin.end(prompt);
  });
}
// one generation per key at a time, so a double click never spends twice
function once(key, fn) {
  if (inflight.has(key)) return inflight.get(key);
  const p = fn().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

function addCoin(costUsd = 0) {
  const prog = dojo.loadProgress();
  const t = dojo.today();
  const c = prog.coins && prog.coins.date === t ? prog.coins : { date: t, today: 0, total: prog.coins?.total || 0, usd: prog.coins?.usd || 0 };
  c.today += 1; c.total += 1; c.usd = Math.round(((c.usd || 0) + (costUsd || 0)) * 10000) / 10000;
  prog.coins = c;
  dojo.saveProgress(prog);
}

// ---------- prompts ----------
const lessonBrief = l => JSON.stringify({
  id: l.id, title: l.title, type: l.type, theme: l.theme, onTheJob: l.onTheJob, objectives: l.objectives,
  mustCover: l.mustCover, pitfalls: l.pitfalls, exercise: l.exercise, interviewQ: l.interviewQ,
}, null, 1);

const LESSON_PROMPT = l => `Write today's lesson as JSON.

Lesson spec:
${lessonBrief(l)}

Return exactly this shape:
{
  "oneLiner": "the core idea in one sentence a senior would say out loud",
  "onTheJob": [ { "title": "short", "story": "2-3 sentences: a concrete situation at work this week, what breaks or hurts" } ],   // 2 items, built from spec.onTheJob
  "sections": [
    { "heading": "The basics, from scratch", "markdown": "teach every core concept this lesson relies on, assuming the reader has forgotten it (see rules)" },
    { "heading": "How it works", "markdown": "..." },
    { "heading": "When to reach for it — and when not", "markdown": "signals in a codebase that say use this; the simpler alternative that is often enough; what seniors argue about" },
    { "heading": "In the wild", "markdown": "a realistic production example in prose" },
    { "heading": "Pitfalls", "markdown": "bullet list" }
  ],
  "code": [ { "file": "OrdersController.cs", "lang": "cs|ts|sql|hcl|json|bash", "caption": "before: ...", "source": "...", "bad": [line numbers], "good": [] },
            { "file": "...", "lang": "...", "caption": "after: ...", "source": "...", "bad": [], "good": [line numbers] } ],
  "soundbite": "a 2-sentence answer to the interview question"
}
Rules: teach before you test. "The basics, from scratch" comes first and assumes the reader has forgotten the fundamentals: for each core concept the lesson builds on (e.g. for joins: what a JOIN is, INNER vs LEFT vs FULL, what NULL means and why comparisons with it are unknown), say in plain words what it is and what it's for, then show it working on a tiny worked example: 2-4 row input tables and the exact output rows, as markdown tables (| col | col | with a |---| row; write NULL for nulls), or a short before/after for non-SQL topics. One concept per short sub-part with a bold lead-in; it can run 300-600 words. After that section, never use a term that hasn't been explained: define each new term in one plain sentence the first time it appears. Cover every mustCover point precisely across the sections. Take the room a clear explanation needs: a section can run 150-400 words. Use short paragraphs (2-4 sentences) and bullets so it reads easily; no padding. The site splits long sections into screen-sized pages at paragraph breaks, so never compress to save words. Write every section the way you'd say it out loud: the example or situation first, then the rule, then the term. If a sentence would make a tired engineer reread it, rewrite it simpler. Markdown may use **bold**, \`inline code\`, bullet lists and fenced code blocks with a language. Code must be idiomatic modern C# / TypeScript / SQL / HCL, 6-18 lines each, realistic names. If the topic isn't code-shaped (agile, leadership), use "code": [] and make "In the wild" a worked example instead.`;

const QUIZ_PROMPT = l => `Write the battle quiz for this lesson as JSON.

Lesson spec:
${lessonBrief(l)}

Return exactly:
{
  "monster": { "name": "a themed monster name (e.g. 'The Substitute Impostor')", "taunt": "one line" },
  "questions": [ ...6 questions... ],
  "special": { "kind": "code|sql|diagram|design", "prompt": "the hands-on task", "starter": "starter code/SQL/Mermaid or empty", "rubric": ["criterion (points)"], "max": ${l.type === 'boss' ? 40 : 20} }
}
Question shapes (use at least 4 different "type"s across the 6):
- {"type":"single","situation":"Incident|Design choice|Code review|Predict|Trade-off","prompt":"...","code":{"file":"...","lang":"cs","source":"..."} (optional),"options":["...","...","...","..."],"answer":<index>,"explanation":"why right","tempting":"why the most tempting wrong option is wrong"}
- {"type":"multi","prompt":"... Select all that apply.","code":optional,"options":[5-6 items],"answers":[indexes],"explanation":"..."}
- {"type":"order","prompt":"Put these in the order they happen/should be done.","items":[3-5 steps IN THE CORRECT ORDER; each step clearly distinct, ordered by a real dependency, not a judgement call],"explanation":"..."}
- {"type":"match","prompt":"Match each situation to ...","pairs":[{"left":"situation","right":"pattern/tool"} x4],"explanation":"..."}
- {"type":"spot","prompt":"... Click the line that causes it.","code":{"file":"...","lang":"...","source":"8-14 lines"},"answerLine":<1-based line>,"explanation":"..."}
Rules:
- NEVER ask for a definition ("What is X?", "Which describes Y?"). Every question is a work situation where he must decide, predict, review or order.
- At least 3 questions include realistic code (6-14 lines, idiomatic, compiles in spirit).
- Distractors are things a competent but rushed engineer would genuinely pick. Sometimes the right answer is the simpler option, not the pattern of the day.
- Keep option text under 120 characters. Randomise answer positions.
- "order" items must not hint at their position (no 'then…', 'finally…', 'the sorted result').
- The special task matches spec.exercise.type and is doable in 10-20 minutes in the site's editor (SQL has a free Run button and a Tables button for the schema; never mention terminal commands or .schema)${l.exercise?.type === 'sql' ? '; it runs against a SQLite sandbox with tables tenants, users(manager_id, last_login_at nullable), frameworks, controls(owner_id nullable, status), control_frameworks, evidence(expires_at nullable), risks(likelihood, impact, status, closed_at), audit_log' : ''}.`;

// extras are about the page Harry is on, and fit on one screen
const focusOf = (l, f) => f?.text ? `Harry is on this part of the lesson "${l.title}". Work on THIS part, not the whole topic:
### ${f.heading || ''}
${String(f.text).slice(0, 3000)}

` : '';
const ONE_PAGE = 'It must fit on one screen: at most 170 words including any code (code at most 10 lines). Plain colleague voice, example first. Markdown only, no heading at the top.';
const ASK = {
  simpler: (l, f) => `${focusOf(l, f)}Explain ${f?.text ? 'this part' : `"${l.title}"`} more simply, assuming the reader has forgotten the basics: one vivid everyday analogy, then a tiny worked example (for SQL a 2-3 row markdown table in and out). ${ONE_PAGE}`,
  deeper: (l, f) => `${focusOf(l, f)}Go one level deeper on ${f?.text ? 'this part' : `"${l.title}"`}: what actually happens underneath, an edge case, and what seniors debate. ${ONE_PAGE} Spec: ${lessonBrief(l)}`,
  example: (l, f) => `${focusOf(l, f)}Give a fresh, realistic production example of ${f?.text ? 'the idea on this page' : `"${l.title}"`} in a different domain (e.g. logistics, healthcare scheduling, fintech), with a short before/after. ${ONE_PAGE}`,
};

// ---------- HTTP helpers ----------
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
const readBody = req => new Promise(r => { let b = ''; req.on('data', d => (b += d)); req.on('end', () => { try { r(b ? JSON.parse(b) : {}); } catch { r({}); } }); });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };

function lessonOr404(res, id) {
  const l = dojo.lessonById(dojo.loadCurriculum(), id);
  if (!l) send(res, 404, { error: `Unknown lesson ${id}` });
  return l;
}

// ---------- state ----------
function state() {
  const cur = dojo.loadCurriculum();
  const prog = dojo.loadProgress();
  const next = dojo.nextInfo();
  const curWeek = next.lesson?.week ?? 99;
  const phase1Done = cur.path.filter(l => (l.phase || 1) === 1).every(l => prog.lessons[l.id]?.status === 'done');
  const worlds = WORLDS.map((name, i) => {
    const week = i + 1;
    const lessons = cur.path.filter(l => l.week === week).map(l => ({
      id: l.id, title: l.title, type: l.type, status: prog.lessons[l.id]?.status || null, bestPct: prog.lessons[l.id]?.bestPct ?? null,
      cached: { lesson: fs.existsSync(cpath(l.id, 'lesson')), quiz: fs.existsSync(cpath(l.id, 'quiz')) },
    }));
    const done = lessons.every(l => l.status === 'done');
    return { week, name, phase: week <= 12 ? 1 : 2, done, current: week === curWeek, locked: false, lessons };
  });
  const t = dojo.today();
  return {
    ...next, worlds, phase1Done,
    custom: dojo.loadCustom().map(l => ({ id: l.id, title: l.title, short: l.short || l.title, difficulty: l.difficulty, status: prog.lessons[l.id]?.status || null, bestPct: prog.lessons[l.id]?.bestPct ?? null, cached: { lesson: fs.existsSync(cpath(l.id, 'lesson')), quiz: fs.existsSync(cpath(l.id, 'quiz')) } })),
    tracks: dojo.trackStats(cur, prog),
    badges: prog.badges,
    coins: prog.coins?.date === t ? prog.coins.today : 0,
    coinsTotal: prog.coins?.total || 0,
    endless: prog.endless || { best: 0, runs: 0 },
    xp: prog.xp,
    gear: prog.gear || { weapon: 'fists', robe: 'midnight' },
    perfectStages: prog.sessions.filter(x => x.mode !== 'review' && x.pct === 100).length,
    bossesBeaten: prog.badges.filter(b => b.id.startsWith('boss-')).length,
  };
}

function poolFrom(ids) {
  const out = [];
  for (const id of ids) {
    const q = readJson(cpath(id, 'quiz'));
    if (!q) continue;
    for (const item of q.questions || []) out.push({ ...item, lessonId: id });
  }
  return out;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function appendMistakes(lessonId, mistakes = []) {
  if (!mistakes.length) return;
  fs.mkdirSync(JOURNAL, { recursive: true });
  const lines = mistakes.map(m => `- ${dojo.today()} [${lessonId}] ${String(m.prompt).replace(/\s+/g, ' ').slice(0, 160)} → ${String(m.explanation || '').replace(/\s+/g, ' ').slice(0, 220)}`);
  fs.appendFileSync(path.join(JOURNAL, 'mistakes.md'), lines.join('\n') + '\n');
}
function writeNotes(lessonId, result, mistakes = []) {
  const lesson = readJson(cpath(lessonId, 'lesson'));
  const dir = path.join(JOURNAL, `${dojo.today()}-${lessonId}`);
  fs.mkdirSync(dir, { recursive: true });
  const l = dojo.lessonById(dojo.loadCurriculum(), lessonId);
  const md = [`# ${l.title}`, '', lesson?.oneLiner ? `> ${lesson.oneLiner}` : '', '', `**Score:** ${result.pct}% · +${result.xpGained} XP (${result.mode})`, '',
    lesson?.soundbite ? `**Interview answer:** ${lesson.soundbite}` : '', '', mistakes.length ? '## Got wrong' : '',
    ...mistakes.map(m => `- **${m.prompt}**\n  ${m.explanation || ''}`)].join('\n');
  fs.writeFileSync(path.join(dir, 'notes.md'), md);
}

// ---------- routes ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    if (p === '/api/health') return send(res, 200, { ok: true });
    if (p === '/api/state') return send(res, 200, state());
    if (p === '/api/search-index') { // free: everything the topic search on the map needs
      const cur = dojo.loadCurriculum(), prog = dojo.loadProgress(), tracks = Object.fromEntries(cur.tracks.map(t => [t.id, t.name]));
      const row = (l, custom) => ({ id: l.id, title: l.title, short: l.short || '', type: l.type, week: l.week, custom, track: custom ? 'Custom' : tracks[l.track] || '', status: prog.lessons[l.id]?.status || null,
        theme: l.theme || '', mustCover: l.mustCover || [], objectives: l.objectives || [], onTheJob: l.onTheJob || [], interviewQ: l.interviewQ || '' });
      return send(res, 200, [...cur.path.map(l => row(l, false)), ...dojo.loadCustom().map(l => row(l, true))]);
    }

    let m;
    if ((m = p.match(/^\/api\/lesson\/([\w-]+)$/))) {
      const l = lessonOr404(res, m[1]); if (!l) return;
      return send(res, 200, { spec: l, lesson: readJson(cpath(l.id, 'lesson')), quiz: readJson(cpath(l.id, 'quiz')), extras: readJson(cpath(l.id, 'extras'), []) });
    }

    // ---- 🪙 Claude endpoints ----
    if (req.method === 'POST' && (m = p.match(/^\/api\/claude\/lesson\/([\w-]+)$/))) {
      const l = lessonOr404(res, m[1]); if (!l) return;
      const lesson = await once('lesson:' + l.id, () => claude(LESSON_PROMPT(l), { tier: 'big' }));
      writeJson(cpath(l.id, 'lesson'), lesson);
      return send(res, 200, lesson);
    }
    if (req.method === 'POST' && (m = p.match(/^\/api\/claude\/quiz\/([\w-]+)$/))) {
      const l = lessonOr404(res, m[1]); if (!l) return;
      const quiz = await once('quiz:' + l.id, () => claude(QUIZ_PROMPT(l), { tier: 'big' }));
      writeJson(cpath(l.id, 'quiz'), quiz);
      return send(res, 200, quiz);
    }
    if (req.method === 'POST' && (m = p.match(/^\/api\/claude\/ask\/([\w-]+)$/))) {
      const l = lessonOr404(res, m[1]); if (!l) return;
      const body = await readBody(req);
      const extras = readJson(cpath(l.id, 'extras'), []);
      let item;
      if (body.kind === 'draw') {
        const r = await claude(`${focusOf(l, body.focus)}Draw a clear explanatory diagram for ${body.focus?.text ? 'this part of the lesson' : `"${l.title}"`} as an SVG. Return JSON {"svg":"<svg ...>...</svg>","caption":"one line"}.
Rules: viewBox 0 0 900 460, transparent background, boxes with rounded corners (fill #1b2033, stroke #8ea3c8), text fill #e9ebf3 font-family Segoe UI 14px, arrows stroke #ff9a5a with arrowhead markers, highlight the key element in #ff9a5a. Show the mechanism with real names (classes, services, tables), max 10 boxes. No scripts, no external references. Spec: ${lessonBrief(l)}`);
        item = { kind: 'draw', svg: String(r.svg || '').replace(/<script[\s\S]*?<\/script>/gi, ''), caption: r.caption || '' };
      } else if (body.kind === 'chat') {
        const history = (body.history || []).slice(-8).map(h => `${h.role === 'me' ? 'Harry' : 'Sensei'}: ${h.text}`).join('\n');
        const text = await claude(`You are chatting with Harry about the lesson "${l.title}". Answer his latest message in at most 180 words of markdown, concretely, with a short code snippet only if it helps.\nLesson spec: ${lessonBrief(l)}\n\nConversation so far:\n${history}\nHarry: ${body.message}`, { json: false });
        return send(res, 200, { kind: 'chat', markdown: text });
      } else if (body.kind === 'mistakes') {
        const text = await claude(`Harry just got these questions wrong on "${l.title}". For each, explain in 2-3 sentences why his answer was tempting and why it fails, then give a one-line rule of thumb. Markdown.\n${JSON.stringify(body.mistakes || [], null, 1)}`, { json: false });
        return send(res, 200, { kind: 'mistakes', markdown: text });
      } else if (ASK[body.kind]) {
        const text = await once(`ask:${l.id}:${body.kind}:${body.focus?.key || ''}`, () => claude(ASK[body.kind](l, body.focus), { json: false }));
        item = { kind: body.kind, markdown: text };
      } else return send(res, 400, { error: 'unknown kind' });
      item.at = new Date().toISOString();
      if (body.focus?.key) item.page = String(body.focus.key);
      extras.push(item);
      writeJson(cpath(l.id, 'extras'), extras);
      return send(res, 200, item);
    }
    if (req.method === 'POST' && (m = p.match(/^\/api\/claude\/grade\/([\w-]+)$/))) {
      const l = lessonOr404(res, m[1]); if (!l) return;
      const body = await readBody(req);
      const quiz = readJson(cpath(l.id, 'quiz'));
      const special = quiz?.special || {};
      let sqlResult = '';
      if (special.kind === 'sql' && body.answer) {
        const r = await runSql(body.answer);
        sqlResult = `\nHis SQL ran against the sandbox and returned: ${JSON.stringify({ error: r.error, columns: r.columns, rowCount: r.count, firstRows: r.rows.slice(0, 15) })}`;
      }
      const grade = await claude(`Grade Harry's answer to this hands-on task strictly but fairly, like a staff engineer.
Task: ${special.prompt}
Rubric: ${JSON.stringify(special.rubric || [])}
Max points: ${special.max || 20}
His answer:
"""
${String(body.answer || '').slice(0, 12000)}
"""${sqlResult}
Return JSON {"score": <0-max integer>, "max": ${special.max || 20}, "breakdown": [{"criterion": "...", "points": n, "max": n, "note": "..."}], "feedback": "markdown, at most 90 words: one line on what was good, then the one change that matters most", "modelAnswer": "a model answer (code/SQL/Mermaid/prose) in markdown"}
Keep each breakdown note under 18 words. Only grade what can be done in the site: he writes in an editor with a free Run button and a Tables (schema) button; never penalise him for not using a terminal.`, { tier: 'big' });
      return send(res, 200, grade);
    }
    if (req.method === 'POST' && p === '/api/claude/stage') {
      const body = await readBody(req);
      const topics = String(body.topics || '').trim().slice(0, 400);
      if (!topics) return send(res, 400, { error: 'Name a topic or a few topics first.' });
      const skill = fs.readFileSync(path.join(ROOT, '.claude', 'skills', 'dojo-stage', 'SKILL.md'), 'utf8').replace(/^---[\s\S]*?---/, '').replace(/## Saving it[\s\S]*$/, '');
      const spec = await once('stage:' + topics.toLowerCase(), () => claude(`${skill}\n\nCreate one stage for: ${topics}${body.difficulty ? `\nTarget difficulty: ${body.difficulty}` : ''}\nReturn only the JSON spec.`, { tier: 'big' }));
      spec.onTheJob = (spec.onTheJob || []).slice(0, 2);
      return send(res, 200, dojo.addStage(spec));
    }
    if (req.method === 'POST' && p === '/api/claude/refill') {
      const cur = dojo.loadCurriculum(), prog = dojo.loadProgress();
      const done = cur.path.filter(l => prog.lessons[l.id]?.status === 'done');
      if (!done.length) return send(res, 400, { error: 'Clear a stage first — endless draws on cleared stages.' });
      const pick = shuffle([...done]).slice(0, 6).map(l => ({ id: l.id, title: l.title, mustCover: l.mustCover }));
      const r = await claude(`Write 10 quick-fire endless-mode questions spread across these cleared lessons. Same JSON question shapes as a battle quiz, using only "single", "multi" and "spot" types, each with a "lessonId" field. Applied work situations only, never definitions; at least 4 include short code (4-10 lines). Return {"questions":[...]}.\nLessons: ${JSON.stringify(pick)}`);
      const file = path.join(CONTENT, 'endless-extra.json');
      const all = readJson(file, []);
      all.push(...(r.questions || []));
      writeJson(file, all);
      return send(res, 200, { added: (r.questions || []).length });
    }

    // ---- free endpoints ----
    if (req.method === 'POST' && (m = p.match(/^\/api\/record\/([\w-]+)$/))) {
      const body = await readBody(req);
      const reviews = (body.reviews || []).map(r => `${r.id}:${r.ok ? 1 : 0}`).join(',');
      const result = dojo.record(m[1], { mode: body.mode || 'lesson', correct: body.correct, total: body.total, practical: body.practical || 0, practicalMax: body.practicalMax || 0, reviews: reviews || undefined });
      appendMistakes(m[1], body.mistakes);
      if (result.mode !== 'review') writeNotes(m[1], result, body.mistakes);
      return send(res, 200, { result, state: state() });
    }
    if (p === '/api/review') {
      const cur = dojo.loadCurriculum(), prog = dojo.loadProgress();
      let ids = dojo.dueReviews(cur, prog, 5).map(r => r.id);
      const practice = !ids.length;
      if (practice) ids = shuffle(Object.keys(prog.lessons).filter(id => prog.lessons[id].status === 'done')).slice(0, 5);
      const qs = [];
      for (const id of ids) { const pool = shuffle(poolFrom([id])); if (pool[0]) qs.push(pool[0]); }
      return send(res, 200, { practice, questions: qs });
    }
    if (p === '/api/endless') {
      const cur = dojo.loadCurriculum(), prog = dojo.loadProgress();
      const done = [...cur.path, ...dojo.loadCustom()].filter(l => prog.lessons[l.id]?.status === 'done').map(l => l.id);
      const weak = new Set((fs.existsSync(path.join(JOURNAL, 'mistakes.md')) ? fs.readFileSync(path.join(JOURNAL, 'mistakes.md'), 'utf8') : '').match(/\[([\w-]+)\]/g)?.map(s => s.slice(1, -1)) || []);
      let pool = poolFrom(done);
      pool = pool.concat(pool.filter(q => weak.has(q.lessonId))); // weak spots turn up more often
      pool = pool.concat(readJson(path.join(CONTENT, 'endless-extra.json'), []));
      return send(res, 200, { questions: shuffle(pool), cleared: done.length, best: prog.endless?.best || 0 });
    }
    if (req.method === 'POST' && p === '/api/endless/score') {
      const body = await readBody(req);
      const prog = dojo.loadProgress();
      const e = prog.endless || { best: 0, runs: 0, bestWave: 0 };
      e.runs += 1;
      const newBest = Number(body.score) > e.best;
      e.best = Math.max(e.best, Number(body.score) || 0);
      e.bestWave = Math.max(e.bestWave || 0, Number(body.wave) || 0);
      prog.endless = e;
      dojo.saveProgress(prog);
      return send(res, 200, { ...e, newBest });
    }
    if (req.method === 'POST' && p === '/api/gear') { // free: equip a weapon/robe (unlocks are checked in the UI from level and badges)
      const body = await readBody(req); const prog = dojo.loadProgress();
      prog.gear = { ...(prog.gear || { weapon: 'fists', robe: 'midnight' }), ...(body.weapon ? { weapon: String(body.weapon) } : {}), ...(body.robe ? { robe: String(body.robe) } : {}) };
      dojo.saveProgress(prog); return send(res, 200, prog.gear);
    }
    if (req.method === 'POST' && p === '/api/sql') {
      const body = await readBody(req);
      if (body.schema) { const db = await dojo.openDb(); const tables = db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all(); db.close(); return send(res, 200, { tables }); }
      return send(res, 200, await runSql(body.sql || '', !!body.all));
    }

    // ---- static ----
    const file = path.join(PUBLIC, p === '/' ? 'index.html' : p);
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'Not found', 'text/plain');
    return send(res, 200, fs.readFileSync(file), MIME[path.extname(file)] || 'application/octet-stream');
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: e.message });
  }
});

async function runSql(sql, all = false) {
  const db = await dojo.openDb();
  const statements = String(sql).split(/;(?=(?:[^']*'[^']*')*[^']*$)/).map(s => s.trim()).filter(s => s.replace(/--.*$/gm, '').trim());
  let last = { columns: [], rows: [], count: 0, error: null }; const results = [];
  try {
    for (const s of statements) {
      const label = (s.match(/^\s*--\s*(.*)$/m) || [])[1] || s.replace(/\s+/g, ' ').slice(0, 70);
      try { const rows = db.prepare(s).all(); last = { label, columns: rows[0] ? Object.keys(rows[0]) : [], rows: rows.slice(0, 50), count: rows.length, error: null }; }
      catch (e) { last = { label, columns: [], rows: [], count: 0, error: e.message }; }
      results.push(last);
    }
  } finally { db.close(); }
  return all ? { results } : last;
}

server.listen(PORT, '127.0.0.1', () => console.log(`Senior Dojo on http://localhost:${PORT}`));
