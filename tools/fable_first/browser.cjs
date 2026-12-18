'use strict';

const fs = require('node:fs');
const { chromium } = require('playwright-core');

async function main() {
  const { executable, file, answer } = JSON.parse(fs.readFileSync(0, 'utf8'));
  const browser = await chromium.launch({
    executablePath: executable,
    timeout: 20000,
    env: { HOME: process.env.HOME, PATH: '/usr/bin:/bin', LANG: 'C.UTF-8' },
  });
  try {
    const context = await browser.newContext({ offline: true, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', () => errors.push('pageerror'));
    await page.setContent(fs.readFileSync(file, 'utf8'));
    const field = page.getByRole('textbox');
    const check = page.getByRole('button', { name: 'Проверить' });
    for (const [value, expected] of [['999', 'Проверьте границы и порядок корней'], [answer, 'Верно']]) {
      await field.fill(value);
      await check.click();
      if (await page.locator('#result').textContent() !== expected) throw Error('answer interaction');
    }
    await page.getByText('Подсказка', { exact: true }).click();
    if (!(await page.locator('details[open] p').isVisible()) || errors.length) throw Error('hint interaction');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  process.stderr.write(error.name + ': ' + error.message.split('\n')[0] + '\n');
  process.exitCode = 1;
});
