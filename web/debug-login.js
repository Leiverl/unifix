const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:3001/login', { waitUntil: 'networkidle' });
  console.log('Page title:', await page.title());
  console.log('Email inputs:', await page.locator('input[type="email"]').count());
  console.log('Password inputs:', await page.locator('input[type="password"]').count());
  const buttons = await page.getByRole('button').allTextContents();
  console.log('Buttons:', buttons);
  await page.locator('input[type="email"]').fill('est1@unifix.com');
  await page.locator('input[type="password"]').fill('123456');
  await page.getByRole('button', { name: /ingresar/i }).click();
  await page.waitForTimeout(3000);
  console.log('URL:', page.url());
  const token = await page.evaluate(() => localStorage.getItem('token'));
  console.log('Token:', token ? 'exists' : 'null');
  await browser.close();
})().catch(e => console.error(e.message));
