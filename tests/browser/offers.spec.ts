import type { Page } from '@playwright/test';
import { expect, fillCart, practice, test } from './helpers';

test.beforeAll(async () => {
  await practice.reset();
  await practice.sql(`
    insert into coupons (id, code, discount_type, discount_value, is_personal, valid_days, min_subtotal, first_order_only, uses_per_email, for_meals, for_deals)
      values (50, 'WELCOME', 'percentage', 5, true, 30, 20, true, 1, false, false);
    insert into welcome_offer (id, is_active, coupon_id, title, message) values (1, true, 50, 'Welcome to our shop', 'Nice to see you.');`);
});

/** Pages are kept for half a minute, so a change in the admin is not there at once. */
const openWith = async (page: Page, path: string, text: string) => {
  await expect.poll(async () => (await page.request.get(path)).text(), { timeout: 100_000, intervals: [1000] }).toContain(text);
  await page.goto(path);
};
const popup = (page: Page) => page.getByRole('dialog', { name: 'Welcome to our shop' });
const codeOf = async (email: string) => (await practice.rows('coupon_codes')).find((row) => row.email === email)?.code;

test('Tulsi Deals is in the menu and has only the products with a discount', async ({ page }) => {
  test.setTimeout(150_000);
  await openWith(page, '/faq', 'Tulsi Deals');
  await page.getByRole('navigation', { name: 'Categories' }).getByRole('link', { name: /Tulsi Deals/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Tulsi Deals/ })).toBeVisible();
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(1);
  await page.getByRole('main').getByRole('link', { name: /^Rice/ }).click();
  await expect(page).toHaveURL(/\/food\/rice\/rice$/);
});

test('a size with a discount is shown and opened as that size, and leaves when the discount ends', async ({ page }) => {
  test.setTimeout(250_000);
  await practice.sql('update product_variants set original_price = 9 where id = 1');
  await openWith(page, '/tulsi-deals', 'variant=1');
  const card = page.getByRole('main').getByRole('article').filter({ hasText: 'Tea' });
  await expect(card).toContainText('Tea - 250 g');
  await expect(card).toContainText('€7.35');
  await card.getByRole('link').click();
  await expect(page.getByRole('button', { name: '250 g' })).toHaveAttribute('aria-pressed', 'true');
  await practice.sql('update product_variants set original_price = null where id = 1');
  await expect.poll(async () => (await page.request.get('/tulsi-deals')).text(), { timeout: 100_000, intervals: [1000] }).not.toContain('variant=1');
});

test('the welcome pop-up: a code by email, once, and it stays away afterwards', async ({ page }) => {
  test.setTimeout(150_000);
  await openWith(page, '/faq', 'Welcome to our shop');
  await expect(popup(page)).toBeVisible();
  await expect(popup(page)).toContainText('5% off');
  await expect(popup(page)).toContainText('Not for Tulsi Deals products');
  await popup(page).getByRole('button', { name: 'Email me my code' }).click();
  await expect(popup(page).getByLabel('Your email address')).toBeFocused();
  await popup(page).getByLabel('Your email address').fill('guest@mail.test');
  await popup(page).getByRole('button', { name: 'Email me my code' }).click();
  await expect(popup(page)).toContainText('Check your email');
  const code = await codeOf('guest@mail.test');
  const mail = (await practice.mails()).find(({ to }) => to === 'guest@mail.test')!;
  expect(mail.html).toContain(code);
  await popup(page).getByRole('button', { name: 'Continue shopping' }).click();
  await page.goto('/about');
  await page.waitForTimeout(5000);
  await expect(popup(page)).toHaveCount(0);

  // The link in the email: a click is needed, and then the address is gone.
  await page.goto(mail.html.match(/\/newsletter#[0-9a-f-]+/)![0]);
  expect(await practice.rows('newsletter_subscribers')).toHaveLength(1);
  await page.getByRole('button', { name: 'Stop the emails' }).click();
  await expect(page.getByRole('status')).toContainText('no more news');
  expect(await practice.rows('newsletter_subscribers')).toHaveLength(0);
});

test('closing the pop-up keeps it away, and it never shows at the checkout', async ({ page }) => {
  await fillCart(page, [{ id: 1, name: 'Rice', price: 10 }]);
  await page.goto('/checkout');
  await page.waitForTimeout(5000);
  await expect(popup(page)).toHaveCount(0);
  await page.goto('/faq');
  await expect(popup(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(5000);
  await expect(popup(page)).toHaveCount(0);
});

test('the checkout explains what the code is not for, and refuses it for someone else', async ({ page }) => {
  await practice.sql("insert into coupon_codes (coupon_id, code, email, source, expires_at) values (50, 'WELCOME-TESTCODE', 'nina@mail.test', 'newsletter', now() + interval '1 day')");
  await fillCart(page, [{ id: 1, name: 'Rice', price: 10 }, { id: 4, name: 'Big bag', price: 30 }]);
  const toReview = async (email: string) => {
    await page.goto('/checkout');
    for (const [label, value] of [['First Name', 'Nina'], ['Last Name', 'Guest'], ['Email Address', email], ['Phone Number', '0470123456']]) await page.getByLabel(label).fill(value);
    await page.getByRole('button', { name: /Continue to Delivery/ }).click();
    for (const [label, value] of [['Street Name', 'Korenmarkt'], ['House/Building Number', '5'], ['Postal/ZIP Code', '9000'], ['City', 'Gent']]) await page.getByLabel(label).fill(value);
    await page.getByLabel(/I accept the/).check();
    await page.getByRole('button', { name: /Continue to Review/ }).click();
    await page.getByLabel('Coupon code').fill('welcome-testcode');
    await page.getByRole('button', { name: 'Apply' }).click();
  };
  await toReview('other@mail.test');
  await expect(page.getByText(/belongs to another email address/)).toBeVisible();
  await toReview('nina@mail.test');
  await expect(page.getByText('-€1.50')).toBeVisible();
  await expect(page.getByTestId('coupon-note')).toHaveText('Tulsi Deals products are not included in this code.');
  await page.getByRole('button', { name: /Continue to Payment/ }).click();
  await page.getByLabel(/Cash on Delivery/).check();
  await page.getByRole('button', { name: 'Place Order' }).click();
  await expect(page.getByRole('heading', { name: 'Order Confirmed!' })).toBeVisible();
  const order = (await practice.rows('orders')).find((row) => row.customer_email === 'nina@mail.test')!;
  expect([Number(order.discount_amount), order.coupon_code]).toEqual([1.5, 'WELCOME-TESTCODE']);
});

test('a new account gets a code; the newsletter is a separate choice', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Name').fill('New Person');
  await page.getByLabel('Email', { exact: true }).fill('fresh@mail.test');
  await page.getByLabel('Phone').fill('0470998877');
  await page.getByLabel('Password', { exact: true }).fill('Shopper-456');
  await page.getByLabel(/I agree/).check();
  await expect(page.getByLabel(/Email me news/)).not.toBeChecked();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/account/);
  await expect.poll(() => codeOf('fresh@mail.test')).toMatch(/^WELCOME-/);
  expect((await practice.rows('newsletter_subscribers')).filter((row) => row.email === 'fresh@mail.test')).toHaveLength(0);
});
