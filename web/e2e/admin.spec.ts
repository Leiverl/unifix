import { test, expect } from '@playwright/test';

const ADMIN = { email: 'admin@unifix.com', password: '123456' };

async function loginAsAdmin(page: any) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(ADMIN.email);
  await page.locator('input[type="password"]').fill(ADMIN.password);
  await page.getByRole('button', { name: /ingresar/i }).click();
  await page.waitForTimeout(2000);
}

test.describe('Admin Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('shows full navigation', async ({ page }) => {
    const nav = await page.locator('nav a').allInnerTexts();
    expect(nav).toContain('Centro');
    expect(nav).toContain('Espacios');
    expect(nav).toContain('Incidentes');
    expect(nav).toContain('Radar');
    expect(nav).toContain('Equipo');
    expect(nav).toContain('Impulso');
    expect(nav).toContain('QR');
  });

  test('dashboard shows metrics', async ({ page }) => {
    await expect(page.getByText('Centro de control')).toBeVisible();
    await expect(page.getByText('Estado en tiempo real')).toBeVisible();
  });

  test('tickets page loads', async ({ page }) => {
    await page.goto('/tickets');
    await expect(page.getByText('Tablero vivo de atención y resolución')).toBeVisible();
  });

  test('analytics page loads', async ({ page }) => {
    await page.goto('/analytics');
    await expect(page.getByText('De datos operativos a decisiones defendibles')).toBeVisible();
  });

  test('users page loads', async ({ page }) => {
    await page.goto('/users');
    await expect(page.getByText('Quienes sostienen la operación')).toBeVisible();
  });

  test('qrcodes page loads', async ({ page }) => {
    await page.goto('/qrcodes');
    await expect(page.getByText('Cada espacio obtiene una puerta directa al sistema')).toBeVisible();
  });

  test('classrooms page loads', async ({ page }) => {
    await page.goto('/classrooms');
    await expect(page.getByText('Mapa operativo de aulas y laboratorios')).toBeVisible();
  });

  test('gamification page loads', async ({ page }) => {
    await page.goto('/gamification');
    await expect(page.getByText('Una capa de engagement')).toBeVisible();
  });
});
