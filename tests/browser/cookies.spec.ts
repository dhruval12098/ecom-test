import { expect, fillCart, logIn, practice, test, toast } from './helpers';

test.use({ hasChosenCookies: false });
test.beforeAll(practice.reset);
const banner = 'Cookies';

/** Every address outside the shop, its backend and its login that the page asked for. */
const strangers = (page: import('@playwright/test').Page) => {
  const found: string[] = [];
  page.on('request', (request) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(request.url())) found.push(request.url()); });
  return found;
};

test('nothing from others before a choice; "Reject" stays rejected', async ({ page }) => {
  const others = strangers(page);
  await page.goto('/contact');
  const question = page.getByRole('region', { name: banner });
  await expect(question).toBeVisible();
  await question.getByRole('button', { name: 'Reject' }).click();
  await expect(question).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(500);
  await expect(question).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Show the map' })).toBeVisible();
  expect(others).toEqual([]);
});

test('"Accept" shows the map; the settings take it back', async ({ page }) => {
  await page.route('https://www.google.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'map' }));
  await page.goto('/contact');
  await page.getByRole('region', { name: banner }).getByRole('button', { name: 'Accept' }).click();
  await expect(page.locator('iframe')).toHaveCount(1);
  await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Cookie settings' });
  await expect(settings.getByLabel(/Content from others/)).toBeChecked();
  await expect(settings.getByLabel(/Necessary/)).toBeDisabled();
  await settings.getByLabel(/Content from others/).uncheck();
  await settings.getByRole('button', { name: 'Save my choice' }).click();
  await toast(page, 'Your choice is saved');
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('settings from the question itself, and closing without a choice asks again', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('region', { name: banner }).getByRole('button', { name: 'Settings' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: banner })).toBeVisible();
});

test('the cookie policy names everything the shop stores', async ({ page }) => {
  await logIn(page);
  await fillCart(page, [{ id: 1, name: 'Rice', price: 10 }]);
  await page.goto('/food/rice/rice');
  await page.getByRole('button', { name: 'Save to wishlist' }).click();
  await page.getByRole('button', { name: 'Buy Now' }).click();
  await expect(page).toHaveURL(/checkout/);
  await page.goto('/account');
  await page.waitForTimeout(500);
  const names = await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter((name) => !name.startsWith('test-') && !name.startsWith('__next')));
  expect(await page.context().cookies()).toEqual([]);
  await page.goto('/cookie-policy');
  const text = await page.getByRole('table').innerText();
  for (const name of names) expect(text).toContain(name.startsWith('sb-') ? 'sb-' : name);
});

test('the question is part of the page itself, and an answered one never flashes by', async ({ page, request }) => {
  expect(await (await request.get('/')).text()).toContain('cookie-question');
  await page.goto('/');
  await page.getByRole('region', { name: banner }).getByRole('button', { name: 'Reject' }).click();
  // Without our own code running, only the small script at the top can hide it.
  await page.route('**/_next/static/**/*.js', (route) => route.abort());
  await page.goto('/faq').catch(() => {});
  await expect(page.locator('.cookie-question')).toBeHidden();
});
