import { DiffResult } from '../types';

export interface AIAnalysisRequest {
	figmaNode: any;
	webNode: any;
	diffs: DiffResult[];
	figmaScreenshot?: string; // Base64 or URL
	webScreenshot?: string; // Base64 or URL
}

export class AIReasoner {
	async analyzeMismatches(request: AIAnalysisRequest): Promise<string> {
		// This would normally call the Gemini API
		// For now, we'll return a placeholder logic
		const diffSummary = request.diffs
			.map(
				(d) =>
					`${d.property}: Figma(${d.figmaValue}) vs Web(${d.webValue})`,
			)
			.join('\n');

		return `AI Analysis of Diffs:\n${diffSummary}\n\nSuggested Fix: Check the CSS properties for ${request.diffs[0]?.property || 'layout'}.`;
	}
}
