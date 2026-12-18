import type { ContentNavigationItem } from '@nuxt/content';
import type { OpenAPIObject, OperationObject } from 'openapi3-ts/oas30';
import { METHODS } from './isValidMethod.ts';
import { getOasGroups } from './oasGroups.ts';
import slugify from './slugify.ts';

export interface OasNavItem extends ContentNavigationItem {
	isGroupLabel?: boolean;
	icon?: string;
}

export default function mapOasNavigation(spec: OpenAPIObject): OasNavItem[] {
	const byTag: Record<string, ContentNavigationItem[]> = {};

	for (const [path, pathItemObject] of Object.entries(spec.paths)) {
		for (const method of METHODS) {
			const operationObject = pathItemObject[method] as OperationObject | undefined;
			if (!operationObject) continue;

			for (const tag of operationObject.tags ?? []) {
				byTag[tag] ??= [];
				byTag[tag].push({
					title: operationObject.summary ?? path,
					path: `/api/${tag.toLowerCase()}#${slugify(operationObject.summary ?? path)}`,
					exact: true,
					exactHash: true,
				});
			}
		}
	}

	const tagToNav = (tag: string): OasNavItem => ({
		title: tag,
		to: `/api/${tag.toLowerCase()}`,
		path: `/api/${tag.toLowerCase()}`,
		children: byTag[tag],
	});

	const result: OasNavItem[] = [];
	const usedTags = new Set<string>();

	for (const group of getOasGroups(spec)) {
		const presentItems = group.items.filter((item) => {
			if (item.type === 'tag') return Boolean(byTag[item.tag]);
			return true;
		});
		if (presentItems.length === 0) continue;

		if (group.label) {
			result.push({
				title: group.label,
				path: '',
				isGroupLabel: true,
				icon: group.icon,
			});
		}

		for (const item of presentItems) {
			if (item.type === 'tag') {
				result.push(tagToNav(item.tag));
				usedTags.add(item.tag);
			}
			else {
				result.push({
					title: item.title,
					to: item.to,
					path: item.to,
				});
			}
		}
	}

	const leftovers = Object.keys(byTag).filter(tag => !usedTags.has(tag));
	if (leftovers.length > 0) {
		result.push({ title: 'Other', path: '', isGroupLabel: true });
		for (const tag of leftovers) result.push(tagToNav(tag));
	}

	return result;
}
