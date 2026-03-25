import * as readline from 'readline';
import * as dotenv from 'dotenv';
import { FigmaExtractor } from './extractor';
import { findNodeById, findAllNodesByName, formatNodeTable } from './find-node';
import { TestGenerator } from './test-generator';
import { FigmaNode } from '../types';
import { CONFIG } from '../config';

dotenv.config();

let rl: readline.Interface;

async function prompt(question: string): Promise<string> {
	return new Promise((resolve) => {
		rl.question(question, (answer) => resolve(answer.trim()));
	});
}

async function main() {
	rl = readline.createInterface({
		input: process.stdin,
		output: process.stdout,
		terminal: process.stdin.isTTY,
	});

	const extractor = new FigmaExtractor();
	const idFlag = process.argv.indexOf('--id');

	if (idFlag !== -1) {
		const nodeId = process.argv[idFlag + 1];
		if (!nodeId) {
			console.error('--id requires a value, e.g. --id 3:40');
			rl.close();
			process.exit(1);
		}
		console.log(`Using node ID: ${nodeId}`);
		const webSelector = await prompt('CSS selector: ');
		const webUrl =
			(await prompt(`Target URL (default: ${CONFIG.web.defaultUrl}): `)) ||
			CONFIG.web.defaultUrl;

		let skipAuth = false;
		if (webUrl.includes('/login')) {
			skipAuth = true;
		} else {
			const needsAuth = await prompt(
				'Requires authentication? (y/n, default: y): ',
			);
			skipAuth = needsAuth.toLowerCase() === 'n';
		}

		rl.close();
		TestGenerator.runFidelityTest({
			nodeId,
			webSelector,
			fileKey: CONFIG.figma.defaultFileKey,
			webUrl,
			loginUrl: CONFIG.web.login.url,
			skipAuth,
		});
		return;
	}

	console.log('Figma Component Finder');
	console.log('-----------------------------------------');

	const document = await extractor.fetchFullFile(CONFIG.figma.defaultFileKey, {
		forceRefresh: true,
	});
	if (!document) {
		console.error('Failed to fetch Figma document structure.');
		rl.close();
		process.exit(1);
	}

	while (true) {
		const input = await prompt('Enter component name: ');
		if (!input) {
			console.log('No input provided. Exiting.');
			rl.close();
			process.exit(0);
		}

		const matches = findAllNodesByName(document, input);
		if (matches.length === 0) {
			console.log(`No components found matching "${input}".`);
			continue;
		}

		console.log(
			`Found ${matches.length} match${matches.length > 1 ? 'es' : ''}:`,
		);
		console.log(formatNodeTable(matches));

		let chosenNode: FigmaNode | null | undefined = matches[0];
		if (matches.length > 1) {
			const pick = await prompt(
				'Multiple results found. Enter Node ID (or press Enter to search again): ',
			);
			if (!pick) continue;
			chosenNode = findNodeById(document, pick);
			if (!chosenNode) {
				console.log(`Node ID "${pick}" not found.`);
				continue;
			}
		}

		if (!chosenNode) {
			console.log('No node selected.');
			continue;
		}

		console.log(
			`Selected: [${chosenNode.id}] ${chosenNode.name} (${chosenNode.type})`,
		);
		const confirm = await prompt('Use this component for testing? (y/n): ');
		if (confirm.toLowerCase() !== 'y') continue;

		const webSelector = await prompt('CSS selector: ');
		const webUrl =
			(await prompt(`Target URL (default: ${CONFIG.web.defaultUrl}): `)) ||
			CONFIG.web.defaultUrl;

		let skipAuth = false;
		if (webUrl.includes('/login')) {
			skipAuth = true;
		} else {
			const needsAuth = await prompt(
				'Requires authentication? (y/n, default: y): ',
			);
			skipAuth = needsAuth.toLowerCase() === 'n';
		}

		rl.close();
		TestGenerator.runFidelityTest({
			nodeId: chosenNode!.id,
			webSelector,
			fileKey: CONFIG.figma.defaultFileKey,
			webUrl,
			loginUrl: CONFIG.web.login.url,
			skipAuth,
		});
		return;
	}
}

main().catch((err) => {
	console.error('Error:', err.message);
	rl?.close();
	process.exit(1);
});
