import type { OpenAPIObject, ReferenceObject, SchemaObject } from 'openapi3-ts/oas30';
import type { FlattenedParam } from '../types.ts';
import mergeAllOf from './mergeAllOf.ts';

function refName(ref: string): string | undefined {
	const last = ref.split('/').pop();
	if (!last) return undefined;
	if (last.startsWith('x-')) return undefined;
	return last;
}

export default function flattenSchema(openapi: OpenAPIObject, schema: SchemaObject | ReferenceObject): FlattenedParam | null {
	const parseLevel = (
		schemaOrRef: SchemaObject | ReferenceObject,
		name?: string,
		seen: ReadonlySet<string> = new Set(),
		required = false,
		inheritedRequired?: ReadonlySet<string>,
	): FlattenedParam | null => {
		const refStr = '$ref' in schemaOrRef ? schemaOrRef.$ref : null;
		const objectRef = refStr ? refName(refStr) : undefined;
		if (refStr && seen.has(refStr)) {
			const recursiveNode: FlattenedParam = { name, type: 'object' };
			if (objectRef) recursiveNode.objectRef = objectRef;
			if (required) recursiveNode.required = true;
			return recursiveNode;
		}
		const nextSeen = refStr ? new Set([...seen, refStr]) : seen;

		const schema = mergeAllOf(openapi, schemaOrRef);
		if (!schema) return null;

		const type = Array.isArray(schema.type) ? schema.type.join(' | ') : schema.type;
		const node: FlattenedParam = { name, type, description: schema.description };

		if (required) node.required = true;
		if (schema.example !== undefined) node.example = schema.example;
		if (schema.enum) node.enum = schema.enum;
		if (schema.format) node.format = schema.format;
		if (schema.deprecated) node.deprecated = true;
		if (objectRef) node.objectRef = objectRef;

		const union = schema.anyOf ?? schema.oneOf;
		if (union) {
			const wrapperRequired = schema.required?.length || inheritedRequired?.size
				? new Set([...(schema.required ?? []), ...(inheritedRequired ?? [])])
				: undefined;
			node.anyOf = union
				.map(child => parseLevel(child, undefined, nextSeen, false, wrapperRequired))
				.filter((child): child is FlattenedParam => child !== null);

			if (!node.objectRef && union.length === 1 && '$ref' in union[0]!) {
				node.objectRef = refName((union[0] as ReferenceObject).$ref);
			}

			return node;
		}

		if (schema.type === 'object' || schema.properties) {
			const requiredFields = new Set([...(schema.required ?? []), ...(inheritedRequired ?? [])]);
			const children = Object.entries(schema.properties ?? {})
				.map(([key, value]) => parseLevel(value, key, nextSeen, requiredFields.has(key)))
				.filter((child): child is FlattenedParam => child !== null);
			if (children.length > 0) node.children = children;
		}

		if (schema.type === 'array') {
			const itemsSchema = schema.items;
			if (itemsSchema && '$ref' in itemsSchema && typeof itemsSchema.$ref === 'string') {
				const items = refName(itemsSchema.$ref);
				if (items) node.itemsRef = items;
			}

			const parsedItems = itemsSchema ? parseLevel(itemsSchema, undefined, nextSeen) : null;

			if (parsedItems) {
				if (!node.itemsRef && parsedItems.objectRef) node.itemsRef = parsedItems.objectRef;
				if (parsedItems.type) node.itemsType = parsedItems.type;

				if (parsedItems.children && parsedItems.children.length > 0) {
					node.children = parsedItems.children;
				}
				else if (parsedItems.anyOf && parsedItems.anyOf.length > 0) {
					node.anyOf = parsedItems.anyOf;
				}
			}
		}

		return node;
	};

	return parseLevel(schema);
}
