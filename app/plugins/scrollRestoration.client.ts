import { historyRestore, scrollPositions } from '~/router.options';

export default defineNuxtPlugin(() => {
	const router = useRouter();
	// Tracked here because on Back/Forward history.state already points at the destination entry.
	let currentPosition: number | undefined;
	let popTarget: string | undefined;

	// Unlike a window popstate listener, this skips the router's own rollbacks after a cancelled Back.
	router.options.history.listen((to, _from, info) => {
		popTarget = info.delta ? to : undefined;
	});

	router.beforeEach(() => {
		const scroller = document.getElementById('docs-scroll');
		if (currentPosition !== undefined && scroller) {
			scrollPositions.set(currentPosition, scroller.scrollTop);
		}
	});

	router.afterEach((to, _from, failure) => {
		historyRestore.active = !failure && popTarget !== undefined && router.resolve(popTarget).fullPath === to.fullPath;
		popTarget = undefined;
		if (!failure) currentPosition = window.history.state?.position as number | undefined;
	});
});
