import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@unifix.com', password: '123456' };
const STUDENT = { email: 'est1@unifix.com', password: '123456' };
const TECH = { email: 'tec1@unifix.com', password: '123456' };

async function login(page: any, email: string, password: string) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /ingresar/i }).click();
  await page.waitForTimeout(2000);
}

test.describe('Auth', () => {
  test('login page loads', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText('Entrar al sistema')).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('admin login works', async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBeTruthy();
    await expect(page.getByText('Centro de control')).toBeVisible();
  });

  test('student login works', async ({ page }) => {
    await login(page, STUDENT.email, STUDENT.password);
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBeTruthy();
    await expect(page.getByText('Mi seguimiento')).toBeVisible();
  });

  test('tech login works', async ({ page }) => {
    await login(page, TECH.email, TECH.password);
    const token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBeTruthy();
  });

  test('invalid credentials show error', async ({ page }) => {
    await login(page, 'wrong@email.com', 'wrongpass');
    await expect(page.getByText('Credenciales inválidas')).toBeVisible();
  });
});
