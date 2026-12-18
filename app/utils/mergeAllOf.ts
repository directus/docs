import type { OpenAPIObject, ReferenceObject, SchemaObject } from 'openapi3-ts/oas30';
import resolveOasRef from './resolveOasRef.ts';

const knownKeys = new Set(['allOf', 'properties', 'required', 'type', 'example', 'description']);

function mergePropertySchemas(
	openapi: OpenAPIObject,
	parent: SchemaObject | ReferenceObject,
	branch: SchemaObject | ReferenceObject,
): SchemaObject {
	const parentResolved = mergeAllOf(openapi, parent) ?? {};
	const branchResolved = mergeAllOf(openapi, branch) ?? {};
	const merged: SchemaObject = { ...branchResolved, ...parentResolved };

	if (parentResolved.properties || branchResolved.properties) {
		merged.properties = { ...(branchResolved.properties ?? {}), ...(parentResolved.properties ?? {}) };
	}

	const requiredUnion = new Set<string>([
		...(parentResolved.required ?? []),
		...(branchResolved.required ?? []),
	]);
	if (requiredUnion.size > 0) merged.required = Array.from(requiredUnion);

	return merged;
}

export default function mergeAllOf(
	openapi: OpenAPIObject,
	schemaOrRef: SchemaObject | ReferenceObject,
): SchemaObject | null {
	const resolved = '$ref' in schemaOrRef
		? resolveOasRef<SchemaObject>(openapi, schemaOrRef.$ref)
		: schemaOrRef;
	if (!resolved) return null;
	if (!resolved.allOf || resolved.allOf.length === 0) return resolved;

	const merged: SchemaObject = { ...resolved };
	delete (merged as { allOf?: unknown }).allOf;

	const properties: Record<string, SchemaObject | ReferenceObject> = { ...(resolved.properties ?? {}) };
	const required = new Set<string>(resolved.required ?? []);

	for (const branch of resolved.allOf) {
		const branchResolved = mergeAllOf(openapi, branch);
		if (!branchResolved) continue;

		if (branchResolved.properties) {
			for (const [key, value] of Object.entries(branchResolved.properties)) {
				properties[key] = key in properties
					? mergePropertySchemas(openapi, properties[key]!, value)
					: value;
			}
		}

		if (branchResolved.required) {
			for (const key of branchResolved.required) required.add(key);
		}

		if (merged.type === undefined && branchResolved.type !== undefined) merged.type = branchResolved.type;
		if (merged.example === undefined && branchResolved.example !== undefined) merged.example = branchResolved.example;
		if (merged.description === undefined && branchResolved.description !== undefined) merged.description = branchResolved.description;

		for (const key of Object.keys(branchResolved)) {
			if (knownKeys.has(key)) continue;
			if (!(key in merged)) {
				(merged as Record<string, unknown>)[key] = (branchResolved as Record<string, unknown>)[key];
			}
		}
	}

	if (Object.keys(properties).length > 0) merged.properties = properties;
	if (required.size > 0) merged.required = Array.from(required);
	if (merged.type === undefined && merged.properties) merged.type = 'object';

	return merged;
}
