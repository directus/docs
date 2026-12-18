import type { MediaTypeObject, OpenAPIObject, ReferenceObject, SchemaObject } from 'openapi3-ts/oas30';
import mergeAllOf from './mergeAllOf.ts';
import resolveOasRef from './resolveOasRef.ts';

export type ExampleObject = Record<string, unknown>;

export function mediaTypeToExample(openapi: OpenAPIObject, media: MediaTypeObject | undefined): unknown | null {
	if (!media) return null;
	if (media.example !== undefined) return media.example;

	const firstExample = Object.values(media.examples ?? {})[0];
	if (firstExample) {
		if ('$ref' in firstExample) {
			const resolved = resolveOasRef<{ value?: unknown }>(openapi, firstExample.$ref);
			if (resolved?.value !== undefined) return resolved.value;
		}
		else if (firstExample.value !== undefined) {
			return firstExample.value;
		}
	}

	return media.schema ? responseToExample(openapi, media.schema as SchemaObject) : null;
}

export default function responseToExample(openapi: OpenAPIObject, root: SchemaObject | ReferenceObject): unknown | null {
	const rootMerged = mergeAllOf(openapi, root) ?? root;
	if (!('$ref' in rootMerged) && rootMerged.type !== 'object' && rootMerged.type !== 'array' && rootMerged.type !== 'string') {
		return null;
	}

	const parseLevel = (
		schemaOrRef: SchemaObject | ReferenceObject,
		seen: ReadonlySet<string> = new Set(),
	): unknown => {
		const refStr = '$ref' in schemaOrRef ? schemaOrRef.$ref : null;
		if (refStr && seen.has(refStr)) return undefined;
		const nextSeen = refStr ? new Set([...seen, refStr]) : seen;

		const schemaObj = mergeAllOf(openapi, schemaOrRef);
		if (!schemaObj) return undefined;
		if ('example' in schemaObj) return schemaObj.example;

		if (schemaObj.type === 'object' || schemaObj.properties) {
			const obj: ExampleObject = {};

			for (const [key, value] of Object.entries(schemaObj.properties ?? {})) {
				const parsedVal = parseLevel(value, nextSeen);
				if (parsedVal !== undefined) obj[key] = parsedVal;
			}

			return obj;
		}

		if (schemaObj.type === 'array') {
			if (!schemaObj.items) return [];
			const parsedVal = parseLevel(schemaObj.items, nextSeen);
			return parsedVal !== undefined ? [parsedVal] : [];
		}

		if (schemaObj.enum?.length) return schemaObj.enum[0];
		if (schemaObj.type === 'string') return schemaObj.example ?? '';
		if (schemaObj.type === 'integer' || schemaObj.type === 'number') return schemaObj.example ?? 0;
		if (schemaObj.type === 'boolean') return schemaObj.example ?? false;

		return undefined;
	};

	const exampleObject = parseLevel(root);
	if (!('$ref' in rootMerged) && rootMerged.type === 'array') return exampleObject;
	return exampleObject ?? null;
}
