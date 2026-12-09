// Production entry: Express (API + SEO pages) on an internal port, Next (the
// public front door) on PORT. One container, two processes; if either exits
// the other is stopped so the orchestrator restarts the whole thing instead
// of leaving a half-working site.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const front = String(process.env.PORT || 3000);
const inner = String(process.env.API_PORT || 3100);
const api = spawn(process.execPath, ['server/index.js'], {
  cwd: root, stdio: 'inherit', env: { ...process.env, PORT: inner }
});
const next = spawn(process.execPath, [path.join(root, 'web/node_modules/next/dist/bin/next'), 'start', '-p', front, '-H', '0.0.0.0'], {
  cwd: path.join(root, 'web'), stdio: 'inherit',
  env: { ...process.env, API_ORIGIN: `http://127.0.0.1:${inner}`, NODE_ENV: 'production' }
});

let stopping = false;
const stop = (code = 0) => {
  if (stopping) return; stopping = true;
  api.kill('SIGTERM'); next.kill('SIGTERM');
  setTimeout(() => process.exit(code), 8000).unref();
};
for (const p of [api, next]) p.on('exit', (code) => { stop(code ?? 1); });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => stop(0));
