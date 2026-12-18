export interface LlmsLink {
	title?: string;
	description?: string;
	href?: string;
}

export interface LlmsSectionLike {
	contentCollection?: string;
	links?: LlmsLink[];
}

export function toInlinedMarkdownHref(href: string, domain: string): string {
	const normalizedDomain = domain.replace(/\/$/, '');
	if (!href.startsWith(normalizedDomain)) return href;

	const rest = href.slice(normalizedDomain.length);
	if (rest !== '' && !rest.startsWith('/')) return href;

	const cleanPath = rest.replace(/^\/raw(?=\/)/, '').replace(/\/$/, '');
	if (cleanPath === '') return `${normalizedDomain}/index.md`;
	if (cleanPath.endsWith('.md')) return `${normalizedDomain}${cleanPath}`;
	return `${normalizedDomain}${cleanPath}.md`;
}

export function rewriteLlmsContentLinks(sections: LlmsSectionLike[], domain: string): void {
	for (const section of sections) {
		if (!section.contentCollection || !section.links?.length) continue;
		for (const link of section.links) {
			if (!link.href) continue;
			link.href = toInlinedMarkdownHref(link.href, domain);
		}
	}
}
