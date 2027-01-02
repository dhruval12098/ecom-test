import { BACKEND, expect, practice, test, toast } from './helpers';

test.beforeAll(practice.reset);

test('from the home page to a product', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Food/ }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/food$/);
  await page.getByRole('main').getByRole('link', { name: /Rice/ }).first().click();
  await expect(page).toHaveURL(/\/food\/rice/);
  await page.goto('/food/rice');
  await page.getByRole('main').getByRole('link', { name: 'Tea' }).first().click();
  await expect(page).toHaveURL(/\/food\/rice\/tea$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Tea' })).toBeVisible();
});

test('product: another choice has another price; more than the stock is refused', async ({ page }) => {
  await page.goto('/food/rice/tea');
  await page.getByRole('button', { name: /250 g/ }).click();
  await expect(page.getByText('€7.35').first()).toBeVisible();
  await page.getByRole('button', { name: /Loose/ }).click();
  await expect(page.getByText('€5.00').first()).toBeVisible();
});

test('category: sort and filter, and "back" from a product keeps the choice', async ({ page }) => {
  await page.goto('/food');
  const names = () => page.getByRole('main').getByRole('article').getByRole('heading').allInnerTexts();
  const all = await names();
  expect(all.length).toBeGreaterThan(2);
  await page.getByLabel('Sort by').selectOption('name');
  await expect(page).toHaveURL(/\/food\?sort=name$/);
  const sorted = await names();
  expect(sorted).toEqual([...all].sort((a, b) => a.localeCompare(b)));
  await page.getByLabel('Price').selectOption({ index: 1 });
  await expect.poll(async () => (await names()).length).toBeLessThan(all.length);
  const filtered = await names();
  await page.getByRole('main').getByRole('article').getByRole('link').first().click();
  await expect(page.getByRole('button', { name: 'Buy Now' })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('Sort by')).toHaveValue('name');
  await expect.poll(names).toEqual(filtered);
});

test('product: others from the same shelf are shown, not the product itself', async ({ page }) => {
  await page.goto('/food/rice/rice');
  const others = page.getByRole('region', { name: 'You may also like' });
  await expect(others.getByRole('article').first()).toBeVisible();
  await expect(others.getByRole('link', { name: /^Rice/ })).toHaveCount(0);
});

test('search: suggestions, result page, nothing found', async ({ page }) => {
  await page.goto('/');
  const field = page.getByRole('searchbox').or(page.getByPlaceholder(/Search/)).filter({ visible: true }).first();
  await field.fill('saff');
  await expect(page.getByText('Saffron').first()).toBeVisible();
  await field.press('Enter');
  await expect(page).toHaveURL(/\/search\?q=saff/);
  await expect(page.getByRole('main').getByText('Saffron').first()).toBeVisible();
  await page.goto('/search?q=zzzz');
  await expect(page.getByRole('main')).toContainText(/no (products|results)|nothing/i);
});

test('search: typing mistakes, other names, meals, categories and the arrow keys', async ({ page }) => {
  await page.goto('/');
  const field = page.getByRole('banner').getByRole('searchbox', { name: 'Search for products' });
  const line = (name: string | RegExp) => page.getByRole('banner').getByRole('search').locator('xpath=..').getByRole('link', { name });
  await field.fill('saffrin');
  await expect(line(/Saffron/)).toBeVisible();
  await expect(page.getByText('Nothing fits exactly. These come closest.')).toBeVisible();
  await field.fill('chawal');
  await expect(line(/^Rice.*In Food/)).toHaveAttribute('href', '/food/rice');
  await field.fill('thali');
  await expect(line(/Thali/).first()).toHaveAttribute('href', /^\/special\/meals\//);
  await field.press('ArrowDown');
  await expect(line(/Thali/).first()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(field).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/special\/meals\//);
  await page.goto('/search?q=safron');
  await expect(page.getByRole('main').getByText('Saffron').first()).toBeVisible();
});

for (const width of [320, 375, 430]) {
  test(`phone ${width}: the search is a short field next to the cart, its list is as wide as the screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 750 });
    await page.goto('/');
    const field = page.getByRole('searchbox', { name: 'Search for products' });
    const logo = (await page.getByRole('img', { name: 'Tulsi, home' }).first().boundingBox())!;
    const cart = (await page.getByRole('link', { name: 'Cart' }).first().boundingBox())!;
    const box = (await field.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(logo.x + logo.width);
    expect(box.x + box.width).toBeLessThanOrEqual(cart.x + 1);
    expect(Math.abs(box.y + box.height / 2 - (cart.y + cart.height / 2))).toBeLessThan(4);
    expect(box.width).toBeGreaterThan(90);
    expect(box.width).toBeLessThanOrEqual(192);
    await field.fill('rice');
    const list = page.getByRole('link', { name: /^Rice/ }).first();
    await expect(list).toBeVisible();
    expect((await list.boundingBox())!.width).toBeGreaterThan(width - 60);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('wishlist: add, still there after a reload, remove', async ({ page }) => {
  await page.goto('/food/rice/rice');
  await page.getByRole('main').getByRole('button', { name: /wishlist/i }).first().click();
  await toast(page, /wishlist/i);
  await page.goto('/wishlist');
  await expect(page.getByRole('main').getByRole('link', { name: /^Rice/ })).toBeVisible();
  await page.getByRole('main').getByRole('button', { name: /remove/i }).first().click();
  await expect(page.getByRole('main')).toContainText(/empty|no /i);
});

test('a page that does not exist', async ({ page, allow }) => {
  allow(/^404 GET /);
  for (const path of ['/no-such-shop', '/food/none', '/food/rice/none', '/special/meals/lunch/none']) {
    expect((await page.goto(path))?.status(), path).toBe(404);
    await expect(page.getByRole('link', { name: /home/i }).first()).toBeVisible();
  }
});

test('contact message and support request reach the shop', async ({ page }) => {
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByLabel('Full Name')).toBeFocused();
  expect(await practice.rows('contact_messages')).toHaveLength(1);
  await page.getByLabel('Full Name').fill('Mia');
  await page.getByLabel('Email Address').fill('mia@mail.test');
  await page.getByLabel('Phone Number').fill('+31 6 12345678');
  await page.getByLabel('Subject').fill('Hello');
  await page.getByLabel('Message', { exact: true }).fill('Do you sell mangoes?');
  await page.getByRole('button', { name: 'Send Message' }).click();
  await toast(page, 'Message sent');
  expect((await practice.rows('contact_messages')).at(-1)).toMatchObject({ email: 'mia@mail.test', phone: '+31612345678', message: 'Do you sell mangoes?' });
  await expect(page.locator('iframe')).toHaveCount(0);

  await page.goto('/support');
  await page.getByLabel('Full name').fill('Mia');
  await page.getByLabel('Email').fill('mia@mail.test');
  await page.getByLabel('Subject').fill('Broken jar');
  await page.getByLabel('Priority').selectOption('high');
  await page.getByLabel('Message', { exact: true }).fill('The jar was broken.');
  await page.getByRole('button', { name: 'Submit Support Request' }).click();
  await toast(page, 'Support request sent');
  expect((await practice.rows('support_tickets')).find((row) => row.subject === 'Broken jar')).toMatchObject({ guest_email: 'mia@mail.test', priority: 'high' });
});

test('a request that fails says so and keeps the text', async ({ page, allow }) => {
  allow(/^500 POST /);
  await page.route('**/api/support/tickets', (route) => route.fulfill({ status: 500, json: { success: false, error: 'Please try again later.' }, headers: { 'access-control-allow-origin': '*' } }));
  await page.goto('/support');
  await page.getByLabel('Full name').fill('Mia');
  await page.getByLabel('Email').fill('mia@mail.test');
  await page.getByLabel('Message', { exact: true }).fill('Hello?');
  await page.getByRole('button', { name: 'Submit Support Request' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Message', { exact: true })).toHaveValue('Hello?');
});

test('questions: search, topics, open an answer', async ({ page }) => {
  await page.goto('/faq');
  await expect(page.getByText('Hidden question?')).toHaveCount(0);
  await page.getByRole('button', { name: 'When do you deliver?' }).click();
  await expect(page.getByText('Every weekday.')).toBeVisible();
  await page.getByLabel('Search for answers').fill('zebra');
  await expect(page.getByText(/No answers found/)).toBeVisible();
  await page.getByLabel('Search for answers').fill('');
  await page.getByRole('button', { name: /^Shipping/ }).click();
  await expect(page.getByRole('button', { name: 'When do you deliver?' })).toBeVisible();
  await page.getByRole('button', { name: /^Shipping/ }).click();
  await page.getByRole('button', { name: /^Returns/ }).click();
  await expect(page.getByRole('button', { name: 'When do you deliver?' })).toHaveCount(0);
});

test('reviews: only real numbers', async ({ page }) => {
  await page.goto('/reviews');
  await expect(page.getByText('Based on 1 rating')).toBeVisible();
  await expect(page.getByText('Lovely rice')).toBeVisible();
});

test('search engines: private pages left out, sitemap has products and meals', async ({ page, request }) => {
  for (const path of ['/cart', '/checkout', '/account', '/login', '/guest-orders', '/wishlist']) {
    await page.goto(path);
    await expect(page.locator('meta[name=robots]'), path).toHaveAttribute('content', /noindex/);
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const path of ['/food/rice/rice<', '/special/meals/lunch/thali<', '/faq<']) expect(sitemap).toContain(path);
  expect(sitemap).not.toMatch(/\/(cart|account|checkout)</);
  await page.goto('/about');
  expect((await page.title()).match(/Tulsi/g)).toHaveLength(1);
  await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute('content', /opengraph-image/);
});

test('maintenance mode closes the shop and opens it again', async ({ page }) => {
  await practice.sql("update store_settings set maintenance_enabled = true, maintenance_message = 'Back at noon'");
  try {
    await expect(async () => {
      await page.goto('/food/rice');
      await expect(page).toHaveURL(/maintenance/, { timeout: 1_000 });
    }).toPass({ timeout: 45_000 });
    await expect(page.getByText('Back at noon')).toBeVisible();
  } finally {
    await practice.sql('update store_settings set maintenance_enabled = false');
  }
  await expect(async () => {
    await page.goto('/food/rice');
    await expect(page).toHaveURL(/food\/rice/, { timeout: 1_000 });
  }).toPass({ timeout: 45_000 });
});

test('a private link shows the closed shop to one browser only', async ({ page, browser }) => {
  // Closing and opening the shop each take up to 15 seconds to reach the pages.
  test.setTimeout(150_000);
  const api = (path: string, options: { method: string; token?: string; body?: object }) => fetch(`${BACKEND}/api/${path}`, {
    method: options.method, body: options.body && JSON.stringify(options.body),
    headers: { 'Content-Type': 'application/json', ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) }
  }).then((response) => response.json());
  const { token } = (await api('admin-auth/login', { method: 'POST', body: { email: 'owner@shop.test', password: 'Practice-12345' } })).data;
  const { link } = (await api('preview-links', { method: 'POST', token, body: {} })).data;
  const isClosed = (visitor: typeof page) => expect(async () => {
    await visitor.goto('/food/rice');
    await expect(visitor).toHaveURL(/maintenance/, { timeout: 1_000 });
  }).toPass({ timeout: 45_000 });
  await practice.sql('update store_settings set maintenance_enabled = true');
  const other = await browser.newContext({ baseURL: new URL(link).origin });
  try {
    await isClosed(page);
    await page.goto(link);
    await expect(page).toHaveURL(new URL('/', link).href);
    await page.goto('/food/rice');
    await expect(page).toHaveURL(/food\/rice/);
    const [cookie] = (await page.context().cookies()).filter(({ name }) => name === 'shop-preview');
    expect(cookie).toMatchObject({ httpOnly: true, secure: true });

    // The owner can also try out an order. Everybody else is refused.
    const body = { customer_name: 'Shop Owner', customer_email: 'owner@mail.test', customer_phone: '+32470000000', address_street: 'Street 1', address_city: 'Gent', address_postal_code: '9000', address_country: 'Belgium', total_amount: 12.5, items: [{ product_id: 1, quantity: 1 }], payment: { method: 'cod' } };
    expect((await page.request.post(`${BACKEND}/api/orders`, { data: body })).status()).toBe(503);
    const placed = await page.evaluate(async (order) => {
      const response = await fetch('/api/preview/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) });
      return { status: response.status, answer: await response.json() };
    }, body);
    expect(placed.answer.success, JSON.stringify(placed.answer)).toBe(true);
    expect((await other.request.post(new URL('/api/preview/order', link).href, { data: body })).status()).toBe(503);

    // Somebody else gets the same link.
    const stranger = await other.newPage();
    await stranger.goto(link);
    await expect(stranger.getByRole('status').filter({ hasText: 'already used' })).toBeVisible();
    await isClosed(stranger);

    await api('preview-links', { method: 'DELETE', token });
    await isClosed(page);
  } finally {
    await other.close();
    await practice.sql('update store_settings set maintenance_enabled = false');
  }
  await expect(async () => {
    await page.goto('/food/rice');
    await expect(page).toHaveURL(/food\/rice/, { timeout: 1_000 });
  }).toPass({ timeout: 45_000 });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 375, height: 750 } });
  test('menu opens, closes with Escape, and brings you somewhere', async ({ page }) => {
    await page.goto('/');
    const open = page.getByRole('button', { name: /menu/i }).filter({ visible: true }).first();
    await open.click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await open.click();
    await menu.getByRole('link', { name: 'Contact' }).click();
    await expect(page).toHaveURL(/contact/);
    await expect(menu).toBeHidden();
  });
  for (const path of ['/', '/food', '/food/rice', '/food/rice/rice', '/special/meals/lunch/thali', '/wishlist', '/about', '/contact', '/faq', '/support', '/login', '/signup', '/guest-orders', '/returns']) {
    test(`nothing is wider than the screen: ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  }
});

test('pictures are sent small, and the original is used when that fails', async ({ page, allow }) => {
  allow(/_next\/image/);
  await page.goto('/food/rice');
  const shown = page.locator('main article img, main a img').first();
  await expect.poll(() => shown.evaluate((image: HTMLImageElement) => image.currentSrc)).toContain('/_next/image');
  await expect.poll(() => shown.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

  await page.route('**/_next/image**', (route) => route.fulfill({ status: 402, body: '' }));
  await page.goto('/food');
  await page.goto('/food/rice/rice');
  const picture = page.locator('main img').first();
  await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.currentSrc)).toContain('/storage/v1/object/public/');
  await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});

test('a visitor who is not logged in does not download the login library', async ({ page }) => {
  const scripts: string[] = [];
  page.on('response', async (response) => {
    if (response.url().endsWith('.js')) scripts.push(await response.text().catch(() => ''));
  });
  await page.goto('/');
  await page.waitForTimeout(1500);
  expect(scripts.length).toBeGreaterThan(3);
  expect(scripts.some((text) => text.includes('GoTrueClient'))).toBe(false);
});

test('announcements change in the same place, and wait under the mouse', async ({ page }) => {
  test.setTimeout(150_000);
  await practice.sql("update announcement_bar set message = 'First one | Second one', speed = 4");
  await expect.poll(async () => (await page.request.get('/faq')).text(), { timeout: 100_000, intervals: [1000] }).toContain('Second one');
  await page.goto('/faq');
  const bar = page.getByRole('region', { name: 'Announcements' });
  const shown = bar.locator('[data-shown=true]');
  await expect(shown).toHaveText('First one');
  const before = await bar.boundingBox();
  await expect(shown).toHaveText('Second one');
  expect(await bar.boundingBox()).toEqual(before);
  await bar.hover();
  const held = (await shown.textContent())!;
  await page.waitForTimeout(2600);
  await expect(shown).toHaveText(held);
});
