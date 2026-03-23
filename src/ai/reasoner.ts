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

		const DIFF_TO_STYLE_KEYS: Record<string, string[]> = {
			height: ['height', 'padding', 'lineHeight', 'fontSize'],
			width: ['width', 'padding', 'margin'],
			x: ['margin', 'padding'],
			y: ['margin', 'padding', 'lineHeight'],
			color: ['color', 'backgroundColor'],
		};

		const computedStyle = request.webNode.computedStyle as Record<
			string,
			string
		>;

		const relevantStyle = request.diffs.reduce(
			(acc, diff) => {
				const keys = DIFF_TO_STYLE_KEYS[diff.property] ?? [];
				keys.forEach((key) => {
					if (computedStyle[key]) acc[key] = computedStyle[key];
				});
				return acc;
			},
			{} as Record<string, string>,
		);

		const strippedFigma = {
			id: request.figmaNode.id,
			name: request.figmaNode.name,
			type: request.figmaNode.type,
			absoluteBoundingBox: request.figmaNode.absoluteBoundingBox,
			style: request.figmaNode.style ?? null,
		};

		const strippedWeb = {
			tagName: request.webNode.tagName,
			testId: request.webNode.testId ?? null,
			boundingBox: request.webNode.boundingBox,
			relevantComputedStyle: relevantStyle,
			childrenBoundingBoxes:
				request.webNode.children?.map((child: any) => ({
					tagName: child.tagName,
					height: child.boundingBox.height,
					width: child.boundingBox.width,
				})) ?? [],
		};

		const prompt = `You are a Senior UI/UX Engineer reviewing an automated Figma-to-web fidelity check.

CONTEXT (already handled — do NOT re-explain these):
- Coordinates have already been normalized: Figma canvas-space coords are subtracted from the parent frame origin, so position values are already frame-relative.
- A scale factor has already been applied to account for viewport vs Figma frame width differences.
- The diffs below reflect REAL implementation gaps, not coordinate system artifacts.

FIGMA NODE:
${JSON.stringify(strippedFigma, null, 2)}

WEB ELEMENT:
${JSON.stringify(strippedWeb, null, 2)}

DETECTED DIFFS (already scaled and normalized):
${JSON.stringify(request.diffs, null, 2)}

YOUR TASK:
1. For each diff, identify the root cause by referencing the actual relevantComputedStyle values above.
2. If a hardcoded value is the cause (e.g. height: 62px), say so explicitly.
3. Provide a COMPLETE CSS fix that:
   - Removes the hardcoded value
   - Replaces it with the correct approach (e.g. padding-driven height, auto height)
   - Shows the exact before/after CSS block
   - For padding calculation, use the ACTUAL content height from childrenBoundingBoxes above,
     NOT an estimate from font size. Formula: (figmaHeight - tallestChildHeight) / 2
4. Be concise. No generic advice. No mentions of coordinate systems or Playwright viewport config.`;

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
