import { test, expect } from '@playwright/test';
import { WebCrawler } from '../src/web/crawler';
import { DiffEngine } from '../src/diff/engine';
import { FigmaNode } from '../src/types';

test('UI Fidelity Test with Mock Figma Data', async ({ page }) => {
  // 1. Mock Figma Data (In a real test, this would come from FigmaExtractor)
  const mockFigmaNode: FigmaNode = {
    id: '1:1',
    name: 'Test Button',
    type: 'RECTANGLE',
    absoluteBoundingBox: { x: 0, y: 0, width: 200, height: 50 },
    fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0, a: 1 } }],
  };

  // 2. Navigate to a test page (we'll create a simple HTML for this)
  await page.setContent(`
    <div id="test-button" style="width: 210px; height: 50px; background-color: black;">
      Test Button
    </div>
  `);

  // 3. Extract Web Data
  const crawler = new WebCrawler();
  const webNode = await crawler.extractData(page, '#test-button');

  // 4. Run Diff Engine
  const diffEngine = new DiffEngine();
  const diffs = diffEngine.compare(mockFigmaNode, webNode);

  console.log('Detected Diffs:', JSON.stringify(diffs, null, 2));

  // 5. Assert (In this case, we expect a width mismatch)
  expect(diffs).toContainEqual(expect.objectContaining({
    property: 'width',
    figmaValue: 200,
    webValue: 210,
  }));
});
