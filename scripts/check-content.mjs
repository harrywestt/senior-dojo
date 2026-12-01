// Checks saved lessons for structure and formatting problems. Free: no Claude calls.
// Usage: node scripts/check-content.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cur = JSON.parse(fs.readFileSync(path.join(ROOT, 'curriculum', 'curriculum.json'), 'utf8'));
const read = (id, kind) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'lessons', `${id}.${kind}.json`), 'utf8')); } catch { return null; } };
const words = s => String(s || '').replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
// names that must never appear (e.g. an employer): one per line in .banned-words (git-ignored)
const bannedWords = (() => { try { return fs.readFileSync(path.join(ROOT, '.banned-words'), 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean); } catch { return []; } })();
const BANNED = bannedWords.length ? new RegExp(`\\b(${bannedWords.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'i') : /$^/;
const TERMINAL = /\b(\.schema|psql -|sqlite3 |dotnet ef |run this in your terminal)\b/i;

const rows = [], issues = [];
for (const l of cur.path.filter(x => x.type !== 'boss')) {
  const les = read(l.id, 'lesson');
  if (!les) { issues.push([l.id, 'no saved lesson']); continue; }
  const secs = les.sections || [];
  const basics = secs.find(s => /from scratch/i.test(s.heading || ''));
  const all = secs.map(s => s.markdown || '').join('\n\n');
  const tables = (all.match(/^\s*\|.*\|\s*$/gm) || []).length;
  const fences = (all.match(/```/g) || []).length;
  const p = (msg) => issues.push([l.id, msg]);
  if (!basics) p('old style: no "The basics, from scratch"');
  else {
    if (words(basics.markdown) < 200) p(`basics is thin (${words(basics.markdown)} words)`);
    if (secs[0] !== basics) p('basics is not the first section');
  }
  if (fences % 2) p('unclosed code fence');
  // tables: every table row in a block should have the same number of cells
  for (const block of all.replace(/```[\s\S]*?```/g, '').split(/\n\s*\n/)) {
    const tr = block.split('\n').filter(r => r.trim().startsWith('|'));
    if (tr.length && new Set(tr.map(r => r.trim().replace(/^\||\|$/g, '').split('|').length)).size > 1) p('table with uneven columns');
    if (tr.length && tr.length < 2) p('one-line table');
  }
  if (BANNED.test(JSON.stringify(les))) p('company name');
  if (TERMINAL.test(all)) p('terminal command mentioned');
  for (const s of secs) if (words(s.markdown) > 900) p(`long section "${s.heading}" (${words(s.markdown)} words)`);
  if (!les.oneLiner) p('no oneLiner');
  if (!(les.onTheJob || []).length) p('no onTheJob');
  if (!les.soundbite) p('no soundbite');
  const codeShaped = /sql|dotnet|pattern|arch|ts|react|next|aws|tf|terraform|auth|api|pg|git|llm|test|perf/i.test(l.id);
  if (codeShaped && !(les.code || []).length && !tables && !fences) p('code topic with no code or worked example');
  rows.push({ id: l.id, week: l.week, basics: basics ? words(basics.markdown) : 0, total: words(all), tables, code: (les.code || []).length });
}

console.log(`${rows.length} lessons checked`);
const by = k => rows.map(r => r[k]).sort((a, b) => a - b);
const med = a => a[Math.floor(a.length / 2)];
console.log(`basics words: min ${by('basics')[0]}, median ${med(by('basics'))}, max ${by('basics').at(-1)}`);
console.log(`lesson words: min ${by('total')[0]}, median ${med(by('total'))}, max ${by('total').at(-1)}`);
console.log(`lessons with worked tables: ${rows.filter(r => r.tables).length}, with code samples: ${rows.filter(r => r.code).length}`);
const grouped = {};
for (const [id, msg] of issues) (grouped[msg.replace(/\(.*\)/, '').trim()] ||= []).push(id + (msg.includes('(') ? ' ' + msg.match(/\(.*\)/)[0] : ''));
console.log(issues.length ? '\nIssues:' : '\nNo issues.');
for (const [msg, ids] of Object.entries(grouped)) console.log(`- ${msg}: ${ids.length}\n    ${ids.join(', ')}`);
