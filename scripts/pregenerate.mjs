// Generates every lesson that isn't saved yet, through the dojo server's 🪙 endpoint.
// Usage: node scripts/pregenerate.mjs [--port 4747] [--concurrency 2] [--quizzes] [--rewrite]
// Safe to re-run: anything already in content/lessons is skipped.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('port', 4747)), CONC = Number(arg('concurrency', 2)), QUIZZES = process.argv.includes('--quizzes');
const cur = JSON.parse(fs.readFileSync(path.join(ROOT, 'curriculum', 'curriculum.json'), 'utf8'));
const has = (id, kind) => fs.existsSync(path.join(ROOT, 'content', 'lessons', `${id}.${kind}.json`));

// --rewrite: also redo saved lessons written before the "teach it from scratch" section existed (resumable)
const REWRITE = process.argv.includes('--rewrite');
const oldStyle = id => { try { const l = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'lessons', `${id}.lesson.json`), 'utf8')); return !(l.sections || []).some(s => /from scratch/i.test(s.heading || '')); } catch { return true; } };
const jobs = [];
for (const l of cur.path) {
  if (l.type !== 'boss' && (!has(l.id, 'lesson') || (REWRITE && oldStyle(l.id)))) jobs.push([l.id, 'lesson']);
  if (QUIZZES && !has(l.id, 'quiz')) jobs.push([l.id, 'quiz']);
}
console.log(`${jobs.length} to generate on :${PORT}, ${CONC} at a time`);
let done = 0, failed = 0;
async function worker() {
  while (jobs.length) {
    const [id, kind] = jobs.shift();
    const t0 = Date.now();
    try {
      const r = await fetch(`http://localhost:${PORT}/api/claude/${kind}/${id}`, { method: 'POST' });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.status);
      done++; console.log(`✓ ${kind} ${id} (${Math.round((Date.now() - t0) / 1000)}s) — ${done} done, ${jobs.length} left`);
    } catch (e) { failed++; console.log(`✗ ${kind} ${id}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
console.log(`finished: ${done} generated, ${failed} failed`);
