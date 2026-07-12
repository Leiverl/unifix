import { test, expect } from '@playwright/test';

const STUDENT = { email: 'est1@unifix.com', password: '123456' };

async function loginAsStudent(page: any) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(STUDENT.email);
  await page.locator('input[type="password"]').fill(STUDENT.password);
  await page.getByRole('button', { name: /ingresar/i }).click();
  await page.waitForTimeout(2000);
}

test.describe('Student Flow', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStudent(page);
  });

  test('shows limited navigation', async ({ page }) => {
    const nav = await page.locator('nav a').allInnerTexts();
    expect(nav).toContain('Centro');
    expect(nav).toContain('Espacios');
    expect(nav).toContain('Incidentes');
    expect(nav).toContain('Impulso');
    expect(nav).not.toContain('Radar');
    expect(nav).not.toContain('Equipo');
    expect(nav).not.toContain('QR');
  });

  test('dashboard shows student view', async ({ page }) => {
    await expect(page.getByText('Mi seguimiento')).toBeVisible();
    await expect(page.getByText('Tus reportes y su avance')).toBeVisible();
  });

  test('tickets page shows student-adapted view', async ({ page }) => {
    await page.goto('/tickets');
    await expect(page.getByText('Seguimiento de tus reportes')).toBeVisible();
    const tomarBtn = await page.getByRole('button', { name: /tomar incidencia/i }).count();
    expect(tomarBtn).toBe(0);
  });

  test('route guard blocks analytics', async ({ page }) => {
    await page.goto('/analytics');
    await page.waitForTimeout(2000);
    expect(page.url()).not.toContain('/analytics');
  });

  test('route guard blocks users', async ({ page }) => {
    await page.goto('/users');
    await page.waitForTimeout(2000);
    expect(page.url()).not.toContain('/users');
  });

  test('route guard blocks qrcodes', async ({ page }) => {
    await page.goto('/qrcodes');
    await page.waitForTimeout(2000);
    expect(page.url()).not.toContain('/qrcodes');
  });

  test('gamification page accessible', async ({ page }) => {
    await page.goto('/gamification');
    await expect(page.getByText('Ranking estudiantil')).toBeVisible();
  });

  test('classrooms page accessible', async ({ page }) => {
    await page.goto('/classrooms');
    await expect(page.getByText('Mapa operativo de aulas y laboratorios')).toBeVisible();
  });
});
