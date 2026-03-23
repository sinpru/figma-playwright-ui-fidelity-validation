import axios from 'axios';
import { AIAnalysisRequest, DiffResult } from '../types';
import * as dotenv from 'dotenv';

dotenv.config();

export class AIReasoner {
	private apiKey: string;
	private apiUrl: string;

	constructor() {
		this.apiKey = process.env.GEMINI_API_KEY || '';
		this.apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent`;
	}

	async analyzeMismatches(request: AIAnalysisRequest): Promise<string> {
		if (!this.apiKey) {
			console.warn(
				'GEMINI_API_KEY not found. Falling back to simple analysis.',
			);
			return this.simpleAnalysis(request.diffs);
		}

		const prompt = `
You are a Senior UI/UX Engineer and Playwright expert. 
You are analyzing a fidelity mismatch between a Figma design and a web implementation.

FIGMA NODE DATA:
${JSON.stringify(request.figmaNode, null, 2)}

WEB ELEMENT DATA:
${JSON.stringify(request.webNode, null, 2)}

DETECTED DIFFS:
${JSON.stringify(request.diffs, null, 2)}

TASK:
1. Explain WHY these mismatches might be happening (e.g., "The Figma node is a text element but the selector is a container", "Padding mismatch", etc.).
2. Provide a specific fix (CSS code or code change).
3. Be concise.

Return your response in a clear, professional tone.
`;

		try {
			const response = await axios.post(
				this.apiUrl,
				{
					contents: [
						{
							parts: [{ text: prompt }],
						},
					],
				},
				{
					headers: {
						'Content-Type': 'application/json',
						'x-goog-api-key': this.apiKey,
					},
				},
			);

			const text = response.data.candidates[0].content.parts[0].text;
			return `AI Analysis of Diffs:\n${text}`;
		} catch (error) {
			console.error('Error calling Gemini API:', error);
			return this.simpleAnalysis(request.diffs);
		}
	}

	private simpleAnalysis(diffs: DiffResult[]): string {
		const diffSummary = diffs
			.map(
				(d) =>
					`${d.property}: Figma(${d.figmaValue}) vs Web(${d.webValue})`,
			)
			.join('\n');

		return `Simple Analysis of Diffs:\n${diffSummary}\n\nSuggested Fix: Manual review required. Check your selectors and CSS values.`;
	}
}
