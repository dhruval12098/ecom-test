import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addLine, addLines, fromOrderItem, isSameLine, lineUrl, mostOf, readCart } from '../lib/cart.ts';
import { checkDelivery, checkPersonal, EMPTY_FORM, fromAddress, fromProfile, scheduleLines, toOrderDetails } from '../lib/checkout.ts';
import { arrange, rangesOf, relatedTo } from '../lib/catalog.ts';
import { countdown, mealWindow, pickupText, readMinutes } from '../lib/meal-window.ts';
import { parseConsent } from '../lib/consent-script.ts';
import { orderOutcome, statusLabel } from '../lib/orders.ts';
import { formatPhone, isValidPhone } from '../lib/phone.ts';

const rice = { id: 1, name: 'Rice', price: 10, imageUrl: '', inStock: true };
const meal = { ...rice, name: 'Thali', isSpecial: true };

test('adding: new line, more of it, up to the stock, then no further', () => {
  let { items, notice } = addLine([], { ...rice, stockQuantity: 3 }, 2);
  assert.deepEqual([items[0].quantity, notice.kind, notice.toCart], [2, 'success', true]);
  ({ items, notice } = addLine(items, { ...rice, stockQuantity: 3 }, 5));
  assert.deepEqual([items.length, items[0].quantity, notice.description], [1, 3, 'Only 3 available for this item.']);
  ({ items, notice } = addLine(items, { ...rice, stockQuantity: 3 }));
  assert.deepEqual([items[0].quantity, notice.kind], [3, 'info']);
});

test('adding: sold out and meals next to groceries are refused', () => {
  assert.equal(addLine([], { ...rice, inStock: false }).notice.kind, 'error');
  assert.equal(addLine([], { ...rice, stockQuantity: 0 }).items.length, 0);
  assert.match(addLine([{ ...rice, quantity: 1 }], meal).notice.title, /separately/);
});

test('a meal, a product and every choice are lines of their own', () => {
  assert.equal(isSameLine(rice, meal), false);
  assert.equal(isSameLine(rice, { ...rice, variantId: 2 }), false);
  assert.equal(isSameLine({ ...rice, variantId: null }, rice), true);
});

test('the lowest of stock and order limit counts', () => {
  assert.equal(mostOf({ stockQuantity: 9, bulkOrderLimit: 5 }).most, 5);
  assert.equal(mostOf({ stockQuantity: 2, bulkOrderLimit: 5 }).most, 2);
  assert.equal(mostOf({}).most, Infinity);
});

test('an old order goes back into the cart; what does not fit is named', () => {
  const line = fromOrderItem({ product_id: '1', product_type: 'special', product_name: 'Thali', unit_price: '14.5', quantity: '2', variant_id: null });
  assert.deepEqual([line.id, line.isSpecial, line.price, line.quantity, line.variantId], [1, true, 14.5, 2, null]);
  const { items, left } = addLines([], [line, { ...rice, quantity: 1 }]);
  assert.deepEqual([items.length, left], [1, ['Rice']]);
});

test('page of a cart line', () => {
  assert.equal(lineUrl({ ...rice, quantity: 1 }), null);
  assert.equal(lineUrl({ ...rice, quantity: 1, category: 'food', subcategory: 'rice', slug: 'rice' }), '/food/rice/rice');
  assert.equal(lineUrl({ ...meal, quantity: 1, category: 'meals', subcategory: 'lunch', slug: 'thali' }), '/special/meals/lunch/thali');
});

test('a damaged saved cart is repaired or ignored', () => {
  for (const saved of [null, 'x', '{}', '[null, {"name":"no id"}]']) assert.deepEqual(readCart(saved), []);
  assert.deepEqual([readCart('[{"id":"4","quantity":"-2","price":"x"}]')[0]].map(({ id, quantity, price }) => [id, quantity, price]), [[4, 1, 0]]);
});

test('phone numbers', () => {
  for (const [typed, shown] of [
    ['0470123456', '+32 470 12 34 56'], ['+32 0470 12 34 56', '+32 470 12 34 56'], ['32470123456', '+32 470 12 34 56'], ['0032470123456', '+32 470 12 34 56'],
    ['092345678', '+32 9 234 56 78'], ['+31 6 12345678', '+31612345678'], ['+91 98765 43210', '+919876543210']
  ]) {
    assert.equal(isValidPhone(typed), true, typed);
    assert.equal(formatPhone(typed), shown);
    assert.equal(formatPhone(shown), shown);
  }
  for (const typed of ['', '12', 'abc', '047012345678', '+1', '+0123456789']) assert.equal(isValidPhone(typed), false, typed);
  assert.equal(formatPhone('+32 4'), '+32 4');
});

const complete = { ...EMPTY_FORM, firstName: 'A', lastName: 'B', email: 'a@b.be', phone: '0470123456', street: 'S', postalCode: '9000', city: 'Gent', termsAccepted: true };

test('checkout form: what is missing', () => {
  assert.deepEqual([checkPersonal(complete), checkDelivery(complete, false)], [{}, {}]);
  assert.deepEqual(Object.keys(checkPersonal(EMPTY_FORM)).sort(), ['email', 'firstName', 'lastName', 'phone']);
  assert.deepEqual(Object.keys(checkDelivery({ ...EMPTY_FORM, street: '  ' }, false)).sort(), ['city', 'postalCode', 'street', 'termsAccepted']);
  assert.deepEqual(checkDelivery({ ...EMPTY_FORM, termsAccepted: true }, true), {});
});

test('checkout form: order details', () => {
  const details = toOrderDetails({ ...complete, company: 'X', deliveryNotes: ' ' }, { isPickup: false });
  assert.deepEqual([details.customer_name, details.company_name, details.delivery_notes, details.address_postal_code], ['A B', null, null, '9000']);
  assert.equal(toOrderDetails({ ...complete, company: 'X', hasBusiness: true }, { isPickup: false }).company_name, 'X');
  const pickup = toOrderDetails(complete, { isPickup: true, shopAddress: 'Shop 1' });
  assert.deepEqual([pickup.address_street, 'address_city' in pickup], ['Shop 1', false]);
});

test('saved details never go over what was typed; a chosen address does', () => {
  assert.equal(fromProfile({ full_name: 'Zed Y', email: 'z@y.be' }, { ...EMPTY_FORM, firstName: 'Typed' }).firstName, 'Typed');
  const form = fromAddress({ full_name: 'Zed van Y', phone: '1', street: 'N', city: 'C', postal_code: '1', country: 'Belgium' }, complete);
  assert.deepEqual([form.firstName, form.lastName, form.street, form.email], ['Zed', 'van Y', 'N', 'a@b.be']);
});

test('delivery times', () => {
  assert.deepEqual(scheduleLines(null), []);
  assert.deepEqual(
    scheduleLines({ delivery_schedule_enabled: true, order_accept_days: ['Mon'], delivery_time_blocks: { from: { hour: 9, minute: 0, meridiem: 'AM' }, to: { hour: 5, minute: 30, meridiem: 'PM' } } }),
    ['Order acceptance: Mon', 'Delivery days: Mon', 'Delivery window: 09:00 AM - 05:30 PM']
  );
});

test('where an order stands', () => {
  const order = (status, method, payment) => orderOutcome({ status, payments: [{ method, status: payment }] });
  assert.equal(order('pending', 'worldline', 'Pending'), 'unpaid');
  assert.equal(order('pending', 'worldline', 'Failed'), 'unpaid');
  assert.equal(order('pending', 'worldline', 'Paid'), 'done');
  assert.equal(order('pending', 'cod', 'Pending'), 'done');
  assert.equal(order('Cancelled', 'cod', 'Pending'), 'cancelled');
  assert.equal(orderOutcome({ status: 'pending', payment_method: 'worldline', payment_status: 'pending' }), 'unpaid');
  assert.equal(statusLabel('out_for_delivery'), 'Out for Delivery');
});

test('meals: open exactly when the server takes the order, on the shop clock', () => {
  const meal = { preorder_only: true, order_start_date: '2026-07-01', order_end_date: '2026-07-03', cutoff_time: '17:00:00' };
  const at = (moment, extra) => mealWindow({ ...meal, ...extra }, new Date(moment)).state;
  assert.equal(at('2026-06-30T21:59:59Z'), 'soon');
  assert.equal(at('2026-06-30T22:00:00Z'), 'open');
  assert.equal(at('2026-07-03T15:00:59Z'), 'open');
  assert.equal(at('2026-07-03T15:01:00Z'), 'closed');
  assert.equal(at('2026-07-03T21:59:59Z', { preorder_only: false }), 'open');
  assert.equal(at('2026-07-03T22:00:00Z', { preorder_only: false }), 'closed');
  assert.equal(at('2026-07-02T10:00:00Z', { available_days: ['Friday'] }), 'wrong-day');
  assert.equal(at('2026-07-02T10:00:00Z', { available_days: ['Thursday'] }), 'open');
  assert.equal(mealWindow({}, new Date()).state, 'open');
});

test('meals: pickup and countdown texts', () => {
  assert.equal(pickupText({ order_end_date: '2026-12-31', pickup_time: '5:30 PM' }), 'Pickup: 1 Jan 2027 after 17:30');
  assert.equal(pickupText({}), null);
  assert.equal(countdown(new Date(90_061_000), new Date(0)), '1d 1h 1m 1s left');
  assert.deepEqual(['12 AM', '12:15 pm', '9:05', 'soon'].map(readMinutes), [0, 735, 545, null]);
});

test('cookie choice: kept half a year, asked again when damaged or old', () => {
  const saved = JSON.stringify({ external: true, version: 1, at: 0 });
  assert.deepEqual(parseConsent(saved, 1000), { external: true });
  assert.equal(parseConsent(saved, 181 * 86_400_000), null);
  for (const text of [null, 'x', '{}', '{"version":0,"at":0}']) assert.equal(parseConsent(text, 1), null);
});

test('lists: sort, price, stock; and products from the same shelf first', () => {
  const make = (id, name, price, more = {}) => ({ id, name, price, inStock: true, variants: [], ...more });
  const list = [make(1, 'Rice', 10), make(2, 'Dal', 2), make(3, 'Tea', 1, { inStock: false }), make(4, 'Atta', 9, { variants: [{ id: 7, price: 4, stockQuantity: 3 }] })];
  const ids = (choice) => arrange(list, { sort: '', price: '', onlyInStock: false, ...choice }).map(({ id }) => id);
  assert.deepEqual(ids({}), [1, 2, 3, 4]);
  assert.deepEqual(ids({ sort: 'price-up' }), [3, 2, 4, 1]);
  assert.deepEqual(ids({ sort: 'price-down' }), [1, 4, 2, 3]);
  assert.deepEqual(ids({ sort: 'name' }), [4, 2, 1, 3]);
  assert.deepEqual(ids({ onlyInStock: true }), [1, 2, 4]);
  assert.deepEqual(ids({ price: '2-5' }), [2, 4]);
  assert.deepEqual(ids({ price: 'nonsense', sort: 'nonsense' }), [1, 2, 3, 4]);
  assert.deepEqual(list.map(({ id }) => id), [1, 2, 3, 4]);
  assert.deepEqual(rangesOf(list).map(({ value }) => value), ['0-2', '2-5', '10-']);
  const shelf = { slug: 'b', products: [list[3], list[2]] };
  const category = { subcategories: [{ slug: 'a', products: [list[0], list[1]] }, shelf] };
  assert.deepEqual(relatedTo(list[3], category, shelf).map(({ id }) => id), [1, 2]);
});
