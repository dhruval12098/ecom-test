import AxeBuilder from '@axe-core/playwright';
import { expect, fillCart, logIn, practice, test } from './helpers';
import { CUSTOMER_PAGES, PUBLIC_PAGES } from './pages';

test.beforeAll(practice.reset);
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const [device, viewport] of [['computer', { width: 1366, height: 850 }], ['phone', { width: 375, height: 750 }]] as const) {
  test.describe(device, () => {
    test.use({ viewport });
    for (const path of [...PUBLIC_PAGES, ...CUSTOMER_PAGES, '/account?tab=addresses', '/account?tab=settings', '/no-such-page']) {
      test(`usable for everyone: ${path}`, async ({ page, allow }) => {
        allow(/^404 GET /);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        if (/account|my-orders/.test(path)) await logIn(page);
        await fillCart(page, [{ id: 1, name: 'Rice', price: 10 }]);
        await page.goto(path);
        await page.locator('main').getByRole('heading').first().waitFor();
        await page.waitForTimeout(800);
        const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
        expect(violations.map(({ id, nodes }) => `${id}: ${nodes.slice(0, 4).map(({ target, html }) => `${target} ${html.slice(0, 110)}`).join(' | ')}`)).toEqual([]);
      });
    }
  });
}
