import { test, expect } from '@playwright/test';

const TECH = { email: 'tec1@unifix.com', password: '123456' };

async function loginAsTech(page: any) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(TECH.email);
  await page.locator('input[type="password"]').fill(TECH.password);
  await page.getByRole('button', { name: /ingresar/i }).click();
  await page.waitForTimeout(2000);
}

test.describe('Technician Flow', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsTech(page);
  });

  test('shows tech navigation', async ({ page }) => {
    const nav = await page.locator('nav a').allInnerTexts();
    expect(nav).toContain('Centro');
    expect(nav).toContain('Espacios');
    expect(nav).toContain('Incidentes');
    expect(nav).toContain('Radar');
    expect(nav).toContain('Impulso');
    expect(nav).toContain('QR');
    expect(nav).not.toContain('Equipo');
  });

  test('dashboard loads', async ({ page }) => {
    await expect(page.getByText('Centro de control')).toBeVisible();
  });

  test('classrooms page loads', async ({ page }) => {
    await page.goto('/classrooms');
    await expect(page.getByText('Mapa operativo de aulas y laboratorios')).toBeVisible();
  });

  test('qrcodes page loads', async ({ page }) => {
    await page.goto('/qrcodes');
    await expect(page.getByText('Cada espacio obtiene una puerta directa al sistema')).toBeVisible();
  });

  test('route guard blocks users', async ({ page }) => {
    await page.goto('/users');
    await page.waitForTimeout(2000);
    expect(page.url()).not.toContain('/users');
  });
});
