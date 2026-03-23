import { FigmaNode, WebNode, DiffResult, DiffContext } from '../types';

export class DiffEngine {
	compare(
		figma: FigmaNode,
		web: WebNode,
		context: DiffContext = { scaleFactor: 1 },
	): DiffResult[] {
		const results: DiffResult[] = [];

		if (!figma.absoluteBoundingBox) {
			console.warn(
				`Figma node ${figma.id} is missing absoluteBoundingBox. Type: ${figma.type}`,
			);
			return results;
		}

		if (!web.boundingBox) {
			console.warn(`Web node ${web.tagName} is missing boundingBox.`);
			return results;
		}

		const parent = context.parentFrame;

		// ─── COORDINATE NORMALIZATION ────────────────────────────────────────
		// Figma absoluteBoundingBox is always in global canvas space.
		// We must subtract the parent frame's origin to get frame-relative coords,
		// which is what the browser reports (relative to the viewport).
		//
		// If no parent frame is available, we can't normalize → skip position checks.
		if (!parent) {
			console.warn(
				`No parent frame provided for node ${figma.id}. Skipping position checks.`,
			);
		}

		const parentX = parent?.absoluteBoundingBox.x ?? 0;
		const parentY = parent?.absoluteBoundingBox.y ?? 0;
		const parentWidth =
			parent?.absoluteBoundingBox.width ??
			figma.absoluteBoundingBox.width;

		// Frame-relative Figma coordinates (what the web should match)
		const figmaRelX = figma.absoluteBoundingBox.x - parentX;
		const figmaRelY = figma.absoluteBoundingBox.y - parentY;
		const figmaWidth = figma.absoluteBoundingBox.width;
		const figmaHeight = figma.absoluteBoundingBox.height;

		// ─── SCALE FACTOR ───────────────────────────────────────────────────
		// The web may render at a different viewport width than the Figma frame.
		// e.g. Figma frame = 1681px, browser viewport = 1440px
		// We derive the true scale from the parent frame vs the web viewport.
		//
		// web.boundingBox.x/y/width/height are already in web (viewport) pixels.
		// We scale the Figma values down proportionally to compare apples-to-apples.
		const webViewportWidth =
			context.webViewportWidth ?? web.boundingBox.width;
		const scaleFactor =
			parentWidth > 0 ? webViewportWidth / parentWidth : 1;

		const scaledFigmaWidth = figmaWidth * scaleFactor;
		const scaledFigmaHeight = figmaHeight * scaleFactor;
		const scaledFigmaX = figmaRelX * scaleFactor;
		const scaledFigmaY = figmaRelY * scaleFactor;

		console.log(`[DiffEngine] Parent origin: (${parentX}, ${parentY})`);
		console.log(
			`[DiffEngine] Figma relative coords: (${figmaRelX}, ${figmaRelY})`,
		);
		console.log(
			`[DiffEngine] Scale factor (${parentWidth}px → ${webViewportWidth}px): ${scaleFactor.toFixed(4)}`,
		);
		console.log(
			`[DiffEngine] Scaled Figma: w=${scaledFigmaWidth.toFixed(1)} h=${scaledFigmaHeight.toFixed(1)} x=${scaledFigmaX.toFixed(1)} y=${scaledFigmaY.toFixed(1)}`,
		);
		console.log(
			`[DiffEngine] Web actual:   w=${web.boundingBox.width} h=${web.boundingBox.height} x=${web.boundingBox.x} y=${web.boundingBox.y}`,
		);

		// ─── TOLERANCE ──────────────────────────────────────────────────────
		// Fixed pixel tolerance for position (x/y are less strict).
		// For dimensions (w/h) we use a percentage-based tolerance relative to
		// the Figma value so that scaling differences don't produce false failures.
		const POSITION_TOLERANCE = 2.0; // px — stricter for layout position
		const DIMENSION_TOLERANCE_PCT = 0.02; // 2% of figma value — accounts for responsive scaling rounding

		const widthTolerance = Math.max(
			2.0,
			scaledFigmaWidth * DIMENSION_TOLERANCE_PCT,
		);
		const heightTolerance = Math.max(
			2.0,
			scaledFigmaHeight * DIMENSION_TOLERANCE_PCT,
		);

		// ─── CHECKS CONFIG ──────────────────────────────────────────────────
		// Controls which properties are compared. Y is off by default because
		// Figma y is frame-relative while web y is viewport-relative — only
		// meaningful for elements at the very top of the page (e.g. navbars).
		const checks = {
			width: context.checks?.width ?? true,
			height: context.checks?.height ?? true,
			x: context.checks?.x ?? true,
			y: context.checks?.y ?? false,
		};

		// ─── CENTERING DETECTION ────────────────────────────────────────────
		// Compare center points, not origins.
		// Figma elements can have negative x (bleeds/shadows) while still being
		// visually centered — the center point is what matters for layout intent.
		const figmaCenterX = scaledFigmaX + scaledFigmaWidth / 2;
		const webCenterX = web.boundingBox.x + web.boundingBox.width / 2;
		const viewportCenterX = webViewportWidth / 2;

		const figmaIsCentered = Math.abs(figmaCenterX - viewportCenterX) < 10;
		const webIsCentered = Math.abs(webCenterX - viewportCenterX) < 10;
		const isCentered = figmaIsCentered && webIsCentered;

		// ─── COMPARISONS ────────────────────────────────────────────────────

		// Width
		if (
			checks.width &&
			Math.abs(scaledFigmaWidth - web.boundingBox.width) > widthTolerance
		) {
			results.push({
				nodeId: figma.id,
				property: 'width',
				figmaValue: scaledFigmaWidth,
				webValue: web.boundingBox.width,
				severity: 'Medium',
			});
		}

		// Height
		if (
			checks.height &&
			Math.abs(scaledFigmaHeight - web.boundingBox.height) >
				heightTolerance
		) {
			results.push({
				nodeId: figma.id,
				property: 'height',
				figmaValue: scaledFigmaHeight,
				webValue: web.boundingBox.height,
				severity: 'Medium',
			});
		}

		// X position — skip if both are centered (centering already matches intent)
		const figmaXIsReliable = figmaRelX >= 0;
		if (checks.x && parent && figmaXIsReliable && !isCentered) {
			if (
				Math.abs(scaledFigmaX - web.boundingBox.x) > POSITION_TOLERANCE
			) {
				results.push({
					nodeId: figma.id,
					property: 'x',
					figmaValue: scaledFigmaX,
					webValue: web.boundingBox.x,
					severity: 'Low',
				});
			}
		}

		// Y position
		if (checks.y && parent) {
			if (
				Math.abs(scaledFigmaY - web.boundingBox.y) > POSITION_TOLERANCE
			) {
				results.push({
					nodeId: figma.id,
					property: 'y',
					figmaValue: scaledFigmaY,
					webValue: web.boundingBox.y,
					severity: 'Low',
				});
			}
		}

		return results;
	}

	private normalizeFigmaColor(fill: any): string {
		if (!fill || fill.type !== 'SOLID') return '';
		const { r, g, b, a } = fill.color;
		return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
	}
}
