import { FigmaNode, WebNode, DiffResult } from '../types';

export class DiffEngine {
	compare(figma: FigmaNode, web: WebNode): DiffResult[] {
		const results: DiffResult[] = [];

		if (!figma.absoluteBoundingBox) {
			console.warn(`Figma node ${figma.id} is missing absoluteBoundingBox. Type: ${figma.type}`);
			return results;
		}

		if (!web.boundingBox) {
			console.warn(`Web node ${web.tagName} is missing boundingBox.`);
			return results;
		}

		// Compare dimensions
		if (
			Math.abs(figma.absoluteBoundingBox.width - web.boundingBox.width) >
			1
		) {
			results.push({
				nodeId: figma.id,
				property: 'width',
				figmaValue: figma.absoluteBoundingBox.width,
				webValue: web.boundingBox.width,
				severity: 'Medium',
			});
		}

		if (
			Math.abs(
				figma.absoluteBoundingBox.height - web.boundingBox.height,
			) > 1
		) {
			results.push({
				nodeId: figma.id,
				property: 'height',
				figmaValue: figma.absoluteBoundingBox.height,
				webValue: web.boundingBox.height,
				severity: 'Medium',
			});
		}

		// Add more comparison logic here (colors, typography, etc.)

		return results;
	}

	// Helper to normalize Figma RGBA to CSS rgba
	private normalizeFigmaColor(fill: any): string {
		if (!fill || fill.type !== 'SOLID') return '';
		const { r, g, b, a } = fill.color;
		return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
	}
}
