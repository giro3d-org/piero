<script setup lang="ts">
    import { computed, useId } from 'vue';

    import type { Bookmark } from '@/configuration/bookmark';

    import { showContextMenu } from '@/components/contextmenu/contextMenu';
    import { useDatasetStore } from '@/stores/datasets';

    const props = defineProps<{ bookmark: Bookmark }>();
    const emits = defineEmits(['delete', 'goto']);
    const datasetStore = useDatasetStore();

    function onContextMenu(e: MouseEvent): void {
        showContextMenu({
            e,
            items: [
                {
                    icon: 'bi-zoom-in',
                    label: 'Go to bookmark',
                    onClick: (): void => emits('goto'),
                },
                {
                    icon: 'bi-trash',
                    label: 'Delete',
                    onClick: (): void => emits('delete'),
                },
            ],
        });
    }

    const id = useId();
    const allDatasets = datasetStore.getDatasets();
    const datasetNames = computed(
        () =>
            props.bookmark.datasets?.map(id => allDatasets.find(ds => ds.config.id === id)?.name) ??
            [],
    );
</script>

<template>
    <li class="list-group-item item" @contextmenu="onContextMenu($event)">
        <div class="d-flex d-flex-end">
            <a class="bookmark" href="#" @click="$emit('goto')">{{ bookmark.title }}</a>
            <a
                href="#"
                class="icon"
                title="Bookmark properties"
                data-bs-toggle="collapse"
                :data-bs-target="`#${id}`"
                aria-expanded="false"
                aria-controls="`#${id}`"
            >
                <i class="bi bi-card-list"></i>
            </a>
        </div>
        <div class="collapse m-2 text-muted" style="font-size: smaller" :id="id">
            <div>
                <dl class="row">
                    <dt class="col-sm-4">Location</dt>
                    <dd class="col-sm-8">
                        <p class="mb-0">lat: {{ bookmark.lookAt.latitude.toFixed(7) }}</p>
                        <p class="mb-0">lon: {{ bookmark.lookAt.longitude.toFixed(7) }}</p>
                        <p class="mb-0">alt: {{ bookmark.lookAt.altitude.toFixed(0) }}m</p>
                        <p class="mb-0">heading: {{ bookmark.lookAt.heading.toFixed(0) }}°</p>
                        <p class="mb-0">tilt: {{ bookmark.lookAt.tilt.toFixed(0) }}°</p>
                    </dd>
                </dl>

                <dl class="row" v-if="bookmark.datasets">
                    <dt class="col-sm-4">Datasets</dt>
                    <dd class="col-sm-8">
                        <p class="mb-0" :key="name" v-for="name in datasetNames">{{ name }}</p>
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

    .bookmark {
        width: 100%;
    }

    .icon {
        margin-left: 0.2rem;
        width: 1rem !important;
        color: rgb(180, 180, 180);
    }

    @media (hover: hover) {
        .icon:hover {
            color: rgb(75, 75, 75);
        }
    }

    .spinner-container {
        width: 1rem;
    }

    .layer-name {
        width: 40%;
        margin-left: 1rem;
    }

    .slider {
        display: flex;
    }
</style>
