import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spec as openapi } from '@directus/openapi';
import { createHighlighter } from 'shiki';
import type {
	MediaTypeObject,
	OpenAPIObject,
	OperationObject,
	ParameterObject,
	PathItemObject,
	ReferenceObject,
	RequestBodyObject,
	ResponseObject,
} from 'openapi3-ts/oas30';
import type {
	ApiReferenceCodeSample,
	ApiReferenceOperation,
	ApiReferenceParameter,
	ApiReferenceResponse,
	ApiReferenceSchemaEntry,
	ApiReferenceTagPage,
	DerefedOperationObject,
	FlattenedOperationObject,
} from '../app/types.ts';
import flattenSchema from '../app/utils/flattenSchema.ts';
import { METHODS } from '../app/utils/isValidMethod.ts';
import mapOasNavigation from '../app/utils/mapOasNavigation.ts';
import { normalizeApiMarkdown, operationToMarkdown, tagToMarkdown } from '../app/utils/operationToMarkdown.ts';
import { mediaTypeToExample } from '../app/utils/responseToExample.ts';
import resolveOasRef from '../app/utils/resolveOasRef.ts';
import { buildSchemaIndex, schemaAnchor, tagSchemaEntries, type TagWithSchemas } from '../app/utils/schemaIndex.ts';
import schemaToTypescript from '../app/utils/schemaToTypescript.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = join(root, 'app/generated/api-reference');
const tagsDir = join(outputDir, 'tags');

const directusLight = JSON.parse(readFileSync(join(root, 'app/assets/shiki/directus-light.json'), 'utf8'));
const directusDark = JSON.parse(readFileSync(join(root, 'app/assets/shiki/directus-dark.json'), 'utf8'));

const langAliases: Record<string, string> = {
	javascript: 'js',
	js: 'js',
	typescript: 'ts',
	ts: 'ts',
	graphql: 'graphql',
	http: 'http',
	json: 'json',
};

const highlighter = await createHighlighter({
	themes: [directusLight, directusDark],
	langs: [...new Set([...Object.values(langAliases), 'text'])],
});

const lightTheme = directusLight.name;
const darkTheme = directusDark.name;

function toShikiLang(lang: string): string {
	return langAliases[lang.toLowerCase()] ?? 'text';
}

function highlight(code: string, lang: string): string {
	return highlighter.codeToHtml(code, {
		lang: toShikiLang(lang),
		themes: { light: lightTheme, dark: darkTheme },
		defaultColor: false,
	});
}

function resolveRequestBody(requestBody: OperationObject['requestBody']): RequestBodyObject | null {
	if (!requestBody) return null;
	return '$ref' in requestBody ? resolveOasRef<RequestBodyObject>(openapi, requestBody.$ref) : requestBody;
}

function resolveResponse(response: ReferenceObject | ResponseObject): ResponseObject | null {
	return '$ref' in response ? resolveOasRef<ResponseObject>(openapi, response.$ref) : response;
}

function resolveParameter(parameter: ReferenceObject | ParameterObject): ParameterObject | null {
	return '$ref' in parameter ? resolveOasRef<ParameterObject>(openapi, parameter.$ref) : parameter;
}

function preferredMedia(content: RequestBodyObject['content'] | ResponseObject['content'] | undefined): { contentType: string; media: MediaTypeObject } | null {
	if (!content) return null;
	const contentType = content['application/json']
		? 'application/json'
		: content['application/text']
			? 'application/text'
			: Object.keys(content)[0];
	if (!contentType) return null;

	return { contentType, media: content[contentType]! };
}

function highlightedExample(example: unknown, contentType?: string): string | null {
	if (example === null || example === undefined) return null;
	const lang = contentType?.includes('json') || typeof example !== 'string' ? 'json' : 'text';
	const source = typeof example === 'string' ? example : JSON.stringify(example, null, 2);
	return highlight(source, lang);
}

function apiParameter(parameter: ParameterObject): ApiReferenceParameter {
	const schema = parameter.schema ? flattenSchema(openapi, parameter.schema) : null;

	return {
		name: parameter.name,
		in: parameter.in,
		required: parameter.required,
		deprecated: parameter.deprecated,
		description: parameter.description,
		schema: schema
			? {
				type: schema.type,
				format: schema.format,
				enum: schema.enum,
				example: schema.example,
				objectRef: schema.objectRef,
				itemsRef: schema.itemsRef,
				itemsType: schema.itemsType,
			}
			: undefined,
	};
}

function requestBodyData(operation: OperationObject): ApiReferenceOperation['requestBody'] {
	const requestBody = resolveRequestBody(operation.requestBody);
	if (!requestBody) return null;

	const media = preferredMedia(requestBody.content);
	const example = media ? mediaTypeToExample(openapi, media.media) : null;

	return {
		description: requestBody.description,
		required: requestBody.required,
		contentType: media?.contentType,
		schema: media?.media.schema ? flattenSchema(openapi, media.media.schema) : null,
		example,
		exampleHtml: highlightedExample(example, media?.contentType),
	};
}

function responseData(operation: OperationObject): ApiReferenceResponse[] {
	return Object.entries(operation.responses ?? {}).map(([code, responseOrRef]) => {
		const response = resolveResponse(responseOrRef);
		const media = preferredMedia(response?.content);
		const example = media ? mediaTypeToExample(openapi, media.media) : null;

		return {
			code,
			description: response?.description,
			contentType: media?.contentType,
			schema: media?.media.schema ? flattenSchema(openapi, media.media.schema) : null,
			example,
			exampleHtml: highlightedExample(example, media?.contentType),
		};
	});
}

function derefedOperation(path: string, method: keyof PathItemObject, operation: OperationObject): FlattenedOperationObject<DerefedOperationObject> {
	return {
		...operation,
		method,
		path,
		parameters: (operation.parameters ?? [])
			.map(resolveParameter)
			.filter((parameter): parameter is ParameterObject => parameter !== null),
	};
}

function apiOperation(operation: FlattenedOperationObject<DerefedOperationObject>): ApiReferenceOperation {
	type RawCodeSample = Omit<ApiReferenceCodeSample, 'html'>;
	const codeSamples = (operation as OperationObject & { 'x-codeSamples'?: RawCodeSample[] })['x-codeSamples'];
	const highlightedSamples = codeSamples?.map(sample => ({ ...sample, html: highlight(sample.source, sample.lang) }));
	const responses = responseData(operation);
	const responseExample = responses.find(response => response.code === '200')?.example
		?? responses.find(response => response.example !== null && response.example !== undefined)?.example
		?? null;

	return {
		method: operation.method,
		path: operation.path,
		summary: operation.summary,
		description: operation.description,
		parameters: operation.parameters.map(apiParameter),
		requestBody: requestBodyData(operation),
		responses,
		responseExample,
		responseExampleHtml: highlightedExample(responseExample, 'application/json'),
		restSampleHtml: highlight(`${operation.method.toUpperCase()} ${operation.path}`, 'http'),
		markdown: operationToMarkdown(openapi, operation),
		...(highlightedSamples?.length ? { 'x-codeSamples': highlightedSamples } : {}),
	};
}

interface TagOperationEntry {
	raw: FlattenedOperationObject<DerefedOperationObject>;
	generated: ApiReferenceOperation;
}

function operationsByTag() {
	const byTag = new Map<string, TagOperationEntry[]>();

	for (const [path, pathItemObject] of Object.entries(openapi.paths)) {
		for (const method of METHODS) {
			const operation = pathItemObject[method] as OperationObject | undefined;
			if (!operation) continue;

			const raw = derefedOperation(path, method, operation);
			const generated = apiOperation(raw);

			for (const tag of operation.tags ?? []) {
				byTag.set(tag, [...(byTag.get(tag) ?? []), { raw, generated }]);
			}
		}
	}

	return byTag;
}

function schemaData(tag: TagWithSchemas): ApiReferenceSchemaEntry[] {
	return tagSchemaEntries(openapi, tag).map((entry) => {
		if (entry.alias !== undefined) {
			return {
				name: entry.name,
				displayName: entry.displayName,
				anchor: schemaAnchor(entry.name),
				alias: entry.alias,
				aliasDisplayName: entry.aliasDisplayName,
			};
		}

		const example = mediaTypeToExample(openapi, { schema: entry.schema });
		const typescript = schemaToTypescript(openapi, entry.displayName, entry.schema);

		return {
			name: entry.name,
			displayName: entry.displayName,
			anchor: schemaAnchor(entry.name),
			schema: flattenSchema(openapi, entry.schema),
			example,
			exampleHtml: highlightedExample(example, 'application/json'),
			typescript,
			typescriptHtml: highlight(typescript, 'ts'),
		};
	});
}

async function writeIfChanged(path: string, content: string) {
	if (existsSync(path)) {
		const current = await readFile(path, 'utf8');
		if (current === content) return;
	}

	await writeFile(path, content);
}

async function cleanOldTagFiles(validFiles: Set<string>) {
	if (!existsSync(tagsDir)) return;

	for (const file of await readdir(tagsDir)) {
		if (file.endsWith('.ts') && !validFiles.has(file)) {
			await rm(join(tagsDir, file));
		}
	}
}

async function main() {
	await mkdir(tagsDir, { recursive: true });

	const byTag = operationsByTag();
	const validFiles = new Set<string>();
	const routes: string[] = [];

	for (const tag of openapi.tags ?? []) {
		const entries = byTag.get(tag.name);
		if (!entries?.length) continue;

		const slug = tag.name.toLowerCase();
		const fileName = `${slug}.ts`;
		const rawOperations = entries.map(entry => entry.raw);
		const page: ApiReferenceTagPage = {
			tag: {
				name: tag.name,
				description: tag.description ? normalizeApiMarkdown(tag.description) : undefined,
			},
			operations: entries.map(entry => entry.generated),
			schemas: schemaData(tag as TagWithSchemas),
			markdown: tagToMarkdown(openapi, tag as TagWithSchemas, rawOperations),
		};

		validFiles.add(fileName);
		routes.push(`/api/${slug}`);

		await writeIfChanged(
			join(tagsDir, fileName),
			`// Generated by scripts/generate-api-reference.ts\nimport type { ApiReferenceTagPage } from '~/types';\n\nexport default ${JSON.stringify(page, null, '\t')} satisfies ApiReferenceTagPage;\n`,
		);
	}

	await cleanOldTagFiles(validFiles);

	await writeIfChanged(
		join(outputDir, 'meta.ts'),
		`// Generated by scripts/generate-api-reference.ts\n\nexport const apiReferenceMeta = ${JSON.stringify({ version: openapi.info.version }, null, '\t')} as const;\n\nexport const apiReferenceNavigation = ${JSON.stringify(mapOasNavigation(openapi), null, '\t')} as const;\n\nexport const apiReferenceSchemaIndex = ${JSON.stringify(buildSchemaIndex(openapi), null, '\t')} as const;\n`,
	);

	await writeIfChanged(
		join(outputDir, 'routes.json'),
		`${JSON.stringify(routes, null, '\t')}\n`,
	);

	console.log(`Generated API reference data for ${routes.length} tags`);
}

await main();
