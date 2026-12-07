import { expect, test } from '@playwright/test';

test('opens the menu on small screens and navigates', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'desktop shows the navigation inline');
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Tools' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tools' })).toBeVisible();
});

test('calculates an EMI', async ({ page }) => {
  await page.goto('/tools/emi');
  await page.getByLabel('Loan amount (₹)').fill('100000');
  await page.getByLabel('Yearly interest rate (%)').fill('12');
  await page.getByLabel('Loan tenure').fill('1');
  await page.getByRole('button', { name: 'Calculate' }).click();
  await expect(page.getByText('₹8,884.88')).toBeVisible();
});

test('finds a tool in the directory', async ({ page }) => {
  await page.goto('/tools');
  await page.getByLabel('Find a calculator').fill('power');
  await page.getByRole('main').getByRole('link', { name: /Electricity bill estimator/ }).click();
  await expect(page.getByLabel('Slab 1 rate (₹ per unit)')).toHaveValue('');
});

test('suggests and opens a result with the keyboard, and keeps dark mode', async ({ page }) => {
  await page.goto('/');
  const box = page.getByRole('combobox').first();
  await box.fill('loan');
  await expect(page.getByRole('option', { name: /EMI calculator/ })).toBeVisible();
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/tools\/emi/);
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('switches language and remembers it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'हर दिन की डिजिटल जरूरत, अब एक ही जगह।' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
});

test('guards the profile page and validates sign-in', async ({ page }) => {
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/sign-in\?from=%2Fprofile/);
  await page.locator('form').getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('This field is required.').first()).toBeVisible();
});

test('has no horizontal scrolling and handles unknown pages', async ({ page }) => {
  await page.goto('/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('government directory says it is not a government website', async ({ page }) => {
  await page.goto('/government');
  await expect(page.getByRole('heading', { level: 1, name: 'Government services directory' })).toBeVisible();
  await expect(page.getByText(/Digital Saathi is not a government website/).first()).toBeVisible();
});

test('guards the service editor and shows the sign-in page', async ({ page }) => {
  await page.goto('/admin/services');
  await expect(page).toHaveURL(/\/sign-in\?from=%2Fadmin%2Fservices/);
});

test('student calculators work without an account', async ({ page }) => {
  await page.goto('/students/calculators');
  await page.getByLabel('Marks obtained 1').fill('45');
  await page.getByLabel('Maximum marks 1').fill('50');
  await page.getByLabel('Marks obtained 2').fill('70');
  await page.getByLabel('Maximum marks 2').fill('100');
  await expect(page.getByText('115 out of 150 = 76.67%')).toBeVisible();
  await page.getByLabel('Credits 1').fill('4');
  await page.getByLabel('Grade points 1').fill('9');
  await page.getByLabel('Credits 2').fill('2');
  await page.getByLabel('Grade points 2').fill('6');
  await expect(page.getByText('CGPA: 8 out of 10')).toBeVisible();
});

test('guards the student workspace pages', async ({ page }) => {
  await page.goto('/students/assignments');
  await expect(page).toHaveURL(/\/sign-in\?from=%2Fstudents%2Fassignments/);
});

for (const route of ['/dashboard','/money','/documents','/notifications','/admin/users','/admin/audit']) {
  test(`anonymous cannot open ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page).toHaveURL(/\/sign-in\?from=/);
  });
}
