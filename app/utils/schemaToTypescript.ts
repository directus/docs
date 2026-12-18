import type { OpenAPIObject, ReferenceObject, SchemaObject } from 'openapi3-ts/oas30';
import mergeAllOf from './mergeAllOf.ts';
import resolveOasRef from './resolveOasRef.ts';

const identifier = /^[A-Za-z_$][\w$]*$/;

function refName(ref: string): string {
	const name = ref.split('/').pop() ?? 'unknown';
	return name
		.replace(/(^|[-_\s]+)([a-zA-Z0-9])/g, (_, __, c: string) => c.toUpperCase())
		.replace(/[^A-Za-z0-9_$]/g, '') || 'unknown';
}

function quoteKey(key: string): string {
	return identifier.test(key) ? key : JSON.stringify(key);
}

function isRef(schema: SchemaObject | ReferenceObject | undefined): schema is ReferenceObject {
	return !!schema && '$ref' in schema;
}

function primitive(type: string | undefined): string {
	switch (type) {
		case 'string': return 'string';
		case 'integer':
		case 'number': return 'number';
		case 'boolean': return 'boolean';
		case 'null': return 'null';
		default: return 'any';
	}
}

function emitObject(openapi: OpenAPIObject, schema: SchemaObject, indent: number, seen: Set<string>): string {
	const props = schema.properties;
	if (!props || Object.keys(props).length === 0) return '{}';

	const required = new Set(schema.required ?? []);
	const pad = '  '.repeat(indent + 1);
	const closePad = '  '.repeat(indent);
	const lines: string[] = ['{'];

	for (const [key, value] of Object.entries(props)) {
		const optional = required.has(key) ? '' : '?';
		const type = emitType(openapi, value, indent + 1, seen);
		lines.push(`${pad}${quoteKey(key)}${optional}: ${type};`);
	}

	lines.push(`${closePad}}`);
	return lines.join('\n');
}

function emitType(
	openapi: OpenAPIObject,
	schemaOrRef: SchemaObject | ReferenceObject | undefined,
	indent: number,
	seen = new Set<string>(),
): string {
	if (!schemaOrRef) return 'any';

	if (isRef(schemaOrRef)) {
		if (seen.has(schemaOrRef.$ref)) return refName(schemaOrRef.$ref);

		const resolved = resolveOasRef<SchemaObject>(openapi, schemaOrRef.$ref);
		if (!resolved) return refName(schemaOrRef.$ref);

		return emitType(openapi, resolved, indent, new Set([...seen, schemaOrRef.$ref]));
	}

	const schema = mergeAllOf(openapi, schemaOrRef) ?? schemaOrRef;
	const variants: string[] = [];

	if (schema.oneOf?.length) {
		for (const option of schema.oneOf) variants.push(emitType(openapi, option, indent, seen));
	}
	if (schema.anyOf?.length) {
		for (const option of schema.anyOf) variants.push(emitType(openapi, option, indent, seen));
	}

	if (variants.length === 0) {
		if (schema.enum?.length) {
			variants.push(schema.enum.map(value => JSON.stringify(value)).join(' | '));
		}
		else if (schema.type === 'array') {
			const item = emitType(openapi, schema.items, indent, seen);
			variants.push(item.includes(' | ') ? `Array<${item}>` : `${item}[]`);
		}
		else if (schema.type === 'object' || schema.properties) {
			variants.push(emitObject(openapi, schema, indent, seen));
		}
		else {
			const types = Array.isArray(schema.type) ? schema.type : [schema.type];
			for (const type of types) variants.push(primitive(type));
		}
	}

	if (schema.nullable) variants.push('null');

	return Array.from(new Set(variants)).join(' | ');
}

export default function schemaToTypescript(
	openapi: OpenAPIObject,
	name: string,
	schema: SchemaObject,
): string {
	const body = emitType(openapi, schema, 0);
	if (body.startsWith('{')) return `interface ${name} ${body}\n`;
	return `type ${name} = ${body};\n`;
}
