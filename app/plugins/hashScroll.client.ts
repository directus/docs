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

	// Nuxt UI renders heading anchors as plain links. Left to the browser, the router overwrites the new
	// history entry with the previous entry's position, so Back can't restore the scroll position.
	document.addEventListener('click', (event) => {
		if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

		const link = event.target instanceof Element ? event.target.closest(':is(h1, h2, h3, h4, h5, h6) > a[href^="#"]') : null;
		const hash = link?.getAttribute('href');
		if (!hash || hash === '#') return;

		event.preventDefault();
		if (hash === route.hash) scrollToHashWhenReady(hash);
		else router.push({ path: route.path, query: route.query, hash });
	});
});
