import { pressEverything, typeEverywhere } from './crawl';
import { expect, fillCart, logIn, practice, test } from './helpers';
import { CUSTOMER_PAGES, PUBLIC_PAGES } from './pages';

// A message in the corner, or one in the page itself.
const TOASTS = '[data-sonner-toast], main [role=alert], main [role=status]';
const RICE = { id: 1, name: 'Rice', price: 10, quantity: 1, category: 'food', subcategory: 'rice', slug: 'rice' };
const pages = [...PUBLIC_PAGES, ...CUSTOMER_PAGES.filter((path) => path !== '/my-orders'), '/account?tab=orders', '/account?tab=addresses', '/account?tab=settings', '/orders/1', '/checkout?orderId=1'];

for (const path of pages) {
  test(`every button does something and tells the result: ${path}`, async ({ page, allow }) => {
    test.setTimeout(240_000);
    // Pressing everything also sends empty and wrong forms.
    allow(/^4\d\d /);
    await practice.reset();
    if (/account|orders\//.test(path)) await logIn(page);
    await fillCart(page, [RICE]);
    const open = async () => {
      await page.goto(path);
      await page.locator('main').first().waitFor();
      await page.waitForTimeout(700);
    };
    const isFirst = path === '/';
    expect(await pressEverything(page, open, isFirst ? 'body' : 'main', TOASTS), path).toEqual([]);
  });

  test(`every field keeps what is typed: ${path}`, async ({ page, allow }) => {
    allow(/^4\d\d /);
    if (/account|orders\//.test(path)) await logIn(page);
    await fillCart(page, [RICE]);
    await page.goto(path);
    await page.locator('main').first().waitFor();
    await page.waitForTimeout(700);
    expect(await typeEverywhere(page, 'body')).toEqual([]);
  });
}
