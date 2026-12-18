import { historyRestore, scrollToHashWhenReady } from '~/router.options';

export default defineNuxtPlugin((nuxtApp) => {
	const route = useRoute();
	const router = useRouter();

	const scrollToRouteHash = async () => {
		if (!route.hash || historyRestore.active) return;
		await nextTick();
		scrollToHashWhenReady(route.hash);
	};

	nuxtApp.hook('app:mounted', scrollToRouteHash);
	nuxtApp.hook('page:finish', scrollToRouteHash);
	watch(() => route.fullPath, scrollToRouteHash, { flush: 'post' });

	// Heading anchors, markdown `(#anchor)` links and the API endpoint list render as plain links. Left to the browser,
	// the router overwrites the new history entry with the previous entry's position, so Back can't restore the scroll.
	document.addEventListener('click', (event) => {
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

		const link = event.target instanceof Element ? event.target.closest('#docs-scroll a[href^="#"]') : null;
		const href = link?.getAttribute('href');
		if (!href || href === '#') return;

		let hash = href;
		try {
			hash = `#${decodeURIComponent(href.slice(1))}`;
		}
		catch {
			// Malformed escapes are used as written.
		}

		event.preventDefault();
		if (hash === route.hash) scrollToHashWhenReady(hash);
		else router.push({ path: route.path, query: route.query, hash });
	});
});
