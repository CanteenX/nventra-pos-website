import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { chromium } from 'playwright-core';

const require = createRequire(import.meta.url);
const nextLintRequire = createRequire(require.resolve('eslint-config-next'));
const jsxA11yRequire = createRequire(nextLintRequire.resolve('eslint-plugin-jsx-a11y'));
const { source } = jsxA11yRequire('axe-core');

test('the home link name matches the wordmark and table status text is readable', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 900 } });
    await page.goto(process.env.WEBSITE_TEST_URL ?? 'http://127.0.0.1:4100/', { waitUntil: 'commit' });
    await page.locator('header').waitFor();
    await page.getByText('Available', { exact: true }).first().waitFor();
    await page.evaluate(source);
    const failures = await page.evaluate(async () => {
      const { violations } = await window.axe.run({
        runOnly: ['label-content-name-mismatch', 'color-contrast'],
      });
      return violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      }));
    });
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
});
