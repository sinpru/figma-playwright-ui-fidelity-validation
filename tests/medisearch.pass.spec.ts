import { test, expect } from '@playwright/test';
import { Orchestrator } from '../src/orchestrator';
import * as dotenv from 'dotenv';

dotenv.config();

test('TC-PASS: Landing navbar matches Figma Header node', async ({ page }) => {
  const orchestrator = new Orchestrator();

  await page.goto('http://localhost:4200/login');
  await page.fill('#username', 'admin');
  await page.fill('#password', 'admin');
  await page.click('.btn-login');
  await page.waitForURL('**/home');

  await page.setViewportSize({ width: 1681, height: 1024 });

  const result = await orchestrator.run(page, {
    figmaFileKey: 'nnvn4QoP2YKYrutiLSxEKH',
    figmaNodeId: '3:40',
    webUrl: 'http://localhost:4200/home',
    webSelector: '.navbar',
    checks: { width: false, height: true, x: false, y: false },
  });

  expect(result.status).toBe('PASS');
});
