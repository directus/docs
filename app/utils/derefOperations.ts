import type { OpenAPIObject, OperationObject, ParameterObject } from 'openapi3-ts/oas30';
import resolveOasRef from './resolveOasRef.ts';

export default function derefOperations<O extends OperationObject>(
	spec: OpenAPIObject,
	operations: O[],
): (O & { parameters: ParameterObject[] })[] {
	return operations.map(operation => ({
		...operation,
		parameters: operation.parameters?.map((part) => {
			if ('$ref' in part) return resolveOasRef<ParameterObject>(spec, part.$ref);
			return part;
		}).filter(part => part !== null) ?? [],
	}));
}
