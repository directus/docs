import type { OpenAPIObject } from 'openapi3-ts/oas30';

function decodePointerPart(part: string): string {
	return part.replace(/~1/g, '/').replace(/~0/g, '~');
}

export default function resolveOasRef<O = unknown>(spec: OpenAPIObject, path: string): O | null {
	if (!path.startsWith('#/')) return null;

	const pathParts = path.slice(2).split('/').map(decodePointerPart);
	let resolved: unknown = spec;

	for (const part of pathParts) {
		if (!resolved || typeof resolved !== 'object') return null;
		resolved = (resolved as Record<string, unknown>)[part];
	}

	return (resolved ?? null) as O | null;
}
