import { historyRestore, scrollPositions } from '~/router.options';

const STORAGE_KEY = 'docs-scroll-positions';

export default defineNuxtPlugin((nuxtApp) => {
	const router = useRouter();
	// Tracked here because on Back/Forward history.state already points at the destination entry.
	let currentPosition: number | undefined;
	let popTarget: string | undefined;

	// Kept in sessionStorage so Back still restores after a reload.
	try {
		for (const [position, top] of JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]') as [number, number][]) {
			scrollPositions.set(position, top);
		}
	}
	catch {
		// Unreadable or blocked storage only costs restores from before the reload.
	}

	// Unlike a window popstate listener, this skips the router's own rollbacks after a cancelled Back.
	router.options.history.listen((to, _from, info) => {
		popTarget = info.delta ? to : undefined;
	});

	router.beforeEach((to, from) => {
		if (to.path !== from.path) {
			historyRestore.pageReady = new Promise(resolve => nuxtApp.hooks.hookOnce('page:loading:end', resolve));
		}

		const scroller = document.getElementById('docs-scroll');
		if (currentPosition !== undefined && scroller) {
			scrollPositions.set(currentPosition, scroller.scrollTop);
			try {
				sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...scrollPositions]));
			}
			catch {
				// Same as above: the in-memory map still covers this session.
			}
		}
	});

	router.afterEach((to, _from, failure) => {
		historyRestore.active = !failure && popTarget !== undefined && router.resolve(popTarget).fullPath === to.fullPath;
		popTarget = undefined;
		if (!failure) currentPosition = window.history.state?.position as number | undefined;
	});
});
