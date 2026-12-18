<script setup lang="ts">
import type { FlattenedParam } from '~/types';

withDefaults(defineProps<{
	param: FlattenedParam;
	root?: boolean;
}>(), {
	root: true,
});
</script>

<template>
	<ApiFieldGroup :param="param" />
</template>
