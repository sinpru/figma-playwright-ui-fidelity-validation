import { Page } from '@playwright/test';
import { WebNode } from '../types';

export class WebCrawler {
	async extractData(page: Page, selector: string): Promise<WebNode> {
		return await page.evaluate((sel) => {
			const extractNode = (el: Element): any => {
				const rect = el.getBoundingClientRect();
				const style = window.getComputedStyle(el);

				return {
					id: el.id,
					testId: el.getAttribute('data-test-id') || undefined,
					tagName: el.tagName.toLowerCase(),
					boundingBox: {
						x: rect.x,
						y: rect.y,
						width: rect.width,
						height: rect.height,
					},
					computedStyle: {
						color: style.color,
						backgroundColor: style.backgroundColor,
						fontFamily: style.fontFamily,
						fontSize: style.fontSize,
						fontWeight: style.fontWeight,
						lineHeight: style.lineHeight,
						borderRadius: style.borderRadius,
						padding: style.padding,
						margin: style.margin,
					},
					text:
						el.children.length === 0
							? el.textContent?.trim()
							: undefined,
					children: Array.from(el.children).map(extractNode),
				};
			};

			const root = document.querySelector(sel);
			if (!root)
				throw new Error(`Element with selector ${sel} not found`);
			return extractNode(root);
		}, selector);
	}
}
