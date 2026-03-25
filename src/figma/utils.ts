/**
 * Extracts the Figma file key from a Figma URL.
 * Supports formats:
 * - https://www.figma.com/file/:key/:title
 * - https://www.figma.com/design/:key/:title
 * - :key (direct key)
 */
export function extractFileKey(input: string): string {
	// If it's already just a key (alphanumeric, usually 22 chars but can vary)
	// and doesn't contain slashes or dots, return it.
	if (!input.includes('/') && !input.includes('.')) {
		return input;
	}

	try {
		const url = new URL(input);
		const pathParts = url.pathname.split('/');

		// Figma URLs are usually /file/:key/... or /design/:key/...
		const fileIndex = pathParts.findIndex(
			(part) => part === 'file' || part === 'design',
		);
		const potentialKey = pathParts[fileIndex + 1];
		if (fileIndex !== -1 && potentialKey) {
			return potentialKey;
		}
	} catch (e) {
		// If URL parsing fails, try regex fallback
		const match = input.match(/(?:file|design)\/([a-zA-Z0-9]{22,})/);
		if (match && match[1]) {
			return match[1];
		}
	}

	return input; // Fallback to returning input if no key found
}
