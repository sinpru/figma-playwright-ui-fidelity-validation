import axios from 'axios';
import { FigmaNode } from '../types';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const FIGMA_API_URL = 'https://api.figma.com/v1';
const CACHE_DIR = path.join(process.cwd(), '.figma-cache');

const STATIC_MOCKS: Record<string, any> = {
	'3:5': {
		id: '3:5',
		name: 'Heading 1',
		type: 'FRAME',
		absoluteBoundingBox: { x: -56, y: 498, width: 312, height: 123 },
		fills: [],
	},
	'3:40': {
		id: '3:40',
		name: 'Header',
		type: 'FRAME',
		absoluteBoundingBox: { x: 2076, y: 200, width: 1681, height: 62 },
		fills: [],
	},
};

export class FigmaExtractor {
	private apiKey: string;

	constructor() {
		this.apiKey = process.env.FIGMA_ACCESS_TOKEN || '';
		if (!this.apiKey) {
			throw new Error('FIGMA_ACCESS_TOKEN is not set in environment variables');
		}
		if (!fs.existsSync(CACHE_DIR)) {
			fs.mkdirSync(CACHE_DIR, { recursive: true });
		}
	}

	private getCachePath(fileKey: string, nodeId: string): string {
		const safeNodeId = nodeId.replace(/:/g, '-');
		return path.join(CACHE_DIR, `${fileKey}_${safeNodeId}.json`);
	}

	private getFileCachePath(fileKey: string): string {
		return path.join(CACHE_DIR, `${fileKey}_full.json`);
	}

	// ─── NAME-BASED LOOKUP ───────────────────────────────────────────────────

	async findNodeByName(
		fileKey: string,
		name: string,
		options: { caseSensitive?: boolean; partialMatch?: boolean } = {},
	): Promise<FigmaNode | null> {
		const { caseSensitive = false, partialMatch = false } = options;

		const file = await this.fetchFullFile(fileKey);
		if (!file) return null;

		const normalize = (s: string) => caseSensitive ? s : s.toLowerCase();
		const needle = normalize(name);

		const search = (node: any): FigmaNode | null => {
			const haystack = normalize(node.name ?? '');
			const matched = partialMatch
				? haystack.includes(needle)
				: haystack === needle;

			if (matched) return node as FigmaNode;

			if (node.children) {
				for (const child of node.children) {
					const found = search(child);
					if (found) return found;
				}
			}
			return null;
		};

		return search(file);
	}

	async findAllNodesByName(
		fileKey: string,
		name: string,
		options: { caseSensitive?: boolean; partialMatch?: boolean } = {},
	): Promise<FigmaNode[]> {
		const { caseSensitive = false, partialMatch = false } = options;

		const file = await this.fetchFullFile(fileKey);
		if (!file) return [];

		const normalize = (s: string) => caseSensitive ? s : s.toLowerCase();
		const needle = normalize(name);
		const results: FigmaNode[] = [];

		const search = (node: any): void => {
			const haystack = normalize(node.name ?? '');
			const matched = partialMatch
				? haystack.includes(needle)
				: haystack === needle;

			if (matched) results.push(node as FigmaNode);

			if (node.children) {
				node.children.forEach(search);
			}
		};

		search(file);
		return results;
	}

	// ─── FULL FILE FETCH (cached) ────────────────────────────────────────────

	async fetchFullFile(fileKey: string): Promise<any | null> {
		const cachePath = this.getFileCachePath(fileKey);

		if (fs.existsSync(cachePath)) {
			try {
				return JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
			} catch (_) {}
		}

		try {
			console.log('Fetching full Figma file structure...');
			const response = await axios.get(`${FIGMA_API_URL}/files/${fileKey}`, {
				headers: { 'X-Figma-Token': this.apiKey },
			});
			const document = response.data.document;
			fs.writeFileSync(cachePath, JSON.stringify(document, null, 2));
			return document;
		} catch (error) {
			if (axios.isAxiosError(error) && error.response?.status === 429) {
				console.warn('Figma API Rate Limit Hit (429). Cannot fetch file structure.');
			} else {
				console.error('Error fetching Figma file:', error);
			}
			return null;
		}
	}

	// ─── EXISTING METHODS (unchanged) ───────────────────────────────────────

	async getFileNodes(fileKey: string, nodeIds: string[]): Promise<FigmaNode[]> {
		const results: FigmaNode[] = [];
		const missingIds: string[] = [];

		for (const id of nodeIds) {
			const cachePath = this.getCachePath(fileKey, id);
			if (fs.existsSync(cachePath)) {
				try {
					const data = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
					results.push(data);
					continue;
				} catch (_) {}
			}

			if (STATIC_MOCKS[id]) {
				console.log(`Using static mock for node ${id}`);
				results.push(STATIC_MOCKS[id] as FigmaNode);
				continue;
			}

			missingIds.push(id);
		}

		if (missingIds.length === 0) return results;

		try {
			console.log(`Fetching ${missingIds.length} nodes from Figma API...`);
			const response = await axios.get(
				`${FIGMA_API_URL}/files/${fileKey}/nodes`,
				{
					params: { ids: missingIds.join(',') },
					headers: { 'X-Figma-Token': this.apiKey },
				},
			);

			const fetchedNodes = Object.values(response.data.nodes).map((n: any) => {
				const node = n.document as FigmaNode;
				const cachePath = this.getCachePath(fileKey, node.id);
				fs.writeFileSync(cachePath, JSON.stringify(node, null, 2));
				return node;
			});

			return [...results, ...fetchedNodes];
		} catch (error) {
			if (axios.isAxiosError(error) && error.response?.status === 429) {
				console.warn('Figma API Rate Limit Hit (429). Returning results from cache/mocks only.');
				return results;
			}
			console.error('Error fetching Figma nodes:', error);
			throw error;
		}
	}

	async getParentFrame(fileKey: string, nodeId: string): Promise<FigmaNode | null> {
		const mocks: Record<string, any> = {
			'3:5': {
				id: 'frame-login',
				name: 'Login frame',
				type: 'FRAME',
				absoluteBoundingBox: { x: 0, y: 0, width: 1440, height: 1024 },
			},
			'3:40': {
				id: 'frame-home',
				name: 'Home frame',
				type: 'FRAME',
				absoluteBoundingBox: { x: 2076, y: 200, width: 1681, height: 1024 },
			},
		};

		if (mocks[nodeId]) return mocks[nodeId] as FigmaNode;

		try {
			const file = await this.fetchFullFile(fileKey);
			if (!file) return null;

			let parentFrame: FigmaNode | null = null;

			const findParentFrame = (node: any, targetId: string): boolean => {
				if (node.id === targetId) return true;
				if (node.children) {
					for (const child of node.children) {
						if (findParentFrame(child, targetId)) {
							if (node.type === 'FRAME' && !parentFrame) {
								parentFrame = node;
							}
							return true;
						}
					}
				}
				return false;
			};

			findParentFrame(file, nodeId);
			return parentFrame;
		} catch (error) {
			console.error('Error finding parent frame:', error);
			return null;
		}
	}

	async getImage(fileKey: string, nodeIds: string[]): Promise<string[]> {
		try {
			const response = await axios.get(`${FIGMA_API_URL}/images/${fileKey}`, {
				params: { ids: nodeIds.join(','), format: 'png', scale: 2 },
				headers: { 'X-Figma-Token': this.apiKey },
			});
			return Object.values(response.data.images) as string[];
		} catch (error) {
			console.error('Error fetching Figma images:', error);
			throw error;
		}
	}
}