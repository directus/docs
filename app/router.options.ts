import type { RouterConfig } from '@nuxt/schema';
import type { RouteLocationNormalized } from 'vue-router';
import { useMutationObserver } from '@vueuse/core';
import { nextTick } from 'vue';

export const scrollPositions = new Map<number, number>();
// `active` is set once a Back/Forward navigation finishes. Vue Router only passes savedPosition for entries it saved
// itself, which misses Back to a page's own hash entries. `pageReady` resolves when the destination page has rendered.
// `pendingPosition` is the entry still waiting for that render; its visible scroll belongs to the previous page.
// `navigation` counts finished navigations so a restore can tell a newer one took over while it waited.
export const historyRestore: {
	active: boolean;
	pageReady: Promise<unknown>;
	pendingPosition: number | undefined;
	navigation: number;
} = {
	active: false,
	pageReady: Promise.resolve(),
	pendingPosition: undefined,
	navigation: 0,
};

function getHashTarget(hash: string): HTMLElement | null {
	const raw = hash.replace(/^#/, '');
	let id = raw;
	try {
		id = decodeURIComponent(raw);
	}
	catch {
		// Route hashes arrive decoded, so a literal `%` is not an escape.
	}
	return document.getElementById(id) ?? document.getElementById(raw);
}

function scrollToHash(scroller: HTMLElement | null, hash: string): boolean {
	const target = getHashTarget(hash);
	if (!target) return false;

	target.scrollIntoView({ behavior: 'smooth', block: 'start' });
	return true;
}

export function scrollToHashWhenReady(hash: string) {
	const scroller = document.getElementById('docs-scroll');
	if (scrollToHash(scroller, hash)) return;

	const root = scroller ?? document.body;
	const { stop } = useMutationObserver(root, () => {
		if (window.location.hash !== hash || !scrollToHash(scroller, hash)) return;
		stop();
		window.clearTimeout(timeout);
	}, { childList: true, subtree: true });
	const timeout = window.setTimeout(stop, 3000);
}

// Same wait as Nuxt's default scrollBehavior: restoring before the new page renders gets clamped to the old page's height.
async function waitForPage(to: RouteLocationNormalized, from: RouteLocationNormalized) {
	if (to.path === from.path) return nextTick();
	if (from.matched.length) await historyRestore.pageReady;
	await new Promise(resolve => requestAnimationFrame(resolve));
}

// Only a reload or a Back/Forward into the site should reuse the saved offset on first load, not a fresh visit.
function isReturningLoad() {
	const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
	return entry?.type === 'reload' || entry?.type === 'back_forward';
}

export default <RouterConfig>{
	scrollBehavior: async (to, from, savedPosition) => {
		const scroller = document.getElementById('docs-scroll');
		const scrollTarget = scroller ?? window;

		const returningLoad = !from.matched.length && !to.hash && isReturningLoad();

		// `to === from` is Vue Router re-scrolling for a duplicate push, such as a TOC click on the current hash.
		if ((savedPosition || historyRestore.active || returningLoad) && to !== from) {
			const position = window.history.state?.position as number | undefined;
			const top = position === undefined ? undefined : scrollPositions.get(position);
			const navigation = historyRestore.navigation;
			historyRestore.pendingPosition = position;
			await waitForPage(to, from);
			if (historyRestore.navigation !== navigation) return false;
			historyRestore.pendingPosition = undefined;
			if (top === undefined && to.hash) {
				scrollToHashWhenReady(to.hash);
				return false;
			}
			scrollTarget.scrollTo({ top: top ?? 0, left: 0, behavior: 'instant' });
			return;
		}

		if (to.hash) {
			await nextTick();
			scrollToHashWhenReady(to.hash);
			return false;
		}

		if (to.path !== from.path) {
			await nextTick();
			scrollTarget.scrollTo(0, 0);
		}
	},
};
