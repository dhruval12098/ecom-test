import { expect, test as base, type Page } from '@playwright/test';

const API = Number(process.env.API_PORT);
export const BACKEND = `http://localhost:${API}`;
const PRACTICE = `http://localhost:${API + 1}`;
export const PASSWORD = 'Shopper-123';

const ask = async (path: string, body?: object) => {
  const response = await fetch(`${PRACTICE}${path}`, body && { method: 'POST', body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${path}: ${await response.text()}`);
  return response.json();
};
// A row of any table; the tests know which one they asked for.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
export const practice = {
  reset: () => ask('/test/reset', {}),
  rows: (table: string): Promise<Row[]> => ask(`/test/rows?table=${table}`),
  row: async (table: string, id: number | string) => (await practice.rows(table)).find((row) => String(row.id) === String(id)),
  files: (): Promise<string[]> => ask('/test/files'),
  mails: (): Promise<{ to: string; subject: string; html: string }[]> => ask('/test/mails'),
  sql: (sql: string) => ask('/test/sql', { sql }),
  gateway: (state: object) => ask('/test/gateway', state),
  scheduler: () => ask('/test/scheduler', {})
};

/** Logs in as the practice customer, without the login page. */
export const logIn = async (page: Page, email = 'asha@mail.test', password = PASSWORD) => {
  const response = await fetch(`${PRACTICE}/auth/v1/token?grant_type=password`, { method: 'POST', body: JSON.stringify({ email, password }) });
  const session = await response.text();
  await page.addInitScript((text) => {
    if (location.hostname !== 'localhost') return;
    if (sessionStorage.getItem('test-login')) return;
    sessionStorage.setItem('test-login', '1');
    localStorage.setItem('sb-localhost-auth-token', text);
  }, session);
};

export type CartLine = { id: number; name: string; price: number; quantity?: number; variantId?: number; isSpecial?: boolean };
/** Starts with these things in the cart. */
export const fillCart = (page: Page, lines: CartLine[]) =>
  page.addInitScript((items) => {
    if (location.hostname !== 'localhost') return;
    if (sessionStorage.getItem('test-cart')) return;
    sessionStorage.setItem('test-cart', '1');
    localStorage.setItem('cart', items);
  }, JSON.stringify(lines.map((line) => ({ quantity: 1, imageUrl: '', weight: '', inStock: true, ...line }))));

/** Everything that went wrong behind the screen: script errors, failed requests, error messages in the console. */
export const watch = (page: Page) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(`script error: ${error.message}`));
  page.on('console', (message) => {
    // Refused requests are reported below, with their address.
    if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) problems.push(`console: ${message.text().slice(0, 300)}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.request().method()} ${response.url()}`);
  });
  return problems;
};

/** The small message in the corner after an action. */
export const toast = (page: Page, text: string | RegExp) =>
  expect(page.locator('[data-sonner-toast]').filter({ hasText: text }).first()).toBeVisible();

const pixel = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
export const picture = (name = 'test picture.png') => ({ name, mimeType: 'image/png', buffer: Buffer.from(pixel, 'base64') });

/** The test fails when anything goes wrong behind the screen. */
export const test = base.extend<{ problems: string[]; allow: (pattern: RegExp) => void; hasChosenCookies: boolean }>({
  hasChosenCookies: [true, { option: true }],
  // The cookie question has its own tests; everywhere else it is answered already.
  page: async ({ page, hasChosenCookies }, provide) => {
    if (hasChosenCookies) {
      await page.addInitScript(() => {
        if (location.hostname === 'localhost' && !localStorage.getItem('tulsi_consent')) localStorage.setItem('tulsi_consent', JSON.stringify({ external: false, version: 1, at: Date.now() }));
      });
    }
    await provide(page);
  },
  problems: [async ({ page }, use) => {
    const problems = watch(page);
    await use(problems);
    expect(problems, 'errors behind the screen').toEqual([]);
  }, { auto: true }],
  // For a test that causes an error on purpose.
  allow: async ({ problems }, provide) => {
    const allowed: RegExp[] = [];
    await provide((pattern) => allowed.push(pattern));
    problems.splice(0, problems.length, ...problems.filter((problem) => !allowed.some((pattern) => pattern.test(problem))));
  }
});
export { expect };

/** Picks an option from a drop-down list, whether it is the browser's own or ours. */
export const choose = async (page: Page, label: string | RegExp, option: string) => {
  const list = page.getByLabel(label).last();
  if (await list.evaluate((node) => node.tagName === 'SELECT')) await list.selectOption({ label: option });
  else {
    await list.click();
    await page.getByRole('option', { name: option, exact: true }).click();
  }
};
