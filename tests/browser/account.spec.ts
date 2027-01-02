import type { Page } from '@playwright/test';
import { expect, logIn, PASSWORD, practice, test, toast } from './helpers';

test.beforeEach(practice.reset);
const ORDER = `insert into orders (id, customer_id, customer_name, customer_email, customer_phone, order_number, order_code, status, subtotal, total_amount, address_street, address_city, address_postal_code, address_country)`;
/** The practice customer gets a profile at the first visit; this order belongs to it. */
const giveOrder = async (id: number, quantity = 1) => {
  const customer = (await practice.rows('customers')).find((row) => row.email === 'asha@mail.test')!;
  await practice.sql(`${ORDER} values (${id}, ${customer.id}, 'Asha', 'asha@mail.test', '+32', '${id}', 'T-${id}', 'delivered', 10, 10.6, 'S', 'Gent', '9000', 'Belgium');
    insert into order_items (order_id, product_id, product_name, quantity, unit_price, total_price) values (${id}, 1, 'Rice', ${quantity}, 10, ${quantity * 10});
    insert into payments (order_id, method, status, amount) values (${id}, 'cod', 'Paid', 10.6);`);
};

/** A detail on the profile page, such as the name. */
const profile = (page: Page, name: string) => page.getByRole('main').locator('dl > div').filter({ hasText: name }).locator('dd');

test('log in, wrong password first; log out asks first', async ({ page, allow }) => {
  allow(/^400 POST .*\/auth\//);
  await page.goto('/login');
  await page.getByLabel(/Email/).fill('asha@mail.test');
  await page.getByLabel('Password', { exact: true }).fill('Wrong-1234');
  await page.getByRole('button', { name: /^(Log in|Login|Sign in)$/i }).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/login/);
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: /^(Log in|Login|Sign in)$/i }).click();
  await toast(page, 'Logged in');
  await expect(page).toHaveURL(/account/);
  await expect(profile(page, 'Email Address')).toHaveText('asha@mail.test');
  await page.getByRole('button', { name: 'Logout' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Logout' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/login/);
  await page.goto('/account');
  await expect(page).toHaveURL(/login/);
});

test('profile: cancel, wrong phone, save, and still there after a reload', async ({ page }) => {
  await logIn(page);
  await page.goto('/account');
  await page.getByRole('button', { name: 'Edit Info' }).click();
  await page.getByLabel('Full Name').fill('Someone');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(profile(page, 'Full Name')).not.toHaveText('Someone');
  await page.getByRole('button', { name: 'Edit Info' }).click();
  await page.getByLabel('Full Name').fill('Asha Patel');
  await page.getByLabel('Phone Number').fill('123');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Invalid phone number');
  await page.getByLabel('Phone Number').fill('0470 11 22 33');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await toast(page, 'Profile updated');
  await page.reload();
  await expect(profile(page, 'Full Name')).toHaveText('Asha Patel');
  await expect(profile(page, 'Phone Number')).toHaveText('+32 470 11 22 33');
});

test('addresses: add, change, default, delete', async ({ page }) => {
  await logIn(page);
  await page.goto('/account?tab=addresses');
  await expect(page.getByText('No addresses yet.')).toBeVisible();
  const add = async (label: string, street: string) => {
    await page.getByRole('button', { name: 'Add New Address' }).click();
    await page.getByLabel('Label').fill(label);
    await page.getByLabel('First Name').fill('Asha');
    await page.getByLabel('Last Name').fill('Patel');
    await page.getByLabel('Phone').fill('0470112233');
    await page.getByLabel('Street').fill(street);
    await page.getByLabel('Postal Code').fill('9000');
    await page.getByLabel('City').fill('Gent');
  };
  await page.getByRole('button', { name: 'Add New Address' }).click();
  await page.getByRole('button', { name: 'Save Address' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Phone')).toBeFocused();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await add('Home', 'Veldstraat');
  await page.getByLabel('Set as default').check();
  await page.getByRole('button', { name: 'Save Address' }).click();
  await toast(page, 'Address saved');
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
  await add('Work', 'Kouter');
  await page.getByRole('button', { name: 'Save Address' }).click();
  await expect(page.getByRole('heading', { name: 'Work' })).toBeVisible();

  await page.getByRole('button', { name: 'Set Work as default' }).click();
  await toast(page, 'Default address changed');
  await expect(page.getByRole('button', { name: 'Set Home as default' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Home' }).click();
  await expect(page.getByLabel('Street')).toHaveValue('Veldstraat');
  await page.getByLabel('Street').fill('Vrijdagmarkt');
  await page.getByRole('button', { name: 'Update Address' }).click();
  await toast(page, 'Address updated');
  await expect(page.getByText('Vrijdagmarkt')).toBeVisible();

  await page.getByRole('button', { name: 'Delete Home' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Delete Home' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await toast(page, 'Address deleted');
  await expect(page.getByRole('heading', { name: 'Home' })).toHaveCount(0);
  expect((await practice.rows('customer_addresses')).map((row) => [row.label, row.is_default])).toEqual([['Work', true]]);
});

test('orders: list, look, order again', async ({ page }) => {
  await logIn(page);
  await page.goto('/account?tab=orders');
  await expect(page.getByText('No orders found.')).toBeVisible();
  await giveOrder(501, 3);
  await page.reload();
  await expect(page.getByRole('main').getByText('3 items')).toBeVisible();
  await page.getByRole('button', { name: /^Cancelled/ }).click();
  await expect(page.getByText('No orders here.')).toBeVisible();
  await page.getByRole('button', { name: /^Delivered/ }).click();
  await page.getByRole('link', { name: 'View order T-501' }).click();
  await expect(page.getByRole('heading', { name: 'Order #T-501' })).toBeVisible();
  await expect(page.getByText('Qty: 3')).toBeVisible();
  await page.getByRole('link', { name: 'Back to Orders' }).click();
  await page.getByRole('button', { name: 'Reorder order T-501' }).click();
  await toast(page, 'Items added to cart');
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText('3 items in your cart')).toBeVisible();
});

test('the account asks for everything once, and again after a change', async ({ page }) => {
  await logIn(page);
  await page.goto('/account');
  await expect(profile(page, 'Email Address')).toBeVisible();
  await giveOrder(503);
  await practice.sql(`insert into customer_addresses (customer_id, label, full_name, phone, street, city, postal_code, country, is_default)
    select id, 'Home', 'Asha', '+32', 'Veldstraat', 'Gent', '9000', 'Belgium', true from customers where email = 'asha@mail.test'`);
  const asked: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() === 'GET' && /^\/api\/(customers|customer-addresses|orders)/.test(pathname)) asked.push(pathname);
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Order #T-503' })).toBeVisible();
  await expect(page.getByText('Veldstraat')).toBeVisible();
  const menu = page.getByRole('navigation', { name: 'Account' });
  await menu.getByRole('button', { name: 'My Orders' }).click();
  await expect(page.getByRole('link', { name: 'View order T-503' })).toBeVisible();
  await menu.getByRole('button', { name: 'Addresses' }).click();
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
  expect(asked.sort()).toEqual(['/api/customer-addresses', '/api/customers/profile', '/api/orders']);

  await page.getByRole('button', { name: 'Delete Home' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'No addresses yet.' })).toBeVisible();
  await menu.getByRole('button', { name: 'Profile' }).click();
  await expect(page.getByText('Save an address to order faster.')).toBeVisible();
});

test('another customer\'s order stays closed', async ({ page, allow }) => {
  allow(/^404 GET .*\/api\/orders\/1$/);
  await logIn(page);
  await page.goto('/orders/1');
  await expect(page.getByText('We could not find this order in your account.')).toBeVisible();
  await expect(page.getByText('kim@mail.test')).toHaveCount(0);
});

test('download my data; delete my account', async ({ page }) => {
  await logIn(page);
  await page.goto('/account?tab=settings');
  await expect(page.getByRole('button', { name: 'Delete Account' })).toBeVisible();
  await giveOrder(502);
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  const file = await waiting;
  expect(file.suggestedFilename()).toBe('my-tulsi-data.json');
  await toast(page, 'Your data is downloaded');

  await page.getByRole('button', { name: 'Delete Account' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Delete Account' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete my account' }).click();
  await toast(page, 'Your account is deleted');
  await expect(page).toHaveURL(/\/$/);
  expect((await practice.rows('customers')).filter((row) => row.email === 'asha@mail.test')).toEqual([]);
  expect(await practice.row('orders', 502)).toMatchObject({ customer_id: null });
  await page.goto('/account');
  await expect(page).toHaveURL(/login/);
});

test('sign up: a wrong phone number is explained, then the account is made with all details', async ({ page }) => {
  await page.goto('/signup');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Name')).toBeFocused();
  await page.getByLabel('Name').fill('New Person');
  await page.getByLabel('Email', { exact: true }).fill('new@mail.test');
  await page.getByLabel('Phone').fill('12');
  await page.getByLabel('Password', { exact: true }).fill('Shopper-456');
  await page.getByLabel(/I agree/).check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('valid phone number');
  await page.getByLabel('Phone').fill('0470998877');
  await page.getByRole('button', { name: 'Create account' }).click();
  await toast(page, 'Account created');
  await expect(page).toHaveURL(/account/);
  expect((await practice.rows('customers')).find((row) => row.email === 'new@mail.test')).toMatchObject({ full_name: 'New Person', phone: '+32 470 99 88 77' });
});

test('without "Remember me" the login ends with the browser tab', async ({ page, context }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('asha@mail.test');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Remember me').uncheck();
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page).toHaveURL(/account/);
  await page.reload();
  await expect(profile(page, 'Email Address')).toHaveText('asha@mail.test');
  const other = await context.newPage();
  await other.goto('/account');
  await expect(other).toHaveURL(/login/);
});

test('reset password: without a link it says so; with one it works', async ({ page }) => {
  await page.goto('/reset-password');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('invalid or expired');
  await logIn(page);
  await page.goto('/reset-password');
  await page.getByLabel('New Password').fill('Shopper-789');
  await page.getByLabel('Confirm Password').fill('Shopper-000');
  await page.getByRole('button', { name: 'Update password' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('do not match');
  await page.getByLabel('Confirm Password').fill('Shopper-789');
  await page.getByRole('button', { name: 'Update password' }).click();
  await toast(page, 'Password updated');
});

test('forgot password: message after asking for the link', async ({ page }) => {
  await page.goto('/forgot-password');
  await page.getByLabel(/Email/).fill('asha@mail.test');
  await page.getByRole('button', { name: /Send|Reset/i }).first().click();
  await expect(page.getByText(/sent|check your/i).first()).toBeVisible();
});

test('guest orders: wrong code, right code, look at the order', async ({ page, allow }) => {
  allow(/^4\d\d POST .*guest-orders/);
  await page.goto('/guest-orders');
  await page.getByRole('button', { name: 'Send Code' }).click();
  await expect(page.getByText(/valid email/)).toBeVisible();
  await page.getByLabel('Email address').fill('kim@mail.test');
  await page.getByLabel('Email address').press('Enter');
  await toast(page, 'Verification code sent.');
  const mail = (await practice.mails()).find(({ to }) => to === 'kim@mail.test')!;
  const code = mail.html.replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').match(/\b\d{6}\b/)![0];
  await page.getByLabel('Verification code').fill(code === '111111' ? '222222' : '111111');
  await page.getByRole('button', { name: 'View Orders' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await page.getByLabel('Verification code').fill(code);
  await page.getByRole('button', { name: 'View Orders' }).click();
  await page.getByRole('link', { name: 'View Details' }).click();
  await expect(page.getByRole('heading', { name: /^Order #/ })).toBeVisible();
  await expect(page.getByText('Rice')).toBeVisible();
});

test('a guest without a pass is sent to the page with the code', async ({ page, allow }) => {
  allow(/^4\d\d GET .*\/api\/orders\/1$/);
  await page.goto('/orders/1');
  await expect(page).toHaveURL(/guest-orders/);
});
