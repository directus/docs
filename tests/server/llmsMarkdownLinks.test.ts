import { describe, expect, it } from 'vitest';
import { rewriteLlmsContentLinks, toInlinedMarkdownHref } from '../../server/utils/llmsMarkdownLinks';

const DOMAIN = 'https://directus.com/docs';

describe('llmsMarkdownLinks', () => {
	it('appends .md to content page URLs', () => {
		expect(toInlinedMarkdownHref(`${DOMAIN}/guides/connect/query-parameters`, DOMAIN))
			.toBe(`${DOMAIN}/guides/connect/query-parameters.md`);
		expect(toInlinedMarkdownHref(`${DOMAIN}/getting-started/`, DOMAIN))
			.toBe(`${DOMAIN}/getting-started.md`);
	});

	it('maps the docs root URL to index.md', () => {
		expect(toInlinedMarkdownHref(DOMAIN, DOMAIN)).toBe(`${DOMAIN}/index.md`);
		expect(toInlinedMarkdownHref(`${DOMAIN}/`, DOMAIN)).toBe(`${DOMAIN}/index.md`);
	});

	it('strips /raw prefix if present', () => {
		expect(toInlinedMarkdownHref(`${DOMAIN}/raw/guides/connect/query-parameters.md`, DOMAIN))
			.toBe(`${DOMAIN}/guides/connect/query-parameters.md`);
		expect(toInlinedMarkdownHref(`${DOMAIN}/raw/index.md`, DOMAIN))
			.toBe(`${DOMAIN}/index.md`);
	});

	it('leaves existing .md, external, and non-matching URLs unchanged', () => {
		expect(toInlinedMarkdownHref(`${DOMAIN}/guides/connect/query-parameters.md`, DOMAIN))
			.toBe(`${DOMAIN}/guides/connect/query-parameters.md`);
		expect(toInlinedMarkdownHref('https://directus.com/docs-other/page', DOMAIN))
			.toBe('https://directus.com/docs-other/page');
		expect(toInlinedMarkdownHref('https://example.com/page', DOMAIN))
			.toBe('https://example.com/page');
	});

	it('rewrites only contentCollection sections', () => {
		const sections = [
			{
				links: [{ title: 'Complete Directus Documentation', href: `${DOMAIN}/llms-full.txt` }],
			},
			{
				contentCollection: 'content',
				links: [
					{ title: 'Query Parameters', href: `${DOMAIN}/guides/connect/query-parameters` },
					{ title: 'Overview', href: `${DOMAIN}/getting-started/overview` },
				],
			},
		];

		rewriteLlmsContentLinks(sections, DOMAIN);

		expect(sections[0]!.links![0]!.href).toBe(`${DOMAIN}/llms-full.txt`);
		expect(sections[1]!.links![0]!.href).toBe(`${DOMAIN}/guides/connect/query-parameters.md`);
		expect(sections[1]!.links![1]!.href).toBe(`${DOMAIN}/getting-started/overview.md`);
	});
});
