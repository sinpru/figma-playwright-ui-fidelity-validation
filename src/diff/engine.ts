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

		// Figma absoluteBoundingBox is in global canvas space.
		// We subtract the parent frame's origin to get frame-relative coordinates,
		// matching the browser's viewport-relative reporting.
		if (!parent) {
			console.warn(
				`No parent frame provided for node ${figma.id}. Skipping position checks.`,
			);
		}

		const parentX = parent?.absoluteBoundingBox.x ?? 0;
		const parentY = parent?.absoluteBoundingBox.y ?? 0;
		const parentWidth = parent?.absoluteBoundingBox.width ?? 0;

		const figmaRelX = figma.absoluteBoundingBox.x - parentX;
		const figmaRelY = figma.absoluteBoundingBox.y - parentY;
		const figmaWidth = figma.absoluteBoundingBox.width;
		const figmaHeight = figma.absoluteBoundingBox.height;

		let effectiveScaleFactor = context.scaleFactor ?? 1;
		const webViewportWidth =
			context.webViewportWidth ?? web.boundingBox.width;

		if (context.scaleFactor === undefined && parentWidth > 0) {
			effectiveScaleFactor = webViewportWidth / parentWidth;
		}

		const scaledFigmaWidth = figmaWidth * effectiveScaleFactor;
		const scaledFigmaHeight = figmaHeight * effectiveScaleFactor;
		const scaledFigmaX = figmaRelX * effectiveScaleFactor;
		const scaledFigmaY = figmaRelY * effectiveScaleFactor;

		console.log(`[DiffEngine] Parent origin: (${parentX}, ${parentY})`);
		console.log(
			`[DiffEngine] Figma relative coords: (${figmaRelX}, ${figmaRelY})`,
		);
		console.log(
			`[DiffEngine] Scale factor: ${effectiveScaleFactor.toFixed(4)}`,
		);
		console.log(
			`[DiffEngine] Scaled Figma: w=${scaledFigmaWidth.toFixed(1)} h=${scaledFigmaHeight.toFixed(1)} x=${scaledFigmaX.toFixed(1)} y=${scaledFigmaY.toFixed(1)}`,
		);
		console.log(
			`[DiffEngine] Web actual:   w=${web.boundingBox.width} h=${web.boundingBox.height} x=${web.boundingBox.x} y=${web.boundingBox.y}`,
		);

		const POSITION_TOLERANCE = 2.0;
		const DIMENSION_TOLERANCE_PCT = 0.02;

		const widthTolerance = Math.max(
			2.0,
			scaledFigmaWidth * DIMENSION_TOLERANCE_PCT,
		);
		const heightTolerance = Math.max(
			2.0,
			scaledFigmaHeight * DIMENSION_TOLERANCE_PCT,
		);

		const checks = {
			width: context.checks?.width ?? true,
			height: context.checks?.height ?? true,
			x: context.checks?.x ?? true,
			y: context.checks?.y ?? false,
		};

		// Centering detection to avoid false positives on responsive layouts
		const figmaCenterX = scaledFigmaX + scaledFigmaWidth / 2;
		const webCenterX = web.boundingBox.x + web.boundingBox.width / 2;
		const viewportCenterX = webViewportWidth / 2;

		const figmaIsCentered = Math.abs(figmaCenterX - viewportCenterX) < 10;
		const webIsCentered = Math.abs(webCenterX - viewportCenterX) < 10;
		const isCentered = figmaIsCentered && webIsCentered;

		// Width check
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

		// Height check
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

		// X position check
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

		// Y position check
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
