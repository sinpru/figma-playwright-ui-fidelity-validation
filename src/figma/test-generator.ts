import * as fs from 'fs';
import * as path from 'path';
import * as childProcess from 'child_process';
import { CONFIG } from '../config';

export interface TestOptions {
	nodeId: string;
	webSelector: string;
	fileKey: string;
	webUrl?: string;
	loginUrl?: string;
	loginUsername?: string;
	loginPassword?: string;
	usernameSelector?: string;
	passwordSelector?: string;
	submitSelector?: string;
	waitUrl?: string;
	skipAuth?: boolean;
}

const DEFAULTS = {
	webUrl: CONFIG.web.defaultUrl,
	loginUrl: CONFIG.web.login.url,
	loginUsername: CONFIG.web.login.username,
	loginPassword: CONFIG.web.login.password,
	usernameSelector: CONFIG.web.login.usernameSelector,
	passwordSelector: CONFIG.web.login.passwordSelector,
	submitSelector: CONFIG.web.login.submitSelector,
	waitUrl: CONFIG.web.login.waitUrl,
};

export class TestGenerator {
	/**
	 * Generates a temporary spec file, runs it using Playwright, and cleans up.
	 */
	public static runFidelityTest(options: TestOptions): void {
		const tempSpec = path.join(
			process.cwd(),
			'tests',
			`_interactive_${Date.now()}.spec.ts`,
		);
		const config = { ...DEFAULTS, ...options };

		const skipAuth = config.skipAuth ?? config.webUrl === config.loginUrl;

		const authBlock = skipAuth
			? `await page.goto('${config.webUrl}');`
			: `
  await page.goto('${config.loginUrl}');
  await page.fill('${config.usernameSelector}', '${config.loginUsername}');
  await page.fill('${config.passwordSelector}', '${config.loginPassword}');
  await page.click('${config.submitSelector}');
  await page.waitForURL('${config.waitUrl}');
`;

		const specContent = `
import { test, expect } from '@playwright/test';
import { Orchestrator } from '../src/orchestrator';
import * as dotenv from 'dotenv';
dotenv.config();

test('Interactive fidelity check', async ({ page }) => {
  const orchestrator = new Orchestrator();

  ${authBlock}

  const result = await orchestrator.run(page, {
    figmaFileKey: '${config.fileKey}',
    figmaNodeId: '${config.nodeId}',
    webUrl: '${config.webUrl}',
    webSelector: '${config.webSelector}',
  });

  console.log('\\nResult Status:', result.status);
  if (result.diffs?.length) {
    result.diffs.forEach((d: any) => {
      console.log(\`  \${d.property}: figma=\${d.figmaValue} web=\${d.webValue}\`);
    });
  }
  expect(result.status).toBeDefined();
});
`.trim();

		try {
			if (!fs.existsSync(path.dirname(tempSpec))) {
				fs.mkdirSync(path.dirname(tempSpec), { recursive: true });
			}
			fs.writeFileSync(tempSpec, specContent);
			console.log(`Running fidelity check for node ${config.nodeId}...`);

			const proc = childProcess.spawnSync(
				'pnpm',
				['run', 'test', tempSpec],
				{ stdio: 'inherit', shell: true },
			);

			if (proc.status !== 0) {
				console.error(
					`Playwright test failed with exit code ${proc.status}`,
				);
			}
		} finally {
			if (fs.existsSync(tempSpec)) {
				fs.unlinkSync(tempSpec);
			}
		}
	}
}
