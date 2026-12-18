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

	const persist = () => {
		try {
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...scrollPositions]));
		}
		catch {
			// Same as above: the in-memory map still covers this session.
		}
	};

	// Unlike a window popstate listener, this skips the router's own rollbacks after a cancelled Back.
	router.options.history.listen((to, _from, info) => {
		popTarget = info.delta ? to : undefined;
	});

	const saveCurrent = () => {
		const scroller = document.getElementById('docs-scroll');
		if (currentPosition !== undefined && currentPosition !== historyRestore.pendingPosition && scroller) {
			scrollPositions.set(currentPosition, scroller.scrollTop);
			persist();
		}
	};

	// A reload or full-page exit skips the router, so save here too.
	window.addEventListener('pagehide', saveCurrent);

	router.beforeEach((to, from) => {
		if (to.path !== from.path) {
			historyRestore.pageReady = new Promise(resolve => nuxtApp.hooks.hookOnce('page:loading:end', resolve));
		}

		saveCurrent();
	});

	router.afterEach((to, _from, failure) => {
		const isPopTarget = popTarget !== undefined && router.resolve(popTarget).fullPath === to.fullPath;
		// A navigation cancelled by a newer Back/Forward finishes after that one starts; leave its target alone.
		if (failure) {
			if (isPopTarget) popTarget = undefined;
			return;
		}

		historyRestore.active = isPopTarget;
		historyRestore.pendingPosition = undefined;
		historyRestore.navigation++;
		popTarget = undefined;

		const position = window.history.state?.position as number | undefined;
		// A push discards every forward entry and a replace changes its own; drop their offsets so a reused position
		// can't restore another page's scroll.
		if (!historyRestore.active && position !== undefined && currentPosition !== undefined) {
			for (const key of scrollPositions.keys()) {
				if (key === position || (position > currentPosition && key > position)) scrollPositions.delete(key);
			}
			persist();
		}
		currentPosition = position;
	});
});
