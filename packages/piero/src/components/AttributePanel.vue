<script setup lang="ts">
    import type { Vector3 } from 'three';

    import { computed, ref } from 'vue';

    import type { AttributesGroups } from '@/types/Feature';

    import AttributeGroup from './AttributeGroup.vue';
    import CoordinateTuple from './CoordinateTuple.vue';
    import EmptyIndicator from './panels/EmptyIndicator.vue';

    const props = defineProps<{
        attributes: AttributesGroups;
        point: Vector3;
    }>();

    const copied = ref(false);
    const entries = computed(() => [...props.attributes.entries()]);

    function copyText(): void {
        const value = `${props.point.x};${props.point.y};${props.point.z}`;
        navigator.clipboard
            .writeText(value)
            .then(() => {
                copied.value = true;
                setTimeout(() => (copied.value = false), 2000);
            })
            .catch(e => {
                console.log('failed', e);
            });
    }

    defineEmits(['close']);
</script>

<template>
    <div class="card root fs-small">
        <div class="card-header d-flex align-items-center justify-content-between">
            <i class="bi bi-card-checklist"></i>
            Attributes
            <button
                @click="$emit('close')"
                type="button"
                class="btn-close"
                aria-label="Close"
            ></button>
        </div>
        <div class="card-body content p-0 py-2">
            <div v-if="entries.length > 0">
                <template :key="index" v-for="(item, index) in entries">
                    <AttributeGroup :title="item[0]" :children="item[1]" />
                    <hr v-if="index < entries.length - 1 && item[1].length > 0" class="my-1" />
                </template>
            </div>
            <EmptyIndicator class="my-3" v-else text="No object picked" />
        </div>
        <div class="card-footer py-0">
            <div class="d-flex align-items-center">
                <CoordinateTuple displayMode="geographic" :coordinates="point" />
                <button
                    @click="copyText"
                    title="Copy to clipboard"
                    type="button"
                    class="btn btn-link"
                >
                    <i
                        class="bi"
                        :class="copied ? ['bi-clipboard-check', 'test-success'] : ['bi-clipboard']"
                    ></i>
                </button>
            </div>
        </div>
    </div>
</template>

<style scoped>
    .root {
        font-size: smaller;
    }
    .content {
        overflow-y: auto;
    }
</style>
