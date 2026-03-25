import * as readline from 'readline';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as childProcess from 'child_process';
import axios from 'axios';

dotenv.config();

const FILE_KEY = 'nnvn4QoP2YKYrutiLSxEKH';
const FIGMA_API_URL = 'https://api.figma.com/v1';
const CACHE_DIR = path.join(process.cwd(), '.figma-cache');

const DEFAULTS = {
	webUrl:           'http://localhost:4200/home',
	loginUrl:         'http://localhost:4200/login',
	loginUsername:    'admin',
	loginPassword:    'admin',
	usernameSelector: '#username',
	passwordSelector: '#password',
	submitSelector:   '.btn-login',
	waitUrl:          '**/home',
};

// ── Figma helpers ─────────────────────────────────────────────────────────────

async function fetchFullFile(fileKey: string): Promise<any> {
	const cachePath = path.join(CACHE_DIR, `${fileKey}_full.json`);
	if (fs.existsSync(cachePath)) {
		try { return JSON.parse(fs.readFileSync(cachePath, 'utf-8')); } catch (_) {}
	}
	console.log('Fetching Figma file structure (will be cached for next time)...');
	const response = await axios.get(`${FIGMA_API_URL}/files/${fileKey}`, {
		headers: { 'X-Figma-Token': process.env.FIGMA_ACCESS_TOKEN || '' },
	});
	if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
	fs.writeFileSync(cachePath, JSON.stringify(response.data.document, null, 2));
	return response.data.document;
}

function findAllByName(root: any, name: string): any[] {
	const needle = name.toLowerCase();
	const results: any[] = [];
	const search = (node: any): void => {
		if ((node.name ?? '').toLowerCase().includes(needle)) results.push(node);
		node.children?.forEach(search);
	};
	search(root);
	return results;
}

function findById(root: any, id: string): any | null {
	if (root.id === id) return root;
	for (const child of root.children ?? []) {
		const found = findById(child, id);
		if (found) return found;
	}
	return null;
}

function printTable(matches: any[]) {
	console.log('');
	console.log('  Node ID  | Type          | Name                          | W x H');
	console.log('  ---------|---------------|-------------------------------|------------');
	matches.forEach((node: any) => {
		const box = node.absoluteBoundingBox;
		const dims = box ? `${Math.round(box.width)} x ${Math.round(box.height)}` : 'n/a';
		console.log(`  ${node.id.padEnd(8)} | ${node.type.padEnd(13)} | ${node.name.padEnd(29)} | ${dims}`);
	});
}

// ── Prompt helper ─────────────────────────────────────────────────────────────

let rl: readline.Interface;

function prompt(question: string): Promise<string> {
	return new Promise((resolve) => {
		rl.question(question, (answer) => resolve(answer.trim()));
	});
}

// ── Test runner ───────────────────────────────────────────────────────────────

function runTest(nodeId: string, webSelector: string) {
	const tempSpec = path.join(process.cwd(), 'tests', '_interactive.spec.ts');

	const specContent = `
import { test, expect } from '@playwright/test';
import { Orchestrator } from '../src/orchestrator';
import * as dotenv from 'dotenv';
dotenv.config();

test('Interactive fidelity check', async ({ page }) => {
  const orchestrator = new Orchestrator();

  await page.goto('${DEFAULTS.loginUrl}');
  await page.fill('${DEFAULTS.usernameSelector}', '${DEFAULTS.loginUsername}');
  await page.fill('${DEFAULTS.passwordSelector}', '${DEFAULTS.loginPassword}');
  await page.click('${DEFAULTS.submitSelector}');
  await page.waitForURL('${DEFAULTS.waitUrl}');

  const result = await orchestrator.run(page, {
    figmaFileKey: '${FILE_KEY}',
    figmaNodeId: '${nodeId}',
    webUrl: '${DEFAULTS.webUrl}',
    webSelector: '${webSelector}',
  });

  console.log('\\n📊 Result:', result.status);
  if (result.diffs?.length) {
    result.diffs.forEach((d: any) => {
      console.log(\`  \${d.property}: figma=\${d.figmaValue} web=\${d.webValue}\`);
    });
  }
  expect(result.status).toBeDefined();
});
`.trim();

	fs.writeFileSync(tempSpec, specContent);
	console.log('\n🚀 Running fidelity check...\n');

	const proc = childProcess.spawnSync(
		'pnpm',
		['run', 'test', 'tests/_interactive.spec.ts'],
		{ stdio: 'inherit', shell: true },
	);

	fs.unlinkSync(tempSpec);
	process.exit(proc.status ?? 0);
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
	rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });

	const idFlag = process.argv.indexOf('--id');

	// ── Mode 1: --id flag → skip straight to test ────────────────────────
	if (idFlag !== -1) {
		const nodeId = process.argv[idFlag + 1];
		if (!nodeId) {
			console.error('❌ --id requires a value, e.g. --id 3:40');
			rl.close(); process.exit(1);
		}
		console.log(`\n⚡ Using node ID: ${nodeId}`);
		const webSelector = await prompt('CSS selector (e.g. .navbar): ');
		rl.close();
		runTest(nodeId, webSelector);
		return;
	}

	// ── Mode 2: interactive name search ───────────────────────────────────
	console.log('\n🔍 Figma Component Finder');
	console.log('─────────────────────────────────────────');

	const document = await fetchFullFile(FILE_KEY);

	while (true) {
		const input = await prompt('\nEnter component name (or part of it): ');
		if (!input) { console.log('No input provided. Exiting.'); rl.close(); process.exit(0); }

		const matches = findAllByName(document, input);
		if (matches.length === 0) {
			console.log(`❌ No components found matching "${input}". Try again.`);
			continue;
		}

		console.log(`\n✅ Found ${matches.length} match${matches.length > 1 ? 'es' : ''}:`);
		printTable(matches);

		let chosenNode = matches[0];
		if (matches.length > 1) {
			const pick = await prompt('\nMultiple results found. Enter Node ID to use (or press Enter to search again): ');
			if (!pick) continue;
			chosenNode = findById(document, pick);
			if (!chosenNode) {
				console.log(`❌ Node ID "${pick}" not found. Try again.`);
				continue;
			}
		}

		console.log(`\n→ Selected: [${chosenNode.id}] ${chosenNode.name} (${chosenNode.type})`);
		const confirm = await prompt('Use this component for testing? (y/n): ');
		if (confirm.toLowerCase() !== 'y') continue;

		const webSelector = await prompt('CSS selector (e.g. .navbar): ');
		rl.close();
		runTest(chosenNode.id, webSelector);
		return;
	}
}

main().catch((err) => {
	console.error('Error:', err.message);
	rl?.close();
	process.exit(1);
});