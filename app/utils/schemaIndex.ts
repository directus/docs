import type { OpenAPIObject, ReferenceObject, SchemaObject } from 'openapi3-ts/oas30';
import slugify from './slugify.ts';
import mergeAllOf from './mergeAllOf.ts';

export interface SchemaLink {
	schemaName: string;
	displayName: string;
	schemaSlug: string;
	tagName: string;
	tagSlug: string;
}

export type TagWithSchemas = NonNullable<OpenAPIObject['tags']>[number] & { 'x-schemas'?: string[] };

export type TagSchemaEntry
	= | { name: string; displayName: string; schema: SchemaObject; alias?: undefined; aliasDisplayName?: undefined }
		| { name: string; displayName: string; alias: string; aliasDisplayName: string; schema?: undefined };

export function schemaAnchor(name: string): string {
	return `the-${slugify(name)}-schema`;
}

export function schemaDisplayName(openapi: OpenAPIObject, name: string, schema?: SchemaObject): string {
	const raw = schema ?? openapi.components?.schemas?.[name];
	const resolved = raw ? mergeAllOf(openapi, raw) : null;
	return resolved?.title ?? (resolved as { 'x-displayName'?: string } | null)?.['x-displayName'] ?? name;
}

export function buildSchemaIndex(spec: OpenAPIObject): Record<string, SchemaLink> {
	const index: Record<string, SchemaLink> = {};

	for (const tag of spec.tags ?? []) {
		const entries = tagSchemaEntries(spec, tag as TagWithSchemas);
		if (entries.length === 0) continue;

		const tagSlug = tag.name.toLowerCase();
		for (const entry of entries) {
			const existing = index[entry.name];
			const isPrimaryOwner = entry.name === tag.name;
			if (existing && !isPrimaryOwner) continue;
			index[entry.name] = {
				schemaName: entry.name,
				displayName: entry.displayName,
				schemaSlug: slugify(entry.name),
				tagName: tag.name,
				tagSlug,
			};
		}
	}

	index.ErrorResponse = {
		schemaName: 'ErrorResponse',
		displayName: 'ErrorResponse',
		schemaSlug: 'error-response',
		tagName: 'Errors',
		tagSlug: 'errors',
	};

	for (const [key, schema] of Object.entries(spec.components?.schemas ?? {})) {
		if (!schema || typeof schema !== 'object') continue;
		const keys = Object.keys(schema);
		if (keys.length !== 1 || keys[0] !== '$ref') continue;
		const targetKey = (schema as ReferenceObject).$ref.split('/').pop();
		if (!targetKey) continue;
		const canonical = index[key];
		if (canonical && !index[targetKey]) index[targetKey] = canonical;
	}

	return index;
}

export function resolveSchemaLink(
	refName: string | undefined,
	index: Record<string, SchemaLink>,
): { label: string; href: string | null } {
	if (!refName) return { label: '', href: null };

	const entry = index[refName];
	if (!entry) return { label: refName, href: null };

	if (entry.tagSlug === 'errors') {
		return { label: entry.displayName, href: '/api/errors#error-response-shape' };
	}

	return {
		label: entry.displayName,
		href: `/api/${entry.tagSlug}#${schemaAnchor(entry.schemaName)}`,
	};
}

export function schemasForTag(tag: TagWithSchemas): string[] {
	return (tag['x-schemas'] ?? []).filter(name => name !== 'ErrorResponse');
}

function schemaSignature(schema: SchemaObject): string {
	return JSON.stringify({
		properties: schema.properties,
		required: schema.required,
	});
}

function ownerForDuplicateGroup(entries: Array<{ name: string; displayName: string; schema: SchemaObject }>) {
	return entries.find(entry => entry.name.endsWith('Mutation'))
		?? entries.find(entry => !/(Create|Update)$/.test(entry.name))
		?? entries[0]!;
}

export function tagSchemaEntries(openapi: OpenAPIObject, tag: TagWithSchemas): TagSchemaEntry[] {
	const fromX = schemasForTag(tag);
	const names = fromX.length > 0 ? fromX : [tag.name];

	const resolved = names
		.map((name) => {
			const raw = openapi.components?.schemas?.[name];
			if (!raw) return null;
			const schema = mergeAllOf(openapi, raw);
			if (!schema?.properties || Object.keys(schema.properties).length === 0) return null;
			return { name, displayName: schemaDisplayName(openapi, name, schema), schema };
		})
		.filter((entry): entry is { name: string; displayName: string; schema: SchemaObject } => entry !== null);

	const groups = new Map<string, Array<{ name: string; displayName: string; schema: SchemaObject }>>();
	for (const entry of resolved) {
		const signature = schemaSignature(entry.schema);
		groups.set(signature, [...(groups.get(signature) ?? []), entry]);
	}

	const owners = new Map<string, { name: string; displayName: string }>();
	for (const [signature, entries] of groups) {
		const owner = ownerForDuplicateGroup(entries);
		owners.set(signature, { name: owner.name, displayName: owner.displayName });
	}

	return resolved.map((entry) => {
		const owner = owners.get(schemaSignature(entry.schema));
		if (owner && owner.name !== entry.name) {
			return {
				name: entry.name,
				displayName: entry.displayName,
				alias: owner.name,
				aliasDisplayName: owner.displayName,
			};
		}
		return entry;
	});
}
