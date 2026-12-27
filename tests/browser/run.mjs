// Builds this app against the practice shop and runs the browser tests.
//   npm run test:browser                          build and run everything
//   npm run test:browser -- --no-build orders     use the last build, only files with "orders" in the name
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';

const API_PORT = 3101;
const APP_PORT = 3100;
const BACKEND = path.resolve(process.env.BACKEND_DIR || '../Backend');
const args = process.argv.slice(2);
const env = {
  ...process.env,
  API_PORT: String(API_PORT),
  APP_PORT: String(APP_PORT),
  NEXT_DIST_DIR: '.next-test',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_PUBLIC_API_BASE_URL: `http://localhost:${API_PORT}`,
  NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${API_PORT + 1}`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'practice',
  NEXT_PUBLIC_SITE_URL: `http://localhost:${APP_PORT}`
};
const run = (file, ...rest) => spawnSync(process.execPath, [file, ...rest], { stdio: 'inherit', env }).status ?? 1;

// Pages are filled with products while building, so the practice shop must be open before that.
const shop = spawn(process.execPath, [path.join(BACKEND, 'tests/browser/server.js'), String(API_PORT)], { cwd: BACKEND, stdio: ['ignore', 'ignore', 'inherit'] });
const isOpen = () => fetch(`http://localhost:${API_PORT + 1}/test/files`).then(({ ok }) => ok, () => false);
for (let second = 0; !(await isOpen()); second += 1) {
  if (second > 60 || shop.exitCode !== null) throw new Error('The practice shop does not start.');
  await new Promise((resolve) => setTimeout(resolve, 1000));
}

let status = args.includes('--no-build') ? 0 : run('node_modules/next/dist/bin/next', 'build');
if (!status) status = run('node_modules/@playwright/test/cli.js', 'test', ...args.filter((arg) => arg !== '--no-build'));
shop.kill();
process.exit(status);
