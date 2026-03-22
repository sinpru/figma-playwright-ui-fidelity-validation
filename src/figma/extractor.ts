import axios from 'axios';
import { FigmaNode } from '../types';
import * as dotenv from 'dotenv';

dotenv.config();

const FIGMA_API_URL = 'https://api.figma.com/v1';

export class FigmaExtractor {
	private apiKey: string;

	constructor() {
		this.apiKey = process.env.FIGMA_ACCESS_TOKEN || '';
		if (!this.apiKey) {
			throw new Error(
				'FIGMA_ACCESS_TOKEN is not set in environment variables',
			);
		}
	}

	async getFileNodes(
		fileKey: string,
		nodeIds: string[],
	): Promise<FigmaNode[]> {
		try {
			const response = await axios.get(
				`${FIGMA_API_URL}/files/${fileKey}/nodes`,
				{
					params: {
						ids: nodeIds.join(','),
					},
					headers: {
						'X-Figma-Token': this.apiKey,
					},
				},
			);

			return Object.values(response.data.nodes).map(
				(n: any) => n.document as FigmaNode,
			);
		} catch (error) {
			console.error('Error fetching Figma nodes:', error);
			throw error;
		}
	}

	async getImage(fileKey: string, nodeIds: string[]): Promise<string[]> {
		try {
			const response = await axios.get(
				`${FIGMA_API_URL}/images/${fileKey}`,
				{
					params: {
						ids: nodeIds.join(','),
						format: 'png',
						scale: 2,
					},
					headers: {
						'X-Figma-Token': this.apiKey,
					},
				},
			);

			return Object.values(response.data.images) as string[];
		} catch (error) {
			console.error('Error fetching Figma images:', error);
			throw error;
		}
	}
}
