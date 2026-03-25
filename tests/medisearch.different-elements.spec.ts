import { test, expect } from '@playwright/test';
import { Orchestrator } from '../src/orchestrator';
import * as dotenv from 'dotenv';

dotenv.config();

test('TC-DIFFERENT-ELEMENTS: Full navbar Figma frame compared against logout button element', async ({ page }) => {
  const orchestrator = new Orchestrator();

  await page.goto('http://localhost:4200/login');
  await page.fill('#username', 'admin');
  await page.fill('#password', 'admin');
  await page.click('.btn-login');
  await page.waitForURL('**/home');

  await page.setViewportSize({ width: 1681, height: 1024 });

  // 3:40 is the full-width Header frame (1681x62px).
  // .btn-logout is a small button (~100x34px) inside it.
  // Width delta: 1681 vs ~100px. Unmistakable mismatch.
  const result = await orchestrator.run(page, {
    figmaFileKey: 'nnvn4QoP2YKYrutiLSxEKH',
    figmaNodeId: '3:40',
    webUrl: 'http://localhost:4200/home',
    webSelector: '.btn-logout',
    checks: { width: true, height: true, x: false, y: false },
  });

  expect(result.status).toBe('FAIL');
  expect(result.diffs.length).toBeGreaterThan(0);

  const widthDiff = result.diffs.find((d: any) => d.property === 'width');
  expect(widthDiff).toBeDefined();
  expect(Math.abs(widthDiff!.figmaValue - widthDiff!.webValue)).toBeGreaterThan(100);
});
