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
	): FlattenedParam | null => {
		const refStr = '$ref' in schemaOrRef ? schemaOrRef.$ref : null;
		if (refStr && seen.has(refStr)) return null;
		const nextSeen = refStr ? new Set([...seen, refStr]) : seen;

		const objectRef = refStr ? refName(refStr) : undefined;
		const schema = mergeAllOf(openapi, schemaOrRef);
		if (!schema) return null;

		const type = Array.isArray(schema.type) ? schema.type.join(' | ') : schema.type;
		const node: FlattenedParam = { name, type, description: schema.description };

		if (schema.example !== undefined) node.example = schema.example;
		if (schema.enum) node.enum = schema.enum;
		if (schema.format) node.format = schema.format;
		if (schema.deprecated) node.deprecated = true;
		if (objectRef) node.objectRef = objectRef;

		if (schema.anyOf) {
			node.anyOf = schema.anyOf
				.map(child => parseLevel(child, undefined, nextSeen))
				.filter((child): child is FlattenedParam => child !== null);

			if (!node.objectRef && schema.anyOf.length === 1 && '$ref' in schema.anyOf[0]!) {
				node.objectRef = refName((schema.anyOf[0] as ReferenceObject).$ref);
			}

			return node;
		}

		if (schema.type === 'object' || schema.properties) {
			node.children = Object.entries(schema.properties ?? {})
				.map(([key, value]) => parseLevel(value, key, nextSeen))
				.filter((child): child is FlattenedParam => child !== null);
		}

		if (schema.type === 'array') {
			const itemsSchema = schema.items;
			if (itemsSchema && '$ref' in itemsSchema && typeof itemsSchema.$ref === 'string') {
				const items = refName(itemsSchema.$ref);
				if (items) node.itemsRef = items;
			}

			const parsedItems = parseLevel(itemsSchema ?? {}, undefined, nextSeen);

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
