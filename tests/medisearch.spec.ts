import { test, expect } from '@playwright/test';
import { Orchestrator } from '../src/orchestrator';
import * as dotenv from 'dotenv';

dotenv.config();

test.describe('MediSearch UI Fidelity', () => {
	const orchestrator = new Orchestrator();

	test('Validate Login Page Brand Header', async ({ page }) => {
		// 1. Target configuration
		const config = {
			figmaFileKey: 'nnvn4QoP2YKYrutiLSxEKH',
			figmaNodeId: '3:5',
			webUrl: 'http://localhost:4200/login',
			webSelector: '.brand',
			checks: { width: true, height: true, x: false, y: false },
		};

		// 2. Run validation
		const result = await orchestrator.run(page, config);

		// 3. Evaluation
		if (result.status === 'FAIL') {
			console.log('AI Analysis:', result.analysis);
		}

		expect(result.status).toBe('PASS');
	});

	test('Validate Landing Page after Login', async ({ page }) => {
		// 1. Automate Login
		await page.goto('http://localhost:4200/login');
		await page.fill('#username', 'admin');
		await page.fill('#password', 'admin');
		await page.click('.btn-login');
		await page.waitForURL('**/home');

		// 2. Target configuration for Landing Navbar
		const config = {
			figmaFileKey: 'nnvn4QoP2YKYrutiLSxEKH',
			figmaNodeId: '3:40',
			webUrl: 'http://localhost:4200/home',
			webSelector: '.navbar',
			checks: { width: true, height: true, x: true, y: true },
		};

		// 3. Run validation
		const result = await orchestrator.run(page, config);

		if (result.status === 'FAIL') {
			console.log('AI Analysis:', result.analysis);
		}

		expect(result.status).toBe('PASS');
	});
});
