import type { RouterConfig } from '@nuxt/schema';
import { useMutationObserver } from '@vueuse/core';
import { nextTick } from 'vue';

export const scrollPositions = new Map<number, number>();
// `active` is set once a Back/Forward navigation finishes. Vue Router only passes savedPosition for entries it saved
// itself, which misses Back to a page's own hash entries. `pageReady` resolves when the destination page has rendered.
// `pendingPosition` is the entry still waiting for that render; its visible scroll belongs to the previous page.
export const historyRestore: { active: boolean; pageReady: Promise<unknown>; pendingPosition: number | undefined } = {
	active: false,
	pageReady: Promise.resolve(),
	pendingPosition: undefined,
};

function getHashTarget(hash: string): HTMLElement | null {
	const id = decodeURIComponent(hash.replace(/^#/, ''));
	return document.getElementById(id) ?? document.querySelector(hash) as HTMLElement | null;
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
async function waitForPage(toPath: string, fromPath: string) {
	if (toPath === fromPath) return nextTick();
	await historyRestore.pageReady;
	await new Promise(resolve => requestAnimationFrame(resolve));
}

export default <RouterConfig>{
	scrollBehavior: async (to, from, savedPosition) => {
		const scroller = document.getElementById('docs-scroll');
		const scrollTarget = scroller ?? window;

		// `to === from` is Vue Router re-scrolling for a duplicate push, such as a TOC click on the current hash.
		if ((savedPosition || historyRestore.active) && to !== from) {
			const position = window.history.state?.position as number | undefined;
			const top = position === undefined ? undefined : scrollPositions.get(position);
			historyRestore.pendingPosition = position;
			await waitForPage(to.path, from.path);
			if (window.history.state?.position !== position) return false;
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
