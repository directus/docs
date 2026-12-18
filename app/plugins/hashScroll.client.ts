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

		// Resolving the raw href keeps the query and lets the router decode the fragment once.
		const target = router.resolve(`${route.fullPath.split('#')[0]}${href}`);
		event.preventDefault();
		if (target.hash === route.hash) scrollToHashWhenReady(route.hash);
		else router.push(target);
	});
});
