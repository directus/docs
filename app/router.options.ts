import type { RouterConfig } from '@nuxt/schema';
import { useMutationObserver } from '@vueuse/core';
import { nextTick } from 'vue';

export const scrollPositions = new Map<number, number>();
// Vue Router only passes savedPosition for entries it saved itself, which misses Back to a page's own hash entries.
export const historyPop = { pending: false };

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

export default <RouterConfig>{
	scrollBehavior: async (to, from, savedPosition) => {
		const scroller = document.getElementById('docs-scroll');
		const scrollTarget = scroller ?? window;

		const isHistoryPop = historyPop.pending;
		historyPop.pending = false;

		if (savedPosition || isHistoryPop) {
			const position = window.history.state?.position as number | undefined;
			const top = position === undefined ? undefined : scrollPositions.get(position);
			await nextTick();
			if (top === undefined && to.hash) {
				scrollToHashWhenReady(to.hash);
				return false;
			}
			scrollTarget.scrollTo({ top: top ?? 0, left: 0 });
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
