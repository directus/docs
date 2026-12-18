import linguistToShiki from './linguistToShiki.ts';

export default function preMd(lang: string, label: string, source: unknown): string {
	const fence = label ? `${linguistToShiki(lang)} [${label}]` : linguistToShiki(lang);
	return `
\`\`\`${fence}
${typeof source === 'string' ? source : JSON.stringify(source, null, 2)}
\`\`\`
`;
}
