import { historyPop, scrollPositions } from '~/router.options';

export default defineNuxtPlugin(() => {
	const router = useRouter();
	// Tracked here because on Back/Forward history.state already points at the destination entry.
	let currentPosition: number | undefined;

	window.addEventListener('popstate', (event) => {
		if (event.state) historyPop.pending = true;
	});

	router.beforeEach(() => {
		const scroller = document.getElementById('docs-scroll');
		if (currentPosition !== undefined && scroller) {
			scrollPositions.set(currentPosition, scroller.scrollTop);
		}
	});

	router.afterEach(() => {
		currentPosition = window.history.state?.position as number | undefined;
	});
});
