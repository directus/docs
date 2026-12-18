<script setup lang="ts">
import type { FlattenedParam } from '~/types';

const props = withDefaults(defineProps<{
	param: FlattenedParam;
	depth?: number;
}>(), {
	depth: 0,
});

function isRenderable(param: FlattenedParam): boolean {
	if (param.name || param.description || param.type || param.objectRef || param.itemsRef) return true;
	if (param.anyOf?.length) return true;
	if (param.children?.length) return param.children.some(isRenderable);
	return false;
}

function formatExample(value: unknown): string {
	if (typeof value === 'string') return value;
	return JSON.stringify(value);
}

const renderableChildren = computed(() => (props.param.children ?? []).filter(isRenderable));
const renderableAnyOf = computed(() => (props.param.anyOf ?? []).filter(isRenderable));
const hasNested = computed(() => renderableChildren.value.length > 0 || renderableAnyOf.value.length > 0);
const isArrayOfObjects = computed(() => props.param.type === 'array' && hasNested.value);
const arrayItemType = computed(() => {
	if (renderableAnyOf.value.length > 0) {
		const types = [...new Set(renderableAnyOf.value.map(option => option.type ?? (option.objectRef ? 'object' : 'unknown')))];
		return types.length > 1 ? `(${types.join(' | ')})` : (types[0] ?? 'unknown');
	}
	return isArrayOfObjects.value ? 'object' : (props.param.itemsType ?? 'unknown');
});
const hasTypeLabel = computed(() => Boolean(props.param.type || props.param.objectRef || props.param.itemsRef));

const enumDisplay = computed(() => {
	const values = props.param.enum;
	if (!values?.length) return null;
	const shown = values.slice(0, 10).map(value => typeof value === 'string' ? value : JSON.stringify(value));
	return { shown, remainder: values.length - shown.length };
});
</script>

<template>
	<div class="py-3 last:pb-0 text-xs">
		<div
			v-if="param.name || hasTypeLabel"
			class="flex items-center gap-2 font-mono text-xs"
		>
			<component
				:is="param.deprecated ? 's' : 'span'"
				v-if="param.name"
				class="font-semibold text-primary"
			>
				{{ param.name }}
			</component>
			<span
				v-if="hasTypeLabel"
				class="text-muted"
			>
				<template v-if="param.type === 'array'">
					<template v-if="param.itemsRef">
						<ApiSchemaLink :ref-name="param.itemsRef" />[]
					</template>
					<template v-else>
						{{ arrayItemType }}[]
					</template>
				</template>
				<template v-else-if="param.objectRef && (!param.type || param.type === 'object')">
					<ApiSchemaLink :ref-name="param.objectRef" /> object
				</template>
				<template v-else>
					{{ param.type }}
				</template>
				<template v-if="param.format"> · {{ param.format }}</template>
			</span>
			<UBadge
				v-if="param.required"
				color="error"
				variant="subtle"
				size="xs"
			>
				required
			</UBadge>
			<UBadge
				v-if="param.deprecated"
				color="warning"
				variant="subtle"
				size="xs"
			>
				deprecated
			</UBadge>
		</div>

		<div
			v-if="param.description"
			class="mt-1.5 text-muted text-xs/5 [&_p]:my-1 [&_p]:leading-5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_code]:text-xs [&_code]:px-1 [&_code]:py-0 [&_code]:bg-elevated [&_code]:rounded-sm [&_code]:border-0 [&_code]:font-normal"
		>
			<ApiInlineMarkdown :value="param.description" />
		</div>

		<div
			v-if="param.example !== undefined && (param.name || typeof param.example !== 'object')"
			class="mt-1.5 text-xs text-muted"
		>
			Example: <code class="text-default text-xs px-1 py-0 bg-elevated rounded-sm font-normal break-all">{{ formatExample(param.example) }}</code>
		</div>

		<div
			v-if="enumDisplay"
			class="mt-1.5 text-xs text-muted"
		>
			One of:
			<template
				v-for="(value, index) of enumDisplay.shown"
				:key="value"
			>
				<code class="text-default text-xs px-1 py-0 bg-elevated rounded-sm font-normal">{{ value }}</code><span v-if="index < enumDisplay.shown.length - 1">, </span>
			</template>
			<span v-if="enumDisplay.remainder > 0"> ...and {{ enumDisplay.remainder }} more</span>
		</div>

		<ApiCollapsible
			v-if="hasNested"
			:label="isArrayOfObjects ? 'item attributes' : 'child attributes'"
		>
			<ApiParamsAnyOf
				v-if="renderableAnyOf.length > 0"
				:params="renderableAnyOf"
				:depth="depth + 1"
			/>
			<ApiFieldGroup
				v-else
				:params="renderableChildren"
				:depth="depth + 1"
			/>
		</ApiCollapsible>
	</div>
</template>
