import axios from 'axios';
import * as dotenv from 'dotenv';
import { CONFIG } from '../config';

dotenv.config();

async function explore() {
	const fileKey = CONFIG.figma.defaultFileKey;
	const apiKey = process.env.FIGMA_ACCESS_TOKEN;

	if (!apiKey) {
		console.error('FIGMA_ACCESS_TOKEN not found');
		return;
	}

	try {
		const response = await axios.get(
			`${CONFIG.figma.apiUrl}/files/${fileKey}`,
			{
				headers: {
					'X-Figma-Token': apiKey,
				},
			},
		);

		const document = response.data.document;

		function printNodes(node: any, depth = 0) {
			const indent = '  '.repeat(depth);
			const box = node.absoluteBoundingBox
				? `[x:${Math.round(node.absoluteBoundingBox.x)}, y:${Math.round(node.absoluteBoundingBox.y)}, w:${Math.round(node.absoluteBoundingBox.width)}, h:${Math.round(node.absoluteBoundingBox.height)}]`
				: '';
			console.log(
				`${indent}[${node.id}] ${node.name} (${node.type}) ${box}`,
			);
			if (node.children) {
				node.children.forEach((child: any) =>
					printNodes(child, depth + 1),
				);
			}
		}

		printNodes(document);
	} catch (error: any) {
		console.error('Error:', error.response?.data || error.message);
	}
}

explore();
