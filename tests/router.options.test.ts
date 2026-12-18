// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import routerOptions, { scrollPositions, scrollToHashWhenReady } from '../app/router.options';

describe('router scroll behavior', () => {
	beforeEach(() => {
		document.body.innerHTML = '<div id="docs-scroll"></div>';
		window.history.pushState({}, '', '/docs/guides/connect/query-parameters#deep');
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('waits for a routed hash target rendered after navigation', async () => {
		const scroller = document.getElementById('docs-scroll') as HTMLElement;

		scrollToHashWhenReady('#deep');

		const target = document.createElement('h2');
		target.id = 'deep';
		target.scrollIntoView = vi.fn();
		scroller.appendChild(target);

		await new Promise(resolve => setTimeout(resolve, 0));

		expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
	});

	it('uses native hash scrolling so heading scroll margin applies', async () => {
		document.body.innerHTML = '<div id="docs-scroll"><div class="docs-pane" style="--ui-header-height: 64px; --ui-subnav-height: 48px;"></div></div>';
		const scroller = document.getElementById('docs-scroll') as HTMLElement;

		const target = document.createElement('h2');
		target.id = 'deep';
		target.scrollIntoView = vi.fn();
		scroller.appendChild(target);

		await routerOptions.scrollBehavior?.(
			{ path: '/guides/connect/query-parameters', hash: '#deep' } as never,
			{ path: '/', matched: [{}] } as never,
			null as never,
		);

		expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
	});

	it('restores the saved docs scroll position for the history entry on back/forward', async () => {
		const scroller = document.getElementById('docs-scroll') as HTMLElement;
		scroller.scrollTo = vi.fn();
		window.history.replaceState({ position: 4 }, '', '/docs/guides/connect/query-parameters');
		scrollPositions.set(4, 300);

		await routerOptions.scrollBehavior?.(
			{ path: '/guides/connect/query-parameters', hash: '' } as never,
			{ path: '/guides/connect/query-parameters', hash: '#deep', matched: [{}] } as never,
			{ left: 0, top: 0 },
		);

		expect(scroller.scrollTo).toHaveBeenCalledWith({ top: 300, left: 0, behavior: 'instant' });
	});

	it('falls back to the hash target when no docs scroll position was saved', async () => {
		const scroller = document.getElementById('docs-scroll') as HTMLElement;
		scroller.scrollTo = vi.fn();
		const target = document.createElement('h2');
		target.id = 'deep';
		target.scrollIntoView = vi.fn();
		scroller.appendChild(target);
		window.history.replaceState({ position: 99 }, '', '/docs/guides/connect/query-parameters#deep');

		await routerOptions.scrollBehavior?.(
			{ path: '/guides/connect/query-parameters', hash: '#deep' } as never,
			{ path: '/', matched: [{}] } as never,
			{ left: 0, top: 0 },
		);

		expect(target.scrollIntoView).toHaveBeenCalled();
		expect(scroller.scrollTo).not.toHaveBeenCalled();
	});
});
