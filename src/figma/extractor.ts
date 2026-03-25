import axios from 'axios';
import { FigmaNode } from '../types';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { findNodeById } from './find-node';
import { CONFIG, STATIC_MOCKS } from '../config';

dotenv.config();

export class FigmaExtractor {
	private apiKey: string;

	constructor() {
		this.apiKey = process.env.FIGMA_ACCESS_TOKEN || '';
		if (!this.apiKey) {
			throw new Error(
				'FIGMA_ACCESS_TOKEN is not set in environment variables',
			);
		}
		if (!fs.existsSync(CONFIG.figma.cacheDir)) {
			fs.mkdirSync(CONFIG.figma.cacheDir, { recursive: true });
		}
	}

	private getCachePath(fileKey: string, nodeId: string): string {
		const safeNodeId = nodeId.replace(/:/g, '-');
		return path.join(CONFIG.figma.cacheDir, `${fileKey}_${safeNodeId}.json`);
	}

	private getFileCachePath(fileKey: string): string {
		return path.join(CONFIG.figma.cacheDir, `${fileKey}_full.json`);
	}

	async findNodeByName(
		fileKey: string,
		name: string,
		options: { caseSensitive?: boolean; partialMatch?: boolean } = {},
	): Promise<FigmaNode | null> {
		const { caseSensitive = false, partialMatch = false } = options;

		const file = await this.fetchFullFile(fileKey);
		if (!file) return null;

		const normalize = (s: string) => (caseSensitive ? s : s.toLowerCase());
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

		const normalize = (s: string) => (caseSensitive ? s : s.toLowerCase());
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

	async fetchFullFile(
		fileKey: string,
		options: { forceRefresh?: boolean } = {},
	): Promise<any | null> {
		const cachePath = this.getFileCachePath(fileKey);
		const { forceRefresh = false } = options;

		if (fs.existsSync(cachePath) && !forceRefresh) {
			try {
				return JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
			} catch (_) {}
		}

		try {
			console.log(`Fetching Figma file structure: ${fileKey}`);
			const response = await axios.get(
				`${CONFIG.figma.apiUrl}/files/${fileKey}`,
				{
					headers: { 'X-Figma-Token': this.apiKey },
				},
			);
			const document = response.data.document;
			fs.writeFileSync(cachePath, JSON.stringify(document, null, 2));
			return document;
		} catch (error) {
			if (axios.isAxiosError(error) && error.response?.status === 429) {
				console.warn('Figma API rate limit exceeded (429).');
			} else {
				console.warn(
					'Failed to fetch Figma structure:',
					(error as any).message,
				);
			}

			if (fs.existsSync(cachePath)) {
				console.log('Using cached Figma file structure.');
				try {
					return JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
				} catch (_) {}
			}
			return null;
		}
	}

	async getFileNodes(
		fileKey: string,
		nodeIds: string[],
	): Promise<FigmaNode[]> {
		const results: FigmaNode[] = [];
		const missingIds: string[] = [];

		for (const id of nodeIds) {
			const cachePath = this.getCachePath(fileKey, id);
			if (fs.existsSync(cachePath)) {
				try {
					const data = JSON.parse(
						fs.readFileSync(cachePath, 'utf-8'),
					);
					results.push(data);
					continue;
				} catch (_) {}
			}

			if (STATIC_MOCKS[id]) {
				console.log(`Using static mock for node: ${id}`);
				results.push(STATIC_MOCKS[id] as FigmaNode);
				continue;
			}

			missingIds.push(id);
		}

		if (missingIds.length > 0) {
			const fullFile = await this.fetchFullFile(fileKey);
			if (fullFile) {
				const foundInFull: string[] = [];
				for (const id of missingIds) {
					const node = findNodeById(fullFile, id);
					if (node) {
						results.push(node);
						foundInFull.push(id);
					}
				}

				foundInFull.forEach((id) => {
					const idx = missingIds.indexOf(id);
					if (idx !== -1) missingIds.splice(idx, 1);
				});
			}
		}

		if (missingIds.length === 0) return results;

		try {
			console.log(`Fetching ${missingIds.length} nodes from Figma API...`);
			const response = await axios.get(
				`${CONFIG.figma.apiUrl}/files/${fileKey}/nodes`,
				{
					params: { ids: missingIds.join(',') },
					headers: { 'X-Figma-Token': this.apiKey },
				},
			);

			const fetchedNodes = Object.values(response.data.nodes).map(
				(n: any) => {
					const node = n.document as FigmaNode;
					const cachePath = this.getCachePath(fileKey, node.id);
					fs.writeFileSync(cachePath, JSON.stringify(node, null, 2));
					return node;
				},
			);

			return [...results, ...fetchedNodes];
		} catch (error) {
			if (axios.isAxiosError(error) && error.response?.status === 429) {
				console.warn(
					'Figma API rate limit exceeded. Using cached results.',
				);
				return results;
			}
			console.error('Error fetching Figma nodes:', error);
			throw error;
		}
	}

	async getParentFrame(
		fileKey: string,
		nodeId: string,
	): Promise<FigmaNode | null> {
		try {
			const file = await this.fetchFullFile(fileKey);
			if (!file) return null;

			const findPath = (
				node: any,
				targetId: string,
				path: any[] = [],
			): any[] | null => {
				if (node.id === targetId) return [...path, node];
				if (node.children) {
					for (const child of node.children) {
						const found = findPath(child, targetId, [
							...path,
							node,
						]);
						if (found) return found;
					}
				}
				return null;
			};

			const nodePath = findPath(file, nodeId);
			if (!nodePath) return null;

			const topLevelFrame = nodePath.find(
				(n) =>
					n.type === 'FRAME' ||
					n.type === 'COMPONENT' ||
					n.type === 'COMPONENT_SET',
			);

			if (topLevelFrame) {
				console.log(
					`Identified top-level frame: "${topLevelFrame.name}" (${topLevelFrame.id})`,
				);
			}

			return topLevelFrame as FigmaNode;
		} catch (error) {
			console.error('Error identifying parent frame:', error);
			return null;
		}
	}

	async getImage(fileKey: string, nodeIds: string[]): Promise<string[]> {
		try {
			const response = await axios.get(
				`${CONFIG.figma.apiUrl}/images/${fileKey}`,
				{
					params: { ids: nodeIds.join(','), format: 'png', scale: 2 },
					headers: { 'X-Figma-Token': this.apiKey },
				},
			);
			return Object.values(response.data.images) as string[];
		} catch (error) {
			console.error('Error fetching Figma images:', error);
			throw error;
		}
	}
}
