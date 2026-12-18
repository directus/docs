<script setup lang="ts">
import type { ApiReferenceOperation, FlattenedParam } from '~/types';

const props = defineProps<{
	operation: ApiReferenceOperation;
}>();

const operationSlug = computed(() => slugify(props.operation.summary ?? `${props.operation.method}-${props.operation.path}`));

function parameterToField(param: ApiReferenceOperation['parameters'][number]): FlattenedParam {
	return {
		name: param.name,
		description: param.description,
		required: param.required,
		deprecated: param.deprecated,
		type: param.schema?.type,
		format: param.schema?.format,
		enum: param.schema?.enum,
		example: param.schema?.example,
		objectRef: param.schema?.objectRef,
		itemsRef: param.schema?.itemsRef,
		itemsType: param.schema?.itemsType,
	};
}

const pathParams = computed(() => props.operation.parameters.filter(param => param.in === 'path').map(parameterToField));
const queryParams = computed(() => props.operation.parameters.filter(param => param.in === 'query').map(parameterToField));
const headerParams = computed(() => props.operation.parameters.filter(param => param.in === 'header').map(parameterToField));
const hasResponseExamples = computed(() => props.operation.responses.some(response => response.exampleHtml));
const activeResponse = ref(props.operation.responses[0]?.code ?? '');

const responseTabs = computed(() => props.operation.responses.map((response, index) => ({
	label: response.code,
	value: response.code,
	meta: response,
	index,
})));

type StatusCodeDescriptions = {
	[key: number]: string;
};

const statusCodeDescriptions: StatusCodeDescriptions = {
	200: 'OK',
	201: 'Created',
	204: 'No Content',
	400: 'Bad Request',
	401: 'Unauthorized',
	403: 'Forbidden',
	404: 'Not Found',
	422: 'Unprocessable Content',
	429: 'Too Many Requests',
	500: 'Internal Server Error',
	503: 'Service Unavailable',
};

function statusDotClass(code: string) {
	return code.startsWith('2') ? 'bg-success' : 'bg-error';
}
</script>

<template>
	<UPageBody
		:id="operationSlug"
		:key="operation.method + operation.path"
		class="lg:flex gap-10 items-start border-b border-default last:border-0 w-full scroll-mt-32 lg:scroll-mt-20"
		prose
	>
		<div class="grow basis-6/12 min-w-0 order-2 lg:order-1">
			<div
				class="endpoint-title lg:sticky top-16 bg-default/90 backdrop-blur z-10 w-full border-b border-default py-3 flex items-center justify-between gap-4"
			>
				<ProseH2 class="!mt-0 !mb-0 group">
					<a
						:href="`#${operationSlug}`"
						class="no-underline transition-colors hover:text-toned"
						aria-hidden="true"
					>
						{{ operation.summary }}
					</a>
				</ProseH2>
				<CopyDocButton
					:markdown-url="operation.markdownUrl"
					label="Copy"
					class="shrink-0"
				/>
			</div>

			<div
				v-if="operation.description"
				class="endpoint-description mt-4 text-default [&_p]:my-3 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_code]:text-sm [&_code]:px-1 [&_code]:py-0 [&_code]:bg-elevated [&_code]:rounded-sm [&_code]:border-0 [&_code]:font-normal"
			>
				<ApiInlineMarkdown :value="operation.description" />
			</div>

			<template
				v-for="group of [
					{ key: 'path', label: 'Path Parameters', params: pathParams },
					{ key: 'query', label: 'Query Parameters', params: queryParams },
					{ key: 'header', label: 'Header Parameters', params: headerParams },
				]"
				:key="group.key"
			>
				<section
					v-if="group.params.length > 0"
					class="mb-12 last:mb-0"
				>
					<h4
						:id="`${operationSlug}-${group.key}-params`"
						class="text-xs font-medium text-muted uppercase tracking-wide mt-8 mb-2"
					>
						{{ group.label }}
					</h4>
					<ApiFieldGroup :params="group.params" />
				</section>
			</template>

			<section
				v-if="operation.requestBody?.schema"
				class="mb-12 last:mb-0"
			>
				<h4
					:id="`${operationSlug}-request`"
					class="text-xs font-medium text-muted uppercase tracking-wide mt-8 mb-2"
				>
					Request Body
				</h4>
				<div
					v-if="operation.requestBody.description"
					class="text-sm text-muted mb-3 [&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_code]:text-xs [&_code]:px-1 [&_code]:py-0 [&_code]:bg-elevated [&_code]:rounded-sm [&_code]:border-0 [&_code]:font-normal"
				>
					<ApiInlineMarkdown :value="operation.requestBody.description" />
				</div>
				<ApiFieldGroup :param="operation.requestBody.schema" />
			</section>

			<section class="mb-12 last:mb-0">
				<h4
					:id="`${operationSlug}-responses`"
					class="text-xs font-medium text-muted uppercase tracking-wide mt-8 mb-2"
				>
					Responses
				</h4>
				<UTabs
					v-model="activeResponse"
					variant="link"
					:items="responseTabs"
				>
					<template #default="{ item }">
						<span class="inline-flex items-center gap-2 font-mono text-xs">
							<span
								class="size-2 rounded-full"
								:class="statusDotClass(item.label.toString())"
							/>
							{{ item.label }} {{ statusCodeDescriptions[Number(item.label)] || '' }}
						</span>
					</template>
					<template
						#content="{ item }"
					>
						<div
							v-if="item.meta.description && !item.meta.schema"
							class="text-sm text-muted mb-2 [&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_code]:text-xs [&_code]:px-1 [&_code]:py-0 [&_code]:bg-elevated [&_code]:rounded-sm [&_code]:border-0 [&_code]:font-normal"
						>
							<ApiInlineMarkdown :value="item.meta.description" />
						</div>
						<ApiFieldGroup
							v-if="item.meta.schema"
							:param="item.meta.schema"
						/>
					</template>
				</UTabs>
			</section>
		</div>
		<div class="api-rail grow w-full lg:basis-6/12 lg:max-w-[480px] lg:min-w-[360px] space-y-4 order-1 lg:order-2 lg:sticky top-16 mb-6 lg:mb-0">
			<ApiCodeSamples
				:method="operation.method"
				:path="operation.path"
				:rest-html="operation.restSampleHtml"
				:samples="operation['x-codeSamples']"
			/>
			<ApiResponseExample
				v-if="hasResponseExamples"
				v-model:active="activeResponse"
				:responses="operation.responses"
				:status-descriptions="statusCodeDescriptions"
			/>
		</div>
	</UPageBody>
</template>
