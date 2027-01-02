import type { Page } from '@playwright/test';
import { BACKEND, expect, practice, test } from './helpers';

/** Changes something the way the admin panel does: the same address and the same message. */
const asAdmin = async () => {
  const login = await fetch(`${BACKEND}/api/admin-auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'owner@shop.test', password: 'Practice-12345' })
  });
  const { token } = (await login.json()).data;
  return async (method: string, path: string, body?: object) => {
    const response = await fetch(`${BACKEND}/api/${path}`, {
      method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body)
    });
    const answer = await response.json();
    if (!response.ok || !answer.success) throw new Error(`${method} ${path}: ${response.status} ${JSON.stringify(answer)}`);
    return answer.data;
  };
};

const PRODUCT = { subcategoryId: 1, slug: 'rice', price: 11.25, inStock: true, stockQuantity: 9, status: 'active' };

test.beforeAll(() => practice.reset());
test.afterAll(() => practice.reset());

test('what is changed in the admin is shown in the shop within two minutes', async ({ page, request, allow }) => {
  test.setTimeout(240_000);
  allow(/404/);
  const text = async (path: string) => (await (await request.get(path)).text()).replace(/<!-- -->/g, '');
  const pages = ['/', '/food', '/food/rice', '/food/rice/rice', '/about', '/contact', '/faq', '/returns', '/special/meals'];
  // The pages are kept ready for 60 seconds, so first make sure that the old version is the one that is kept.
  for (const path of pages) await text(path);
  expect(await text('/food/rice')).toContain('Lentils 01');

  const send = await asAdmin();
  const picture = (await practice.row('products', 1))!.image_url;
  await send('PUT', 'products/1', { ...PRODUCT, name: 'Royal Rice', description: 'Changed description', imageUrl: picture });
  await send('PUT', 'products/100', { ...PRODUCT, slug: 'lentils-1', name: 'Lentils 01', price: 2, imageUrl: picture, status: 'inactive' });
  await send('DELETE', 'products/101');
  await send('PUT', 'categories/1', { name: 'Groceries', slug: 'food', imageUrl: picture, status: 'active' });
  await send('PUT', 'settings', { home_hero_text_enabled: true, home_hero_h1_text: 'Changed headline', phone: '+32 470 99 88 77' });
  await send('PUT', 'trends/1', { title: 'Changed trend', description: 'Lights', imageUrl: picture, linkUrl: '/food' });
  await send('POST', 'homepage-section-defs', { section_key: 'top_seller', title: 'Changed section', type: 'products', sort_order: 1, is_active: true });
  await send('POST', 'about-story', { description: 'Changed story', imageUrl: null });
  await send('PUT', 'founders/1', { name: 'Changed founder', role: 'Founder', bio: 'Bio', imageUrl: picture, sortOrder: 0 });
  await send('PUT', 'leadership/1', { name: 'Changed leader', title: 'Manager', description: 'Text', imageUrl: picture, sortOrder: 0 });
  await send('PUT', 'docs/returns', { content: 'Changed policy' });

  const wanted: Record<string, { shown: string[]; gone?: string[] }> = {
    '/': { shown: ['Changed headline', 'Changed trend', 'Changed section', 'Groceries', 'Royal Rice'] },
    '/food': { shown: ['Groceries'] },
    '/food/rice': { shown: ['Royal Rice', '11.25'], gone: ['Lentils 01', 'Lentils 02'] },
    '/food/rice/rice': { shown: ['Royal Rice', 'Changed description', '11.25'] },
    '/about': { shown: ['Changed story', 'Changed founder', 'Changed leader'] },
    '/returns': { shown: ['Changed policy'] }
  };
  const left = async () => (await Promise.all(Object.entries(wanted).map(async ([path, { shown, gone = [] }]) => {
    const html = await text(path);
    return [...shown.filter((part) => !html.includes(part)).map((part) => `${path}: no "${part}"`), ...gone.filter((part) => html.includes(part)).map((part) => `${path}: still "${part}"`)];
  }))).flat();
  await expect.poll(left, { timeout: 130_000, intervals: [5_000] }).toEqual([]);

  // A product that was switched off or deleted has no page of its own any more.
  for (const slug of ['lentils-1', 'lentils-2']) await expect.poll(async () => (await request.get(`/food/rice/${slug}`)).status(), { timeout: 70_000 }).toBe(404);

  // And as a visitor sees it.
  await page.goto('/food/rice/rice');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Royal Rice');
});

test('a price plan with its label, and the offer bar, are shown within half a minute', async ({ page }) => {
  test.setTimeout(120_000);
  await practice.reset();
  const send = await asAdmin();
  const price = (amount: string) => expect(page.locator('main').getByText(new RegExp(`€\\s?${amount.replace('.', '[.,]')}`)).first()).toBeVisible();

  // A price plan is read by the page itself.
  const product = (await practice.row('products', 2))!;
  await page.goto(`/food/rice/${product.slug}`);
  await price(Number(product.price).toFixed(2));
  await send('POST', 'scheduled-pricing', {
    productType: 'normal', productId: 2, specialProductId: null, variantId: null, normalPrice: Number(product.price), scheduledPrice: 1.95, discountPercent: 90,
    scheduleType: 'flash_sale', startAt: '2020-01-01T00:00:00Z', endAt: '2099-01-01T00:00:00Z', status: 'active', notes: null
  });
  await expect(async () => {
    await page.reload();
    await expect(page.locator('main').getByText('1.95').first()).toBeVisible({ timeout: 3_000 });
    await expect(page.locator('main').getByText('flash sale')).toBeVisible({ timeout: 1_000 });
    await expect(page.locator('main').getByText('90%')).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 45_000 });

  // The bar on top of every page.
  await send('PUT', 'announcement-bar', { message: 'Changed offer', is_active: true, isActive: true });
  await expect(async () => {
    await page.goto('/faq');
    await expect(page.getByText('Changed offer').first()).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 40_000 });
});

/** Orders one product as a guest, with the same request as the checkout. Agrees with the total that the shop asks. */
const order = async (page: Page, more: object = {}) => {
  const send = async (total: number) => {
    const response = await page.request.post(`${BACKEND}/api/orders`, {
      data: {
        customer_name: 'New Buyer', customer_email: 'new@mail.test', customer_phone: '+32470000000',
        address_street: 'Street 1', address_city: 'Gent', address_postal_code: '9000', address_country: 'Belgium',
        total_amount: total, items: [{ product_id: 1, quantity: 1 }], payment: { method: 'cod' }, ...more
      }
    });
    return { ok: response.ok(), answer: await response.json() };
  };
  const asked = await send(0.01);
  expect(asked.ok, 'a wrong total is never accepted').toBe(false);
  const { ok, answer } = asked.answer.code === 'price_changed' ? await send(asked.answer.data.total_amount) : asked;
  return { ok, text: JSON.stringify(answer), order: answer.data?.order };
};

test('delivery fee, tax, coupon and stock from the admin are used in the next order', async ({ page, allow }) => {
  allow(/^4\d\d /);
  await practice.reset();
  const send = await asAdmin();
  const zone = (await practice.rows('delivery_zones')).find((item) => item.postal_code === '9000')!;
  const first = await order(page);
  expect(first.ok, first.text).toBe(true);
  expect(Number(first.order.shipping_fee)).toBe(2.5);

  await send('PUT', `delivery-zones/${zone.id}`, { ...zone, delivery_fee: 4 });
  await send('PUT', 'products/1', { ...PRODUCT, name: 'Rice', imageUrl: null, vatRateId: 3 });
  await send('POST', 'coupons', { code: 'NEWYEAR', discountType: 'fixed', discountValue: 2, expiryDate: '2099-01-01T00:00:00Z', usageLimit: 1, status: 'active' });
  const second = await order(page, { coupon_code: 'NEWYEAR' });
  expect(second.ok, second.text).toBe(true);
  expect(Number(second.order.shipping_fee)).toBe(4);
  expect(Number(second.order.discount_amount)).toBe(2);
  // Another VAT rate changes the VAT inside the price, not what the customer pays.
  expect(Number(second.order.tax_amount)).toBeGreaterThan(Number(first.order.tax_amount) * 2);
  expect(Number(second.order.total_amount)).toBe(Number(second.order.subtotal) + 4 - 2);
  // The coupon could be used once.
  expect((await order(page, { coupon_code: 'NEWYEAR' })).ok).toBe(false);

  // Out of stock in the admin means no order.
  await send('PUT', 'products/1', { ...PRODUCT, name: 'Rice', imageUrl: null, stockQuantity: 0, inStock: false });
  const refused = await order(page);
  expect(refused.ok).toBe(false);
  expect(refused.text).toMatch(/stock|available|sold/i);
});
