import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';

const url = process.env.WEBSITE_TEST_URL ?? 'http://127.0.0.1:4100/';
const theme = (page) => page.locator('html').getAttribute('data-theme');
const blockHydration = (page) =>
  page.route('**/_next/static/**/*.js*', (route) => route.abort());

test('first render defaults to the orange-on-black palette under either OS preference', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({ colorScheme });
      try {
        await blockHydration(page);
        await page.goto(url);
        assert.equal(await theme(page), 'dark');
        const palette = await page.locator('html').evaluate((root) => {
          const colors = getComputedStyle(root);
          return ['--bg', '--card', '--primary'].map((name) =>
            colors.getPropertyValue(name).trim().toLowerCase());
        });
        assert.deepEqual(palette, ['#0a0a0a', '#141414', '#fb923c']);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test('toggle remembers the choice and applies it before app JavaScript on reload', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ colorScheme: 'dark', viewport: { width: 1280, height: 900 } });
    await page.goto(url);
    const toggle = page.getByRole('button', { name: 'Switch between light and dark theme' }).filter({ visible: true });
    await toggle.click();
    assert.equal(await theme(page), 'light');
    assert.equal(await page.evaluate(() => localStorage.getItem('nventra-theme')), 'light');
    await blockHydration(page);
    await page.reload();
    assert.equal(await theme(page), 'light');
    assert.equal(await page.locator('html').evaluate((root) =>
      getComputedStyle(root).getPropertyValue('--bg').trim().toLowerCase()), '#fbf8f3');
  } finally {
    await browser.close();
  }
});
