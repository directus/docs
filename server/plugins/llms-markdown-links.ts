import { rewriteLlmsContentLinks } from '../utils/llmsMarkdownLinks';

// Rewrite content links in llms.txt to the inlined `.md` siblings emitted by
// modules/content-markdown.ts (which expand `:partial` tags), instead of
// @nuxt/content's `/raw/` copies. Nitro appends scanned server/plugins/ after
// module-registered plugins, so this runs after @nuxt/content populates links.
export default defineNitroPlugin((nitroApp) => {
	nitroApp.hooks.hook('llms:generate', (_event, options) => {
		if (!options.domain || !options.sections?.length) return;
		rewriteLlmsContentLinks(options.sections, options.domain);
	});
});
