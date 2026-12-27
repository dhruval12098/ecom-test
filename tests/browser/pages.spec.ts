import { expect, logIn, practice, test } from './helpers';
import { CUSTOMER_PAGES, PUBLIC_PAGES } from './pages';

test.beforeAll(practice.reset);

for (const path of [...PUBLIC_PAGES, ...CUSTOMER_PAGES]) {
  test(`opens without errors: ${path}`, async ({ page }, info) => {
    const requests: string[] = [];
    page.on('request', (request) => { if (request.url().includes('/api/')) requests.push(`${request.method()} ${new URL(request.url()).pathname}`); });
    if (CUSTOMER_PAGES.includes(path)) await logIn(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main').getByRole('heading').first()).toBeVisible();
    await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/undefined|NaN|\[object Object\]|Invalid Date/);
    info.annotations.push({ type: 'requests', description: requests.join('\n') });
    if (process.env.SHOW_REQUESTS) console.log(`REQ ${path} ${requests.length}: ${[...new Set(requests)].join(', ')}`);
  });
}
