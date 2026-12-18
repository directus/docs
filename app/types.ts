import type { OperationObject, ParameterObject } from 'openapi3-ts/oas30';

export type DerefedOperationObject<O = OperationObject> = O & { parameters: ParameterObject[] };
export type FlattenedOperationObject<O = OperationObject> = O & { method: string; path: string };

export interface FlattenedParam {
	name?: string;
	type?: string;
	description?: string;
	required?: boolean;
	example?: unknown;
	enum?: unknown[];
	format?: string;
	deprecated?: boolean;
	objectRef?: string;
	itemsRef?: string;
	itemsType?: string;
	children?: FlattenedParam[];
	anyOf?: FlattenedParam[];
}

export interface ApiReferenceCodeSample {
	label: string;
	lang: string;
	source: string;
	// Shiki-highlighted HTML for `source`, precomputed at build time.
	html: string;
}

export interface ApiReferenceParameter {
	name?: string;
	in?: string;
	required?: boolean;
	deprecated?: boolean;
	description?: string;
	schema?: {
		type?: string;
		format?: string;
		enum?: unknown[];
		example?: unknown;
		objectRef?: string;
		itemsRef?: string;
		itemsType?: string;
	};
}

export interface ApiReferenceRequestBody {
	description?: string;
	required?: boolean;
	contentType?: string;
	schema: FlattenedParam | null;
	example?: unknown | null;
	exampleHtml?: string | null;
}

export interface ApiReferenceResponse {
	code: string;
	description?: string;
	contentType?: string;
	schema: FlattenedParam | null;
	example?: unknown | null;
	exampleHtml?: string | null;
}

export type ApiReferenceSchemaEntry =
	| {
		name: string;
		displayName: string;
		anchor: string;
		schema: FlattenedParam | null;
		example: unknown | null;
		exampleHtml: string | null;
		typescript: string;
		typescriptHtml: string;
		alias?: undefined;
		aliasDisplayName?: undefined;
	}
	| {
		name: string;
		displayName: string;
		anchor: string;
		alias: string;
		aliasDisplayName: string;
		schema?: undefined;
		example?: undefined;
		exampleHtml?: undefined;
		typescript?: undefined;
		typescriptHtml?: undefined;
	};

export interface ApiReferenceOperation {
	method: string;
	path: string;
	summary?: string;
	description?: string;
	parameters: ApiReferenceParameter[];
	requestBody: ApiReferenceRequestBody | null;
	responses: ApiReferenceResponse[];
	responseExample: unknown | null;
	// Shiki-highlighted HTML for the response example, precomputed at build time.
	responseExampleHtml: string | null;
	// Shiki-highlighted HTML for the auto-generated REST sample (`METHOD /path`).
	restSampleHtml: string;
	markdown: string;
	'x-codeSamples'?: ApiReferenceCodeSample[];
}

export interface ApiReferenceTagPage {
	tag: {
		name: string;
		description?: string;
	};
	operations: ApiReferenceOperation[];
	schemas: ApiReferenceSchemaEntry[];
	markdown: string;
}
