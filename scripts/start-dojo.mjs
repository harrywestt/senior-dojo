// Starts the Senior Dojo site (if it isn't already running) and opens it in the browser.
// Usage: node scripts/start-dojo.mjs [--no-open]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4747);
const URL_ = `http://localhost:${PORT}`;

const healthy = async () => { try { return (await fetch(`${URL_}/api/health`)).ok; } catch { return false; } };

if (!(await healthy())) {
  const log = fs.openSync(path.join(ROOT, 'site', 'server.log'), 'a');
  const child = spawn(process.execPath, [path.join(ROOT, 'site', 'server.mjs')], { cwd: ROOT, detached: true, stdio: ['ignore', log, log], windowsHide: true, env: { ...process.env, PORT: String(PORT) } });
  child.unref();
  for (let i = 0; i < 40 && !(await healthy()); i++) await new Promise(r => setTimeout(r, 150));
  if (!(await healthy())) { console.error(`Dojo server didn't start — see site/server.log`); process.exit(1); }
  console.log(`Started Senior Dojo at ${URL_}`);
} else console.log(`Senior Dojo already running at ${URL_}`);

if (!process.argv.includes('--no-open')) {
  const opener = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', URL_]] : process.platform === 'darwin' ? ['open', [URL_]] : ['xdg-open', [URL_]];
  spawn(opener[0], opener[1], { detached: true, stdio: 'ignore' }).unref();
}
