import type { PathItemObject } from 'openapi3-ts/oas30';

export const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'] as const;

export default function isValidMethod(method: string): method is keyof PathItemObject {
	return METHODS.includes(method as typeof METHODS[number]);
}
