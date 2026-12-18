import type { MediaTypeObject, OpenAPIObject, ParameterObject, RequestBodyObject, ResponseObject, SchemaObject } from 'openapi3-ts/oas30';
import type { DerefedOperationObject, FlattenedOperationObject, FlattenedParam } from '../types.ts';
import flattenSchema from './flattenSchema.ts';
import { mediaTypeToExample } from './responseToExample.ts';
import resolveOasRef from './resolveOasRef.ts';
import { schemaAnchor, tagSchemaEntries, type TagWithSchemas } from './schemaIndex.ts';

const statusCodeDescriptions: Record<number, string> = {
	200: 'OK',
	201: 'Created',
	204: 'No Content',
	400: 'Bad Request',
	401: 'Unauthorized',
	403: 'Forbidden',
	404: 'Not Found',
	422: 'Unprocessable Content',
	429: 'Too Many Requests',
	500: 'Internal Server Error',
	503: 'Service Unavailable',
};

interface CodeSample {
	label: string;
	lang: string;
	source: string;
}

export function normalizeApiMarkdown(value: string): string {
	return value.replaceAll('](/auth/access-control)', '](/guides/auth/access-control)');
}

function renderParamType(param: FlattenedParam): string {
	if (param.type === 'array') {
		if (param.itemsRef) return `${param.itemsRef}[]`;
		if (param.itemsType) return `${param.itemsType}[]`;
		return 'array';
	}
	if (param.objectRef && (!param.type || param.type === 'object')) return `${param.objectRef} object`;
	return param.type ?? '';
}

function renderParam(param: FlattenedParam, indent = 0): string {
	const pad = '  '.repeat(indent);
	const name = param.name ?? `[${param.type ?? 'unknown'}]`;
	const typeLabel = renderParamType(param);
	const required = param.required ? ' **required**' : '';
	const head = `${pad}- \`${name}\`${typeLabel ? ` (${typeLabel})` : ''}${required}`;
	const desc = param.description ? ` - ${param.description.replace(/\n+/g, ' ').trim()}` : '';
	const lines = [`${head}${desc}`];

	for (const child of param.children ?? []) {
		if (!child.name && !child.description && child.children?.length) {
			for (const grandchild of child.children) lines.push(renderParam(grandchild, indent + 1));
			continue;
		}
		lines.push(renderParam(child, indent + 1));
	}

	for (const option of param.anyOf ?? []) {
		lines.push(renderParam(option, indent + 1));
	}

	return lines.join('\n');
}

function codeSamples(operation: FlattenedOperationObject): string[] {
	const parts: string[] = ['### Code Samples', '', '```http', `${operation.method.toUpperCase()} ${operation.path}`, '```', ''];
	const samples = (operation['x-codeSamples'] ?? []) as CodeSample[];

	for (const sample of samples) {
		parts.push(`**${sample.label}**`, '', `\`\`\`${sample.lang.toLowerCase()}`, sample.source.trim(), '```', '');
	}

	return parts;
}

function preferredMedia(content: RequestBodyObject['content'] | ResponseObject['content'] | undefined): MediaTypeObject | null {
	if (!content) return null;
	const contentType = content['application/json']
		? 'application/json'
		: content['application/text']
			? 'application/text'
			: Object.keys(content)[0];
	return contentType ? (content[contentType] ?? null) : null;
}

export function operationToMarkdown(
	openapi: OpenAPIObject,
	operation: FlattenedOperationObject<DerefedOperationObject>,
	linkedSchemas?: ReadonlySet<string>,
): string {
	const parts: string[] = [];

	parts.push(`## ${operation.summary}`);
	parts.push('');
	parts.push(`\`${operation.method.toUpperCase()} ${operation.path}\``);
	parts.push('');

	if (operation.description) {
		parts.push(normalizeApiMarkdown(operation.description).trim());
		parts.push('');
	}

	const params = (operation.parameters ?? []) as ParameterObject[];
	const groups: Array<{ title: string; key: 'path' | 'query' | 'header' }> = [
		{ title: 'Path Parameters', key: 'path' },
		{ title: 'Query Parameters', key: 'query' },
		{ title: 'Header Parameters', key: 'header' },
	];

	for (const group of groups) {
		const filtered = params.filter(param => param.in === group.key);
		if (filtered.length === 0) continue;
		parts.push(`### ${group.title}`, '');
		for (const param of filtered) {
			const schema = param.schema as SchemaObject | undefined;
			const type = Array.isArray(schema?.type) ? schema.type.join(' | ') : schema?.type;
			const required = param.required ? ' **required**' : '';
			const desc = param.description ? ` - ${normalizeApiMarkdown(param.description).replace(/\n+/g, ' ').trim()}` : '';
			parts.push(`- \`${param.name}\`${type ? ` (${type})` : ''}${required}${desc}`);
		}
		parts.push('');
	}

	const requestBody = operation.requestBody && '$ref' in operation.requestBody
		? resolveOasRef<RequestBodyObject>(openapi, operation.requestBody.$ref)
		: operation.requestBody as RequestBodyObject | undefined;
	const requestSchema = preferredMedia(requestBody?.content)?.schema;
	if (requestSchema) {
		const flattened = flattenSchema(openapi, requestSchema, { linkedSchemas });
		if (flattened) {
			parts.push('### Request Body', '');
			if (requestBody?.description) parts.push(normalizeApiMarkdown(requestBody.description).trim(), '');
			for (const item of flattened.children ?? [flattened]) parts.push(renderParam(item));
			parts.push('');
		}
	}

	const responseEntries = Object.entries(operation.responses ?? {});
	if (responseEntries.length > 0) {
		parts.push('### Responses', '');
		for (const [code, responseOrRef] of responseEntries) {
			const response = responseOrRef && '$ref' in responseOrRef
				? resolveOasRef<ResponseObject>(openapi, responseOrRef.$ref)
				: responseOrRef as ResponseObject | null;
			parts.push(`#### ${code} ${statusCodeDescriptions[Number(code)] ?? ''}`.trim(), '');
			if (response?.description) parts.push(normalizeApiMarkdown(response.description).trim(), '');

			const jsonMedia = response?.content?.['application/json'];
			const schema = jsonMedia?.schema;
			if (schema) {
				const flattened = flattenSchema(openapi, schema, { linkedSchemas });
				if (flattened) {
					for (const item of flattened.children ?? [flattened]) parts.push(renderParam(item));
					parts.push('');
				}

				const example = mediaTypeToExample(openapi, jsonMedia);
				if (example) {
					parts.push('Example:', '', '```json', JSON.stringify(example, null, 2), '```', '');
				}
			}
		}
	}

	if ((operation['x-codeSamples'] ?? []).length > 0) parts.push(...codeSamples(operation));

	return `${parts.join('\n').trim()}\n`;
}

export function tagToMarkdown(
	openapi: OpenAPIObject,
	tag: TagWithSchemas,
	operations: FlattenedOperationObject<DerefedOperationObject>[],
	linkedSchemas?: ReadonlySet<string>,
): string {
	const parts: string[] = [`# ${tag.name}`, ''];
	if (tag.description) parts.push(normalizeApiMarkdown(tag.description).trim(), '');

	for (const [index, entry] of tagSchemaEntries(openapi, tag).entries()) {
		const noun = index === 0 ? 'Object' : 'Schema';
		parts.push(`## ${entry.displayName} ${noun}`, '');

		if (entry.alias !== undefined) {
			parts.push(`**${entry.displayName}** is identical to [${entry.aliasDisplayName}](#${schemaAnchor(entry.alias)}).`, '');
			continue;
		}

		const flattened = flattenSchema(openapi, entry.schema, { linkedSchemas });
		if (flattened?.children) {
			for (const item of flattened.children) parts.push(renderParam(item));
			parts.push('');
		}

		const example = mediaTypeToExample(openapi, { schema: entry.schema });
		if (example) {
			parts.push('Example:', '', '```json', JSON.stringify(example, null, 2), '```', '');
		}
	}

	for (const operation of operations) parts.push(operationToMarkdown(openapi, operation, linkedSchemas), '');

	return `${parts.join('\n').trim()}\n`;
}
