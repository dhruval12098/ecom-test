import type { Page } from '@playwright/test';
import { expect, fillCart, logIn, practice, test, toast } from './helpers';

const RICE = { id: 1, name: 'Rice', price: 10, category: 'food', subcategory: 'rice', slug: 'rice' };
const THALI = { id: 1, name: 'Thali', price: 14.5, isSpecial: true };
test.beforeEach(practice.reset);

const next = (page: Page, name: RegExp) => page.getByRole('button', { name }).click();
const fillPersonal = async (page: Page, { email = 'guest@mail.test', phone = '0470123456' } = {}) => {
  await page.getByLabel('First Name').fill('Nina');
  await page.getByLabel('Last Name').fill('Guest');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Phone Number').fill(phone);
  await next(page, /Continue to (Delivery|Pickup)/);
};
const fillAddress = async (page: Page, { postalCode = '9000', city = 'Gent' } = {}) => {
  await page.getByLabel('Street Name').fill('Korenmarkt');
  await page.getByLabel('House/Building Number').fill('5');
  await page.getByLabel('Postal/ZIP Code').fill(postalCode);
  await page.getByLabel('City').fill(city);
};
const accept = async (page: Page) => {
  await page.getByLabel(/I accept the/).check();
  await next(page, /Continue to Review/);
};
/** From the first field to the payment step. */
const toPayment = async (page: Page) => {
  await page.goto('/checkout');
  await fillPersonal(page);
  await fillAddress(page);
  await accept(page);
  await page.getByRole('heading', { name: 'Review Your Order' }).waitFor();
  await next(page, /Continue to Payment/);
  await page.getByLabel(/Cash on Delivery/).waitFor();
};
const lastOrder = async () => (await practice.rows('orders')).sort((a, b) => b.id - a.id)[0];
const cartOf = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('cart') || '[]'));
const stockOf = async (id: number) => (await practice.row('products', id))!.stock_quantity;

test('from the shop to a cash order', async ({ page }) => {
  await page.goto('/food/rice/rice');
  await page.getByRole('button', { name: /Add to cart/i }).first().click();
  await toast(page, /added to cart/i);
  await page.locator('[data-sonner-toast]').getByRole('button', { name: 'View Cart' }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText('1 item in your cart')).toBeVisible();

  await page.getByRole('button', { name: 'Increase quantity of Rice' }).filter({ visible: true }).click();
  await expect(page.getByText('2 items in your cart')).toBeVisible();
  const summary = page.getByRole('complementary', { name: 'Order summary' });
  await expect(summary.getByRole('button', { name: 'Validate delivery to continue' })).toBeDisabled();
  await summary.getByLabel(/Check delivery/).fill('9000');
  await summary.getByRole('button', { name: 'Check' }).click();
  await expect(summary.getByText('Free shipping above €25.00 for your area.')).toBeVisible();
  await expect(summary.getByText('Add €5.00 more for free shipping')).toBeVisible();
  await expect(summary.getByTestId('total')).toHaveText('€22.50');
  // VAT is inside the price: shown below the total, never added to it.
  await expect(summary.getByTestId('included-vat')).toHaveText('Including €1.13 VAT (6%)');
  await summary.getByRole('link', { name: 'Proceed to Checkout' }).click();

  await fillPersonal(page);
  await fillAddress(page);
  await page.getByLabel(/Add business details/).check();
  await page.getByLabel('Company Name').fill('Tea bv');
  await page.getByLabel('VAT/Tax ID Number').fill('BE0123456789');
  await page.getByLabel(/Delivery Instructions/).fill('Ring twice');
  await page.getByLabel(/marketing/).check();
  await accept(page);
  await expect(page.getByText('Korenmarkt 5, 9000 Gent, Belgium')).toBeVisible();
  await expect(page.getByText('Instructions: Ring twice')).toBeVisible();
  await expect(page.getByTestId('total')).toHaveText('€22.50');
  await next(page, /Continue to Payment/);
  await page.getByLabel(/Cash on Delivery/).check();
  await page.getByRole('button', { name: 'Place Order' }).dblclick();
  await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();

  const orders = (await practice.rows('orders')).filter((order) => order.customer_email === 'guest@mail.test');
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({
    customer_name: 'Nina Guest', customer_phone: '+32 470 12 34 56', address_street: 'Korenmarkt', address_house: '5',
    company_name: 'Tea bv', vat_number: 'BE0123456789', delivery_notes: 'Ring twice', marketing_consent: true, status: 'Pending'
  });
  expect(Number(orders[0].total_amount)).toBe(22.5);
  await expect(page.getByTestId('order-number')).toHaveText(orders[0].order_code);
  expect(await cartOf(page)).toEqual([]);

  // A guest can look at the order that was just placed.
  await page.getByRole('link', { name: 'View Order Status' }).click();
  await expect(page.getByRole('heading', { name: `Order #${orders[0].order_code}` })).toBeVisible();
  await expect(page.getByText('Cash on Delivery')).toBeVisible();
});

test('the form tells what is missing or wrong, next to the field', async ({ page }) => {
  await fillCart(page, [RICE]);
  await page.goto('/checkout');
  await next(page, /Continue to Delivery/);
  await toast(page, 'Enter your first name.');
  await expect(page.getByLabel('First Name')).toBeFocused();
  await expect(page.getByLabel('First Name')).toHaveAccessibleDescription('Enter your first name.');
  await fillPersonal(page, { email: 'nope', phone: '12' });
  await expect(page.getByLabel('Email Address')).toHaveAccessibleDescription(/valid email/);
  await expect(page.getByLabel('Phone Number')).toHaveAccessibleDescription(/valid phone/);
  await fillPersonal(page, { phone: '+31 6 12345678' });
  await next(page, /Continue to Review/);
  await toast(page, 'Enter your street.');
  await fillAddress(page);
  await next(page, /Continue to Review/);
  await expect(page.getByLabel(/I accept the/)).toBeFocused();
  // Going back keeps everything.
  await next(page, /Back to Personal/);
  await expect(page.getByLabel('Phone Number')).toHaveValue('+31612345678');
});

test('an address outside the area and an order below the minimum stop at the address', async ({ page }) => {
  await fillCart(page, [{ id: 3, name: 'Tea', price: 3 }]);
  await page.goto('/checkout');
  await fillPersonal(page);
  await fillAddress(page, { postalCode: '1000', city: 'Brussel' });
  await accept(page);
  await toast(page, 'Delivery is not available in your area.');
  await expect(page.getByText('Delivery Unavailable')).toBeVisible();
  await fillAddress(page);
  await expect(page.getByText(/Minimum order for your area is €5.00. Add €2.00 more/)).toBeVisible();
  await next(page, /Continue to Review/);
  await toast(page, 'Minimum order amount not met');
  await expect(page.getByRole('heading', { name: 'Delivery Details' })).toBeVisible();
});

test('coupon: wrong, right, removed; and used once', async ({ page }) => {
  await fillCart(page, [{ ...RICE, quantity: 2 }]);
  await page.goto('/checkout');
  await fillPersonal(page);
  await fillAddress(page);
  await accept(page);
  const code = page.getByLabel('Coupon code');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByText('Enter a coupon code.')).toBeVisible();
  for (const [typed, answer] of [['nope', 'Coupon not found'], ['old', 'Coupon expired'], ['off', 'Coupon is not active']]) {
    await code.fill(typed);
    await page.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByText(answer)).toBeVisible();
  }
  await code.fill('ten');
  await code.press('Enter');
  await expect(page.getByText('Applied: TEN')).toBeVisible();
  await expect(page.getByTestId('total')).toHaveText('€20.50');
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByTestId('total')).toHaveText('€22.50');
  await code.fill('TEN');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByTestId('total')).toHaveText('€20.50');
  await next(page, /Continue to Payment/);
  await page.getByLabel(/Cash on Delivery/).check();
  await next(page, /Place Order/);
  await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();
  expect((await practice.row('coupons', 1))!.used_count).toBe(1);
  expect(Number((await lastOrder()).total_amount)).toBe(20.5);
});

test('card: paid', async ({ page }) => {
  await fillCart(page, [{ ...RICE, quantity: 2 }]);
  const before = await stockOf(1);
  await toPayment(page);
  await next(page, /Place Order/);
  await page.getByRole('button', { name: 'pay' }).click();
  await expect(page.getByRole('heading', { name: 'Order Confirmed' })).toBeVisible();
  const order = await lastOrder();
  expect(order.status.toLowerCase()).toBe('confirmed');
  expect(await stockOf(1)).toBe(before - 2);
  expect(await cartOf(page)).toEqual([]);

  const review = page.getByRole('dialog', { name: 'Rate Your Purchase' });
  await review.getByRole('button', { name: '4 stars' }).click();
  await review.getByLabel('Your review').fill('Tasty');
  await review.getByRole('button', { name: 'Submit Review' }).click();
  await expect(review.getByText('Review submitted. Thank you!')).toBeVisible();
  expect((await practice.rows('product_reviews')).find((row) => row.order_id === order.id)).toMatchObject({ rating: 4, review_text: 'Tasty' });
  await review.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('link', { name: 'View Order' }).click();
  await expect(page.getByText('Status: Paid')).toBeVisible();
});

test('card: declined orders nothing and keeps the cart; the second try works', async ({ page }) => {
  await fillCart(page, [{ ...RICE, quantity: 2 }]);
  const before = await stockOf(1);
  await toPayment(page);
  await next(page, /Place Order/);
  await page.getByRole('button', { name: 'decline' }).click();
  await expect(page.getByRole('heading', { name: 'Payment Failed' })).toBeVisible();
  expect(await stockOf(1)).toBe(before);
  const declined = await lastOrder();
  await page.getByRole('link', { name: 'Back to Cart' }).click();
  await expect(page.getByText('2 items in your cart')).toBeVisible();

  await toPayment(page);
  await next(page, /Place Order/);
  await page.getByRole('button', { name: 'pay' }).click();
  await expect(page.getByRole('heading', { name: 'Order Confirmed' })).toBeVisible();
  expect((await lastOrder()).id).not.toBe(declined.id);
  expect((await practice.row('orders', declined.id))?.status.toLowerCase()).toBe('cancelled');
  expect(await stockOf(1)).toBe(before - 2);
  expect(await cartOf(page)).toEqual([]);
});

test('card: "back" on the bank page shows the order to finish, not a new one', async ({ page }) => {
  await fillCart(page, [RICE]);
  await toPayment(page);
  await next(page, /Place Order/);
  await page.getByRole('heading', { name: 'Test bank' }).waitFor();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Finish your payment' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pay now' })).toBeEnabled();
});

test('card: cancelled order says so and the things stay in the cart', async ({ page }) => {
  await fillCart(page, [{ ...RICE, quantity: 2 }]);
  await toPayment(page);
  await next(page, /Place Order/);
  await page.getByRole('heading', { name: 'Test bank' }).waitFor();
  const order = await lastOrder();
  await practice.sql(`update orders set status = 'cancelled' where id = ${order.id}`);
  await page.goto(`/checkout/confirmation?orderId=${order.id}`);
  await expect(page.getByRole('heading', { name: 'Order Cancelled' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to Cart' }).click();
  await expect(page.getByText('2 items in your cart')).toBeVisible();
});

test('a price that changed in the meantime is never charged silently', async ({ page, allow }) => {
  allow(/^4\d\d POST .*\/api\/orders$/);
  await fillCart(page, [{ ...RICE, quantity: 2 }]);
  await toPayment(page);
  await practice.sql('update products set price = 12 where id = 1');
  const count = (await practice.rows('orders')).length;
  await page.getByLabel(/Cash on Delivery/).check();
  await next(page, /Place Order/);
  await toast(page, 'Failed to place order');
  expect(await practice.rows('orders')).toHaveLength(count);
  await expect(page.getByTestId('total')).toHaveText('€26.50');
  await next(page, /Place Order/);
  await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();
  expect(Number((await lastOrder()).total_amount)).toBe(26.5);
});

test('sold out while ordering', async ({ page }) => {
  await fillCart(page, [{ ...RICE, quantity: 2 }]);
  await page.goto('/checkout');
  await fillPersonal(page);
  await fillAddress(page);
  await practice.sql('update products set stock_quantity = 1 where id = 1');
  await accept(page);
  await toast(page, 'Only 1 of Rice available.');
  await page.goto('/cart');
  await expect(page.getByText('Only 1 of Rice available.').filter({ visible: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Decrease quantity of Rice' }).filter({ visible: true }).click();
  await expect(page.getByText('Please correct the marked items')).toHaveCount(0);
});

test('cart: more than the stock, remove, sold out, out of area', async ({ page }) => {
  await fillCart(page, [{ ...RICE, quantity: 9 }, { id: 7, name: 'Off', price: 3 }]);
  await page.goto('/cart');
  await expect(page.getByText('Out of Stock').filter({ visible: true })).toBeVisible();
  const more = page.getByRole('button', { name: 'Increase quantity of Rice' }).filter({ visible: true });
  // More than the shop has: the next press brings it back to what there is.
  await expect(page.getByText(/Only \d+ of Rice available/).filter({ visible: true }).first()).toBeVisible();
  await more.click();
  await toast(page, 'Maximum reached');
  await expect(page.getByText(/Only \d+ of Rice available/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove Off' }).filter({ visible: true }).click();
  await toast(page, 'Off removed from cart');
  await expect(page.getByText('Out of Stock')).toHaveCount(0);
  await page.getByLabel(/Check delivery/).fill('12');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Please enter a valid postal code.')).toBeVisible();
  await page.getByLabel(/Check delivery/).fill('1000');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Delivery not available for this postal code.')).toBeVisible();
  await page.getByRole('button', { name: 'Remove Rice' }).filter({ visible: true }).click();
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
});

test('meals: pick up, no delivery costs, never with groceries', async ({ page }) => {
  await fillCart(page, [THALI, RICE]);
  await page.goto('/cart');
  await expect(page.getByRole('button', { name: 'Meals must be ordered separately' })).toBeDisabled();
  await page.getByRole('button', { name: 'Remove Rice' }).filter({ visible: true }).click();
  await expect(page.getByText('Pickup-only order')).toBeVisible();
  await page.getByRole('link', { name: 'Proceed to Checkout' }).click();
  await fillPersonal(page);
  await expect(page.getByText('Practice Shop, Test Street 1, 9000 Gent')).toBeVisible();
  await expect(page.getByLabel('Street Name')).toHaveCount(0);
  await accept(page);
  await next(page, /Continue to Payment/);
  await expect(page.getByTestId('total')).toHaveText('€14.50');
  await page.getByLabel(/Cash on Delivery/).check();
  await next(page, /Place Order/);
  await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();
  expect(Number((await lastOrder()).shipping_fee)).toBe(0);
});

test('the order and its total stand next to every step', async ({ page }) => {
  await fillCart(page, [{ ...RICE, quantity: 2 }]);
  await page.goto('/checkout');
  const side = page.getByRole('complementary', { name: 'Order summary' });
  await expect(side.getByText('Rice')).toBeVisible();
  await expect(side.getByText('Qty 2')).toBeVisible();
  await expect(side.getByText(/Shipping is added/)).toBeVisible();
  await fillPersonal(page);
  await fillAddress(page);
  await expect(side.getByTestId('total')).toHaveText('€22.50');
  await expect(side.getByText(/Shipping is added/)).toHaveCount(0);
  await accept(page);
  await next(page, /Continue to Payment/);
  await expect(side.getByTestId('total')).toHaveText('€22.50');
  await expect(page.getByTestId('total')).toHaveCount(1);
});

test('buy now: only that product, and the cart stays as it is', async ({ page }) => {
  await fillCart(page, [{ id: 3, name: 'Tea', price: 3 }]);
  await page.goto('/food/rice/rice');
  await page.getByRole('button', { name: /Buy now/i }).first().click();
  await expect(page).toHaveURL(/checkout\?mode=buynow/);
  await fillPersonal(page);
  await fillAddress(page);
  await accept(page);
  await expect(page.getByRole('cell', { name: /Rice/ })).toBeVisible();
  await expect(page.getByRole('cell', { name: /Tea/ })).toHaveCount(0);
  await next(page, /Continue to Payment/);
  await page.getByLabel(/Cash on Delivery/).check();
  await next(page, /Place Order/);
  await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();
  expect(await cartOf(page)).toHaveLength(1);
});

test('customer: the saved address is filled in, a new one can be saved', async ({ page }) => {
  await logIn(page);
  await fillCart(page, [RICE]);
  await page.goto('/checkout');
  await expect(page.getByLabel('Email Address')).toHaveValue('asha@mail.test');
  await fillPersonal(page, { email: 'asha@mail.test' });
  await fillAddress(page);
  await page.getByLabel('Save this address for future orders').check();
  await accept(page);
  await next(page, /Continue to Payment/);
  await page.getByLabel(/Cash on Delivery/).check();
  await next(page, /Place Order/);
  await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();
  expect((await practice.rows('customer_addresses'))[0]).toMatchObject({ street: 'Korenmarkt', city: 'Gent' });
  const order = await lastOrder();
  expect(order.customer_id).toBeTruthy();

  await page.evaluate(() => localStorage.setItem('cart', JSON.stringify([{ id: 1, name: 'Rice', price: 10, quantity: 1 }])));
  await page.goto('/checkout');
  await expect(page.getByLabel('Last Name')).toHaveValue('Guest');
  await next(page, /Continue to Delivery/);
  await expect(page.getByRole('button', { name: /Korenmarkt/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Street Name')).toHaveCount(0);
  await page.getByRole('button', { name: 'Edit Selected' }).click();
  await expect(page.getByLabel('Street Name')).toHaveValue('Korenmarkt');
  await page.getByRole('button', { name: 'Add New Address' }).click();
  await expect(page.getByLabel('Street Name')).toHaveValue('');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 750 } });
  test('cart summary, all five steps, nothing wider than the screen', async ({ page }) => {
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await fillCart(page, [{ ...RICE, quantity: 2 }]);
    await page.goto('/cart');
    await fits();
    await page.getByRole('button', { name: 'View Summary' }).click();
    const summary = page.getByRole('dialog', { name: 'Order summary' });
    await summary.getByLabel(/Check delivery/).fill('9000');
    await summary.getByRole('button', { name: 'Check' }).click();
    await summary.getByRole('button', { name: 'Close summary' }).click();
    await expect(summary).toHaveCount(0);
    await page.getByRole('button', { name: 'View Summary' }).click();
    await summary.getByRole('link', { name: 'Proceed to Checkout' }).click();
    await expect(page).toHaveURL(/checkout/);
    await fits();
    await fillPersonal(page);
    await fits();
    await fillAddress(page);
    await accept(page);
    await fits();
    await next(page, /Continue to Summary/);
    await expect(page.getByTestId('total')).toHaveText('€22.50');
    await fits();
    await next(page, /Continue to Payment/);
    await page.getByLabel(/Cash on Delivery/).check();
    await next(page, /Place Order/);
    await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();
    await fits();
  });
});
