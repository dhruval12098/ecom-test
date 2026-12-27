import assert from "node:assert/strict";
import { test } from "node:test";
import { clearOrderRequest, getOrderRequestId } from "../lib/orderRequest.ts";

const store = new Map();
globalThis.sessionStorage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value),
  removeItem: (key) => store.delete(key)
};

test("the same order keeps its number; a changed or finished order gets a new one", () => {
  const order = { items: [{ product_id: 1, quantity: 2 }] };
  const first = getOrderRequestId(order);
  assert.match(first, /^[0-9a-f-]{36}$/);
  assert.equal(getOrderRequestId({ items: [{ product_id: 1, quantity: 2 }] }), first);
  const changed = getOrderRequestId({ items: [{ product_id: 1, quantity: 3 }] });
  assert.notEqual(changed, first);
  clearOrderRequest();
  assert.notEqual(getOrderRequestId({ items: [{ product_id: 1, quantity: 3 }] }), changed);
});
