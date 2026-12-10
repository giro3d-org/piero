<script setup lang="ts">
    import type geojson from 'geojson';

    import { computed, ref } from 'vue';

    import type { Bookmark } from '@/configuration/bookmark';

    import ButtonArea from '@/components/atoms/ButtonArea.vue';
    import ButtonWithIcon from '@/components/atoms/ButtonWithIcon.vue';
    import ImportButton from '@/components/atoms/ImportButton.vue';
    import ModalOverlay from '@/components/ModalOverlay.vue';
    import EmptyIndicator from '@/components/panels/EmptyIndicator.vue';
    import PanelHeader from '@/components/panels/PanelHeader.vue';
    import { fromGeojsonFeature } from '@/configuration/bookmark';
    import { useBookmarkStore } from '@/stores/bookmarks';
    import { useCameraStore } from '@/stores/camera';
    import { useDatasetStore } from '@/stores/datasets';
    import { useNotificationStore } from '@/stores/notifications';
    import Download from '@/utils/Download';

    import BookmarkItem from './BookmarkItem.vue';

    const notificationStore = useNotificationStore();
    const datasets = useDatasetStore();
    const bookmarkStore = useBookmarkStore();
    const cameraStore = useCameraStore();
    const showModal = ref(false);
    const saveState = ref(true);
    const newBookmarkName = ref('New bookmark');
    const visibleDatasets = computed(() => datasets.getVisibleDatasets().map(ds => ds.name));

    function addBookmark(): void {
        showModal.value = false;
        const name = newBookmarkName.value;
        newBookmarkName.value = 'New bookmark';

        const lookAt = cameraStore.cameraPosition;
        if (name != null && lookAt != null) {
            const bookmark: Bookmark = {
                datasets: saveState.value
                    ? datasets.getVisibleDatasets().map(ds => ds.config.id)
                    : undefined,
                lookAt,
                title: name,
            };

            bookmarkStore.add(bookmark);
        }
    }

    function exportBookmarks(): void {
        Download.downloadAsJson(bookmarkStore.exportAsFeatureCollection(), 'bookmarks.json');
    }

    function goTo(bookmark: Bookmark): void {
        cameraStore.goTo(bookmark.lookAt);
        if (bookmark.datasets) {
            const visible = new Set(bookmark.datasets);
            datasets
                .getDatasets()
                .forEach(ds => datasets.setVisible(ds, visible.has(ds.config.id)));
        }
    }

    function importBookmarkFile(files: File[]): void {
        for (const file of files) {
            void importBookmarks(file);
        }
    }

    async function importBookmarks(file: Blob): Promise<void> {
        const str = await file.text();
        const featureCollection: geojson.FeatureCollection = JSON.parse(str);
        const bookmarks = featureCollection.features.map(fromGeojsonFeature);

        const existingBookmarks = new Set(bookmarkStore.getBookmarks().map(b => b.title));

        let nbImported = 0;
        let nbSkipped = 0;

        bookmarks.forEach((bookmark: Bookmark) => {
            if (!existingBookmarks.has(bookmark.title)) {
                bookmarkStore.add(bookmark);
                nbImported++;
            } else {
                nbSkipped++;
            }
        });

        notificationStore.push({
            level: 'success',
            text: `${nbImported} bookmarks imported (${nbSkipped} skipped)`,
            title: 'Bookmarks',
        });
    }
</script>

<template>
    <ModalOverlay
        :show="showModal"
        :show-cancel-button="true"
        :show-ok-button="true"
        title="New bookmark"
        @cancel="showModal = false"
        @ok="addBookmark()"
    >
        <form>
            <div class="mb-4">
                <label for="input-bookmark-name" class="form-label">Name</label>
                <input
                    type="text"
                    class="form-control"
                    placeholder="New bookmark"
                    v-model="newBookmarkName"
                    id="input-bookmark-name"
                    aria-describedby="emailHelp"
                />
            </div>
            <div class="mb-3 form-check">
                <input
                    type="checkbox"
                    v-model="saveState"
                    class="form-check-input"
                    id="exampleCheck1"
                />
                <label class="form-check-label" for="exampleCheck1"
                    >Save dataset visibility
                    <span
                        class="text-secondary ms-1"
                        data-bs-toggle="popover"
                        data-bs-content="help"
                        :title="
                            visibleDatasets.length > 0
                                ? visibleDatasets.join(', ')
                                : 'No visible dataset'
                        "
                    >
                        <i class="bi bi-card-checklist"></i>
                    </span>
                </label>
                <div id="emailHelp" class="form-text">
                    When activating the bookmark, datasets are hidden/shown according to the saved
                    state.
                </div>
            </div>
        </form>
    </ModalOverlay>

    <PanelHeader icon="bi-bookmarks-fill" title="Bookmarks" />

    <EmptyIndicator text="No bookmarks" v-if="bookmarkStore.count === 0" class="flex-grow-1" />

    <ul class="list-group list-group-flush flex-grow-1 overflow-auto">
        <BookmarkItem
            v-for="bookmark in bookmarkStore.getBookmarks()"
            :key="bookmark.title"
            :name="bookmark.title"
            v-on:delete="bookmarkStore.remove(bookmark)"
            v-on:goto="goTo(bookmark)"
        />
    </ul>

    <ButtonArea>
        <ButtonWithIcon
            text="New bookmark"
            icon="bi-plus-lg"
            title="Create a new bookmark from the current view"
            class="btn-primary my-1"
            @click="
                () => {
                    showModal = true;
                    $forceUpdate();
                }
            "
        />
        <ButtonWithIcon
            title="Export bookmarks to GeoJSON"
            class="btn-outline-secondary my-1"
            @click="exportBookmarks"
            icon="bi-box-arrow-right"
            text="Export"
        />
        <ImportButton
            class="my-1"
            title="Import bookmarks from GeoJSON"
            text="Import"
            @import="importBookmarkFile"
        />
    </ButtonArea>
</template>
