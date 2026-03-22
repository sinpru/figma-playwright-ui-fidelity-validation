import { Page } from '@playwright/test';
import { FigmaExtractor } from './figma/extractor';
import { WebCrawler } from './web/crawler';
import { DiffEngine } from './diff/engine';
import { AIReasoner } from './ai/reasoner';

export interface OrchestratorConfig {
	figmaFileKey: string;
	figmaNodeId: string;
	webUrl: string;
	webSelector: string;
}

export class Orchestrator {
	private figma: FigmaExtractor;
	private crawler: WebCrawler;
	private diffEngine: DiffEngine;
	private ai: AIReasoner;

	constructor() {
		this.figma = new FigmaExtractor();
		this.crawler = new WebCrawler();
		this.diffEngine = new DiffEngine();
		this.ai = new AIReasoner();
	}

	async run(page: Page, config: OrchestratorConfig) {
		console.log(`Starting fidelity check for ${config.webUrl}...`);

		// 1. Fetch Design Data
		const figmaNodes = await this.figma.getFileNodes(config.figmaFileKey, [
			config.figmaNodeId,
		]);
		const figmaNode = figmaNodes[0];

		if (!figmaNode) {
			throw new Error(`Figma node ${config.figmaNodeId} not found`);
		}

		console.log(`Fetched Figma Node: "${figmaNode.name}" (Type: ${figmaNode.type})`);

		// 2. Extract Runtime Data
		await page.goto(config.webUrl);
		const webNode = await this.crawler.extractData(
			page,
			config.webSelector,
		);

		// 3. Perform Deterministic Diff
		const diffs = this.diffEngine.compare(figmaNode, webNode);

		if (diffs.length === 0) {
			console.log(
				'Fidelity Check PASSED: Design and implementation match.',
			);
			return { status: 'PASS', diffs: [] };
		}

		// 4. AI Reasoning (if diffs exist)
		console.warn(
			`Detected ${diffs.length} mismatches. Invoking AI Reasoning...`,
		);

		// In a real implementation, we would take screenshots here
		// const webScreenshot = await page.screenshot({ path: 'web-state.png' });

		const analysis = await this.ai.analyzeMismatches({
			figmaNode,
			webNode,
			diffs,
		});

		return {
			status: 'FAIL',
			diffs,
			analysis,
		};
	}
}
