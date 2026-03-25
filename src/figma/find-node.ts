import { FigmaNode } from '../types';

/**
 * Recursively finds a node by its ID in a Figma document tree.
 */
export function findNodeById(root: any, id: string): FigmaNode | null {
	if (root.id === id) return root as FigmaNode;
	if (nodeHasChildren(root)) {
		for (const child of root.children) {
			const found = findNodeById(child, id);
			if (found) return found;
		}
	}
	return null;
}

/**
 * Recursively finds all nodes matching a partial name.
 */
export function findAllNodesByName(root: any, name: string): FigmaNode[] {
	const needle = name.toLowerCase();
	const results: FigmaNode[] = [];

	const search = (node: any): void => {
		if ((node.name ?? '').toLowerCase().includes(needle)) {
			results.push(node as FigmaNode);
		}
		if (nodeHasChildren(node)) {
			node.children.forEach(search);
		}
	};

	search(root);
	return results;
}

/**
 * Type guard for nodes with children.
 */
function nodeHasChildren(node: any): node is { children: any[] } {
	return node && Array.isArray(node.children);
}

/**
 * Formats a list of nodes as a console table.
 */
export function formatNodeTable(nodes: FigmaNode[]): string {
	if (nodes.length === 0) return 'No nodes found.';

	const header =
		'  Node ID  | Type          | Name                          | W x H';
	const separator =
		'  ---------|---------------|-------------------------------|------------';

	const rows = nodes.map((node) => {
		const box = node.absoluteBoundingBox;
		const dims = box
			? `${Math.round(box.width)} x ${Math.round(box.height)}`
			: 'n/a';
		return `  ${node.id.padEnd(8)} | ${node.type.padEnd(13)} | ${node.name.padEnd(29)} | ${dims}`;
	});

	return [header, separator, ...rows].join('\n');
}
