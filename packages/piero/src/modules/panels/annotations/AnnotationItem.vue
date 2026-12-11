<script setup lang="ts">
    import { reactive } from 'vue';

    import type { AnnotationType } from '@/configuration/annotation';
    import type { StatefulAnnotation } from '@/stores/annotations';

    import Icon from '@/components/atoms/Icon.vue';
    import IconList from '@/components/atoms/IconList.vue';
    import { showContextMenu } from '@/components/contextmenu/contextMenu';
    import EmptyIndicator from '@/components/panels/EmptyIndicator.vue';
    import VisibilityControl from '@/components/VisibilityControl.vue';

    const props = defineProps<{
        annotation: StatefulAnnotation;
        visible: boolean;
    }>();

    const ann = reactive(props.annotation);

    const properties = props.annotation.properties ?? {};
    const propCount = Object.keys(properties).length;

    const icons: Record<AnnotationType, string> = {
        linestring: 'fg-polyline-pt',
        point: 'bi-geo-alt-fill',
        polygon: 'fg-polygon-pt',
    };

    const titles: Record<AnnotationType, string> = {
        linestring: 'Line',
        point: 'Point',
        polygon: 'Polygon',
    };

    const emits = defineEmits([
        'edit',
        'stop-edit',
        'delete',
        'download',
        'update:visible',
        'zoom',
    ]);

    function onContextMenu(e: MouseEvent): void {
        showContextMenu({
            e,
            items: [
                {
                    icon: 'bi-zoom-in',
                    label: 'Zoom to annotation',
                    onClick: (): void => emits('zoom', props.annotation),
                },
                {
                    icon: 'bi-trash',
                    label: 'Delete annotation',
                    onClick: (): void => emits('delete', props.annotation),
                },
                {
                    icon: 'bi-download',
                    label: 'Download...',
                    onClick: (): void => emits('download', props.annotation),
                },
                {
                    icon: 'bi-pencil',
                    label: ann.isEditing ? 'Exit edition mode' : 'Edit geometry',
                    onClick: (): void =>
                        ann.isEditing
                            ? emits('stop-edit', props.annotation)
                            : emits('edit', props.annotation),
                },
            ],
        });
    }
</script>

<template>
    <li class="list-group-item item" @contextmenu="onContextMenu($event)">
        <div class="d-flex">
            <VisibilityControl
                :visible="visible"
                v-on:update:visible="v => $emit('update:visible', v)"
            />

            <IconList class="text-body-tertiary me-1">
                <Icon :icon="icons[annotation.type]" :title="titles[annotation.type]" />
            </IconList>

            <a class="title" :title="annotation.title" href="#" @click="$emit('zoom')">{{
                annotation.title
            }}</a>

            <div class="icons">
                <a
                    href="#"
                    class="icon"
                    title="Attribute table"
                    data-bs-toggle="collapse"
                    :data-bs-target="`#collapse-${annotation.id}`"
                    aria-expanded="false"
                    aria-controls="`#collapse-${annotation.uuid}`"
                >
                    <i class="bi bi-card-list"></i>
                </a>
            </div>
        </div>

        <div class="collapse m-2 text-muted" :id="`collapse-${annotation.id}`">
            <EmptyIndicator text="No properties" v-if="propCount === 0" />
            <div v-if="propCount > 0">
                <dl class="row" :key="key" v-for="[key, value] of Object.entries(properties)">
                    <dt class="col-sm text-truncate" :title="key">{{ key }}</dt>
                    <dd class="col-sm text-truncate" :title="value.toString()">
                        <p class="mb-0">{{ value }}</p>
                    </dd>
                </dl>
            </div>
        </div>
    </li>
</template>

<style scoped>
    .item {
        padding: 0.1rem;
    }

    a {
        text-decoration: none;
    }

    a:hover {
        text-decoration: underline;
    }

    .icons {
        display: flex;
    }

    .title {
        white-space: nowrap;
        display: block;
        width: 100% !important;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .icon {
        padding-left: 0.4rem;
        color: rgb(180, 180, 180);
    }

    @media (hover: hover) {
        .icon:hover {
            color: rgb(75, 75, 75);
        }
    }
</style>
