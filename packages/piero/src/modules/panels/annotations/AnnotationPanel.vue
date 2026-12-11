<script setup lang="ts">
    import { computed, reactive, ref } from 'vue';

    import type { Annotation } from '@/configuration/annotation';
    import type AnnotationMode from '@/types/AnnotationMode';
    import type Named from '@/types/Named';

    import ButtonArea from '@/components/atoms/ButtonArea.vue';
    import ButtonWithIcon from '@/components/atoms/ButtonWithIcon.vue';
    import ImportButton from '@/components/atoms/ImportButton.vue';
    import DropdownView from '@/components/DropdownView.vue';
    import EmptyIndicator from '@/components/panels/EmptyIndicator.vue';
    import PanelHeader from '@/components/panels/PanelHeader.vue';
    import SwitchToggle from '@/components/SwitchToggle.vue';
    import {
        fromGeoJSONFeatureCollection,
        toGeoJSONFeature,
        toGeoJSONFeatureCollection,
    } from '@/configuration/annotation';
    import { useAnnotationStore } from '@/stores/annotations';
    import { useNotificationStore } from '@/stores/notifications';
    import { annotationModes } from '@/types/AnnotationMode';
    import Download from '@/utils/Download';

    import AnnotationItem from './AnnotationItem.vue';
    import Modal from './Modal.vue';
    import { useAnnotationPanelStore } from './store';

    const store = useAnnotationStore();
    const panel = useAnnotationPanelStore();
    const notifications = useNotificationStore();
    const annotations = reactive(store.annotations);

    const showPickingSwitch = computed(
        () =>
            panel.configuration.showCreatePolygonButton ||
            panel.configuration.showCreateLineButton ||
            panel.configuration.showCreatePointButton,
    );

    function downloadAnnotation(annotation: Annotation): void {
        const geojson = toGeoJSONFeature(annotation);
        Download.downloadAsJson(geojson, `annotation-${annotation.title}.json`);
    }

    function exportAnnotations(): void {
        const geojson = toGeoJSONFeatureCollection(store.annotations);
        Download.downloadAsJson(geojson, 'annotations.json');
        notifications.push({
            level: 'success',
            text: `${store.count}
        annotations exported.`,
            title: 'Annotation export successful',
        });
    }

    function goTo(annotation: Annotation): void {
        store.goTo(annotation);
    }

    function importAnnotationFile(files: File[]): void {
        files.forEach(file => {
            file.text()
                .then(text => {
                    const geojson = JSON.parse(text) as GeoJSON.Feature | GeoJSON.FeatureCollection;
                    const annotations = fromGeoJSONFeatureCollection(geojson);

                    let skipped = 0;
                    let imported = 0;
                    annotations.forEach(ann => {
                        if (store.add(ann)) {
                            imported += 1;
                        } else {
                            skipped += 1;
                        }
                    });

                    if (imported === 0 && skipped > 0) {
                        notifications.push({
                            level: 'warning',
                            text: 'All annotations were skipped since they were already present.',
                            title: file.name,
                        });
                    }

                    if (imported > 0) {
                        notifications.push({
                            level: 'success',
                            text: `${imported}
                    annotation(s) imported successfully (${skipped} skipped).`,
                            title: file.name,
                        });
                    }
                })
                .catch(console.warn);
        });
    }

    function setCurrentMode(src: Named | null): void {
        store.setAnnotationMode(src?.value as AnnotationMode);
    }

    const showModal = ref(false);
    const tempAnnotation = ref<Annotation | null>(null);

    function onDrawingFinished(annotation: Annotation): void {
        tempAnnotation.value = annotation;
        showModal.value = true;
    }

    function onModalCancel(): void {
        showModal.value = false;
    }

    function onModalOk(name: string): void {
        if (tempAnnotation.value) {
            const annotation = tempAnnotation.value;
            annotation.title = name;

            store.add(annotation);
            showModal.value = false;
        }
    }
</script>

<template>
    <Modal v-if="showModal" @cancel="onModalCancel()" @ok="onModalOk($event)" />
    <PanelHeader icon="bi-vector-pen" title="Annotations" />

    <EmptyIndicator text="No annotations" v-if="store.count === 0" class="flex-grow-1" />

    <ul v-if="store.count > 0" class="list-group list-group-flush flex-grow-1 overflow-auto">
        <AnnotationItem
            v-for="item in annotations"
            :key="item.title"
            :annotation="item"
            :visible="item.visible"
            v-on:update:visible="
                () => {
                    store.setVisible(item.id, !item.visible);
                    $forceUpdate();
                }
            "
            v-on:edit="store.edit(item)"
            v-on:stop-edit="store.stopEdition()"
            v-on:delete="store.remove(item.id)"
            v-on:download="downloadAnnotation(item)"
            v-on:zoom="goTo(item)"
        />
    </ul>

    <ButtonArea :disabled="store.isUserDrawing" id="annotations-fieldset">
        <SwitchToggle
            v-bind:model-value="store.showLabels"
            v-on:update:model-value="v => store.setShowLabels(v)"
            title="show labels"
            >Show annotation labels</SwitchToggle
        >
        <DropdownView
            label="Picking mode"
            v-if="showPickingSwitch"
            description-position="top"
            :current="annotationModes[0]"
            :items="annotationModes"
            @updated:current="src => setCurrentMode(src)"
            class="my-1"
        />
        <ButtonWithIcon
            title="Add point annotation"
            v-if="panel.configuration.showCreatePointButton"
            text="New point"
            icon="bi-geo-alt-fill"
            class="btn-primary my-1"
            @click="store.createPoint(onDrawingFinished)"
        />
        <ButtonWithIcon
            title="Add line annotation"
            v-if="panel.configuration.showCreateLineButton"
            text="New line"
            icon="fg-polyline-pt"
            class="btn-primary my-1"
            @click="store.createLine(onDrawingFinished)"
        />
        <ButtonWithIcon
            title="Add polygon annotation"
            v-if="panel.configuration.showCreatePolygonButton"
            text="New polygon"
            icon="fg-polygon-pt"
            class="btn-primary my-1"
            @click="store.createPolygon(onDrawingFinished)"
        />
        <ButtonWithIcon
            v-if="panel.configuration.showExportButton"
            title="Export annotations to GeoJSON"
            text="Export annotations"
            icon="bi-box-arrow-right"
            class="btn-outline-secondary my-1"
            @click="exportAnnotations"
        />
        <ImportButton
            v-if="panel.configuration.showImportButton"
            title="Import annotation from GeoJSON"
            text="Import annotations"
            class="my-1"
            @import="importAnnotationFile"
        />
    </ButtonArea>
</template>
