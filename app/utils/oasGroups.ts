import type { OpenAPIObject } from 'openapi3-ts/oas30';

export type OasGroupItem
	= | { type: 'tag'; tag: string }
		| { type: 'page'; title: string; to: string };

export interface OasGroup {
	label: string | null;
	icon?: string;
	items: OasGroupItem[];
}

interface XTagGroup {
	name: string;
	tags: string[];
}

const groupIcons: Record<string, string> = {
	'Data': 'i-ph-magnifying-glass',
	'Files': 'i-ph-folder',
	'Authentication': 'i-ph-user-circle',
	'Data Model': 'i-ph-database',
	'Permissions': 'i-ph-lock-key',
	'Flows': 'i-ph-flow-arrow',
	'Insights': 'i-ph-chart-bar',
	'Activity': 'i-ph-activity',
	'AI': 'i-ph-sparkle',
	'Deployments': 'i-ph-rocket-launch',
	'Config': 'i-ph-gear',
	'System': 'i-ph-hard-drives',
};

const staticTopPages: OasGroupItem[] = [
	{ type: 'page', title: 'Introduction', to: '/api' },
	{ type: 'page', title: 'Query Parameters', to: '/api/query-parameters' },
	{ type: 'page', title: 'Filter Rules', to: '/api/filter-rules' },
	{ type: 'page', title: 'Pagination', to: '/api/pagination' },
	{ type: 'page', title: 'Errors', to: '/api/errors' },
];

const defaultTagGroups: XTagGroup[] = [
	{ name: 'Data', tags: ['Items', 'Versions', 'Comments'] },
	{ name: 'Files', tags: ['Files', 'Folders', 'Assets'] },
	{ name: 'Authentication', tags: ['Users', 'Authentication'] },
	{ name: 'Data Model', tags: ['Collections', 'Fields', 'Relations'] },
	{ name: 'Permissions', tags: ['Roles', 'Policies', 'Permissions', 'Access', 'Shares'] },
	{ name: 'Flows', tags: ['Flows', 'Operations'] },
	{ name: 'Insights', tags: ['Dashboards', 'Panels'] },
	{ name: 'Activity', tags: ['Activity', 'Revisions', 'Notifications'] },
	{ name: 'AI', tags: ['AI', 'MCP'] },
	{ name: 'Deployments', tags: ['Deployments'] },
	{ name: 'Config', tags: ['Settings', 'Translations', 'Presets', 'Extensions'] },
	{ name: 'System', tags: ['Server', 'Schema', 'Utilities', 'Metrics'] },
];

const tagExtraPages: Record<string, OasGroupItem[]> = {
	Items: [],
};

export function getOasGroups(spec: OpenAPIObject): OasGroup[] {
	const specTagGroups = (spec as OpenAPIObject & { 'x-tagGroups'?: XTagGroup[] })['x-tagGroups'];
	const xTagGroups = specTagGroups?.length ? specTagGroups : defaultTagGroups;
	const specTagNames = new Set((spec.tags ?? []).map(t => t.name));
	const seen = new Set<string>();
	const groups: OasGroup[] = [{ label: null, items: staticTopPages }];

	for (const group of xTagGroups) {
		const items: OasGroupItem[] = [];
		for (const tag of group.tags) {
			if (specTagNames.size > 0 && !specTagNames.has(tag)) continue;
			seen.add(tag);
			items.push({ type: 'tag', tag });
			const extras = tagExtraPages[tag];
			if (extras) items.push(...extras);
		}
		if (items.length > 0) {
			groups.push({ label: group.name, icon: groupIcons[group.name], items });
		}
	}

	const ungrouped = (spec.tags ?? [])
		.map(t => t.name)
		.filter(name => !seen.has(name));
	if (ungrouped.length > 0) {
		groups.push({
			label: 'Other',
			items: ungrouped.map(tag => ({ type: 'tag', tag })),
		});
	}

	return groups;
}
