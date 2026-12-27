import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

let session = null;
globalThis.testSupabase = { auth: { getSession: async () => ({ data: { session } }) } };
registerHooks({
  resolve: (id, context, next) =>
    id === '@/lib/login'
      ? { url: 'data:text/javascript,export const loadLogin = async () => globalThis.testSupabase', shortCircuit: true }
      : next(id, context)
});

const memory = () => {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
    items
  };
};
const { getAuthHeaders, getOrderHeaders, saveGuestPass, saveOrderPass } = await import('../lib/apiAuth.ts');

beforeEach(() => {
  session = null;
  globalThis.window = { localStorage: memory(), sessionStorage: memory() };
});

test('a guest sends no login', async () => assert.deepEqual(await getAuthHeaders(), {}));

test('a customer sends their login', async () => {
  session = { access_token: 'abc' };
  assert.deepEqual(await getAuthHeaders(), { Authorization: 'Bearer abc' });
});

test('an order pass is sent only for its own order', async () => {
  saveOrderPass(5, 'pass-5');
  assert.deepEqual(await getOrderHeaders('5'), { 'X-Order-Token': 'pass-5' });
  assert.deepEqual(await getOrderHeaders(6), {});
});

test('a pass from the emailed code is used when the order has none', async () => {
  saveOrderPass(5, 'pass-5');
  saveGuestPass('guest');
  assert.equal((await getOrderHeaders(5))['X-Order-Token'], 'pass-5');
  assert.equal((await getOrderHeaders(6))['X-Order-Token'], 'guest');
});

test('an old order pass is not sent', async () => {
  window.localStorage.setItem('tulsi_order_passes', JSON.stringify({ 5: { token: 'old', expiresAt: Date.now() - 1 } }));
  assert.deepEqual(await getOrderHeaders(5), {});
});

test('an empty pass is not saved', () => {
  saveOrderPass(5, undefined);
  saveGuestPass(null);
  assert.equal(window.localStorage.items.size + window.sessionStorage.items.size, 0);
});

test('damaged or blocked storage does not break the shop', async () => {
  window.localStorage.setItem('tulsi_order_passes', '{broken');
  assert.deepEqual(await getOrderHeaders(5), {});
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  globalThis.window = { localStorage: blocked, sessionStorage: blocked };
  saveOrderPass(5, 'x');
  saveGuestPass('x');
  assert.deepEqual(await getOrderHeaders(5), {});
});

test('nothing is sent while rendering on the server', async () => {
  delete globalThis.window;
  session = { access_token: 'abc' };
  assert.deepEqual(await getOrderHeaders(5), {});
});
