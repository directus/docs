import type { FlattenedOperationObject } from '../types.ts';
import { getLibraryByLabel } from './libraries.ts';
import preMd from './preMd.ts';

export interface CodeSample {
	label: string;
	lang: string;
	source: string;
}

export default function codeSamplesMd(operation: FlattenedOperationObject): string {
	let md = '::code-group{sync="api-consumer"}';

	const { method, path } = operation;
	const samples = (operation['x-codeSamples'] ?? []) as CodeSample[];

	const sdk = samples.find(sample => getLibraryByLabel(sample.label)?.label === 'SDK');
	if (sdk) md += preMd(sdk.lang, sdk.label, sdk.source);

	md += `
\`\`\`http [REST]
${method.toUpperCase()} ${path}
\`\`\`
`;

	for (const sample of samples) {
		if (sample === sdk) continue;
		md += preMd(sample.lang, sample.label, sample.source);
	}

	md += '::';

	return md;
}
