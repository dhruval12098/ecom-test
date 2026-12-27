// Many visitors at the same moment, on this computer only.
//   node tests/browser/load.mjs [visitors] [seconds] [seconds between two clicks]     uses the last build of "npm run test:browser"
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';

const VISITORS = Number(process.argv[2] || 500);
const SECONDS = Number(process.argv[3] || 30);
const PAUSE = Number(process.argv[4] || 6) * 1000;
const [SHOP, API] = [3100, 3101];
const BACKEND = path.resolve(process.env.BACKEND_DIR || '../Backend');
const env = { ...process.env, NEXT_DIST_DIR: '.next-test', NEXT_PUBLIC_API_BASE_URL: `http://localhost:${API}` };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const programs = [
  spawn(process.execPath, [path.join(BACKEND, 'tests/browser/server.js'), String(API)], { cwd: BACKEND, stdio: 'ignore', env: { ...process.env, VERCEL: '1' } }),
  spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(SHOP)], { env, stdio: 'ignore' })
];
process.on('exit', () => programs.forEach((program) => program.kill()));

const agent = new http.Agent({ keepAlive: true, maxSockets: VISITORS });
// Every visitor has their own internet address, as the limits count per address.
const send = (port, address, body, visitor = 0) => new Promise((resolve) => {
  const start = performance.now();
  const done = (status) => resolve({ status, ms: performance.now() - start });
  const request = http.request({ host: 'localhost', port, path: address, agent, method: body ? 'POST' : 'GET', headers: { 'x-real-ip': `10.0.${visitor >> 8}.${visitor & 255}`, ...(body && { 'Content-Type': 'application/json' }) } }, (response) => {
    response.resume();
    response.on('end', () => done(response.statusCode));
    response.on('error', () => done(0));
  });
  // The server may close a waiting connection just as it is used again. A browser then simply asks again.
  request.on('error', () => (request.reusedSocket ? send(port, address, body, visitor).then(resolve) : done(0)));
  request.end(body && JSON.stringify(body));
});

for (let second = 0; (await send(SHOP, '/food')).status !== 200 || (await send(API, '/api/settings')).status !== 200; second += 1) {
  if (second > 60) throw new Error('The shop does not start.');
  await wait(1000);
}

// What one visitor does: looks around, searches, and lets the cart work out a price. Then thinks for a moment.
const visit = [
  ['page', SHOP, '/'], ['page', SHOP, '/food/rice'], ['page', SHOP, '/food/rice/tea'],
  ['search', SHOP, '/search?q=rice'], ['menu', API, '/api/menu'],
  ['price', API, '/api/orders/quote', { items: [{ product_id: 1, variant_id: null, product_type: 'normal', quantity: 2 }] }]
];
const times = {};
const faults = {};
const end = Date.now() + SECONDS * 1000;
await Promise.all(Array.from({ length: VISITORS }, async (_, number) => {
  await wait((number / VISITORS) * PAUSE);
  for (let step = number; Date.now() < end; step += 1) {
    const [name, port, address, body] = visit[step % visit.length];
    const { status, ms } = await send(port, address, body, number);
    (times[name] ??= []).push(ms);
    if (status !== 200) faults[`${name} ${status}`] = (faults[`${name} ${status}`] || 0) + 1;
    await wait(PAUSE * (0.5 + Math.random()));
  }
}));

console.log(`${VISITORS} visitors at once, ${SECONDS} seconds, a click every ${PAUSE / 1000} seconds`);
for (const [name, list] of Object.entries(times)) {
  list.sort((a, b) => a - b);
  const at = (part) => Math.round(list[Math.floor((list.length - 1) * part)]);
  console.log(`${name.padEnd(7)} ${String(list.length).padStart(6)} answers   half within ${at(0.5)} ms   95% within ${at(0.95)} ms   slowest ${at(1)} ms`);
}
console.log('Not answered well:', Object.keys(faults).length ? faults : 'none');
process.exit(Object.keys(faults).length ? 1 : 0);
