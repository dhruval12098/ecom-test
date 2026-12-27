import type { Locator, Page } from '@playwright/test';

/** Everything a person could notice changing on the page. */
const look = (page: Page) =>
  page.evaluate(() => {
    const values = [...document.querySelectorAll('input, textarea, select')].map((field) => {
      const { value, checked } = field as HTMLInputElement;
      return `${value}${checked}`;
    });
    const focus = document.activeElement?.matches('input, textarea, select') ? document.activeElement.outerHTML : '';
    return [document.body.innerHTML, values.join('|'), focus, window.scrollY].join('\n');
  });

const nameOf = (control: Locator) =>
  control.evaluate((node) => {
    const element = node as HTMLElement;
    const text = element.getAttribute('aria-label') || element.innerText || element.title || element.querySelector('svg')?.getAttribute('class') || element.outerHTML;
    return `${element.getAttribute('role') || element.tagName.toLowerCase()} "${text.replace(/\s+/g, ' ').trim().slice(0, 60)}"`;
  });

/**
 * Opens the page again for every button on it, presses that button, and reports:
 *  - buttons that do nothing at all
 *  - buttons that save, change or delete something without telling whether it worked
 */
export const pressEverything = async (page: Page, open: () => Promise<void>, area: string, toasts: string) => {
  const complaints: string[] = [];
  const pressed = new Set<string>();
  const controls = page.locator(area).locator('button, [role=button], [role=tab], [role=switch], [role=combobox], input[type=checkbox]:not([aria-hidden]), summary');
  page.on('dialog', (dialog) => { events.push('dialog'); dialog.dismiss().catch(() => {}); });
  page.on('filechooser', () => events.push('file window'));
  page.on('download', () => events.push('download'));
  page.on('popup', (popup) => { events.push('new tab'); popup.close().catch(() => {}); });
  page.on('request', (request) => {
    if (['fetch', 'xhr'].includes(request.resourceType()) && !request.url().includes('_rsc')) events.push(request.method() === 'GET' ? 'request' : 'change');
  });
  let events: string[] = [];

  await open();
  for (let index = 0; index < await controls.count(); index++) {
    const control = controls.nth(index);
    if (!await control.isVisible() || !await control.isEnabled()) continue;
    const name = await nameOf(control);
    if (pressed.has(name)) continue;
    pressed.add(name);

    const before = await look(page);
    const url = page.url();
    events = [];
    // The tab or option that is already chosen may stay as it is.
    const isChosen = await control.evaluate((node) =>
      ['aria-selected', 'aria-pressed', 'aria-current'].some((mark) => !['false', null].includes(node.getAttribute(mark))) || node.getAttribute('data-state') === 'active');
    await control.click({ timeout: 8_000 }).catch((error) => complaints.push(`${name}: cannot be pressed (${error.message.split('\n')[0]})`));

    const until = Date.now() + 2_500;
    let hasChanged = false;
    while (!hasChanged && Date.now() < until) {
      hasChanged = events.length > 0 || page.url() !== url || await look(page).then((now) => now !== before, () => true);
      if (!hasChanged) await page.waitForTimeout(60);
    }
    if (!hasChanged && !isChosen) complaints.push(`${name}: does nothing`);
    await page.waitForTimeout(80);
    if (events.includes('change')) {
      const told = await page.locator(toasts).first().waitFor({ timeout: 5_000 }).then(() => true, () => page.url() !== url);
      if (!told) complaints.push(`${name}: changes something without a message`);
    }
    await open();
  }
  return complaints;
};

/** Types into every text field and checks that the text stays there. */
export const typeEverywhere = async (page: Page, area: string) => {
  const complaints: string[] = [];
  const fields = page.locator(area).locator('input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=color]), textarea');
  for (let index = 0; index < await fields.count(); index++) {
    const field = fields.nth(index);
    if (!await field.isVisible() || !await field.isEditable()) continue;
    const type = await field.getAttribute('type');
    const text = { number: '7', date: '2030-05-06', time: '10:30', 'datetime-local': '2030-05-06T10:30', email: 'a@b.test', url: 'https://a.test', tel: '0412' }[type || ''] || 'Text 7';
    await field.fill(text);
    if (await field.inputValue() !== text) complaints.push(`${await field.evaluate((node) => node.id || (node as HTMLInputElement).placeholder)}: typed "${text}", shows "${await field.inputValue()}"`);
  }
  return complaints;
};
