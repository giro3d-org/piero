<script setup lang="ts">
    import { computed, ref, watch } from 'vue';

    import type AnnotationMode from '@/types/AnnotationMode';
    import type Named from '@/types/Named';

    import ButtonArea from '@/components/atoms/ButtonArea.vue';
    import ButtonWithIcon from '@/components/atoms/ButtonWithIcon.vue';
    import ImportButton from '@/components/atoms/ImportButton.vue';
    import DropdownView from '@/components/DropdownView.vue';
    import EmptyIndicator from '@/components/panels/EmptyIndicator.vue';
    import PanelHeader from '@/components/panels/PanelHeader.vue';
    import SwitchToggle from '@/components/SwitchToggle.vue';
    import { useAnnotationStore } from '@/stores/annotations';
    import { useCameraStore } from '@/stores/camera';
    import Annotation from '@/types/Annotation';
    import { annotationModes } from '@/types/AnnotationMode';
    import Download from '@/utils/Download';

    import AnnotationItem from './AnnotationItem.vue';
    import { useAnnotationPanelStore } from './store';

    const annotations = useAnnotationStore();
    const panel = useAnnotationPanelStore();
    const cameraStore = useCameraStore();

    const showPickingSwitch = computed(
        () =>
            panel.configuration.showCreatePolygonButton ||
            panel.configuration.showCreateLineButton ||
            panel.configuration.showCreatePointButton,
    );

    const annotationMode = ref<AnnotationMode>(annotations.getAnnotationMode());
    watch(annotationMode, newMode => {
        annotations.setAnnotationMode(newMode);
    });

    function downloadAnnotation(annotation: Annotation): void {
        const geojson = annotation.toGeoJSON();
        Download.downloadAsJson(geojson, `annotation-${annotation.title}.json`);
    }

    function exportAnnotations(): void {
        const geojson = Annotation.toCollection(annotations.getAnnotations());
        Download.downloadAsJson(geojson, 'annotations.json');
    }

    function goTo(annotation: Annotation): void {
        cameraStore.lookTopDownAt(annotation.object);
    }

    function importAnnotationFile(files: File[]): void {
        annotations.importAnnotationsFiles(files);
    }

    function setCurrentMode(src: Named | null): void {
        annotationMode.value = src?.value as AnnotationMode;
    }
</script>

<template>
    <PanelHeader icon="bi-vector-pen" title="Annotations" />

    <EmptyIndicator text="No annotations" v-if="annotations.count === 0" class="flex-grow-1" />

    <ul v-if="annotations.count > 0" class="list-group list-group-flush flex-grow-1 overflow-auto">
        <AnnotationItem
            v-for="item in annotations.getAnnotations()"
            :key="item.title"
            :annotation="item"
            :visible="item.visible"
            v-on:update:visible="
                () => {
                    item.visible = !item.visible;
                    $forceUpdate();
                }
            "
            v-on:edit="annotations.edit(item)"
            v-on:stop-edit="annotations.stopEdition()"
            v-on:delete="annotations.remove(item)"
            v-on:download="downloadAnnotation(item)"
            v-on:zoom="goTo(item)"
        />
    </ul>

    <ButtonArea :disabled="annotations.isUserDrawing()" id="annotations-fieldset">
        <SwitchToggle
            v-bind:model-value="annotations.showLabels()"
            v-on:update:model-value="v => annotations.setShowLabels(v)"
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
            text="New points"
            icon="bi-pin"
            class="btn-primary my-1"
            @click="annotations.createPoint()"
        />
        <ButtonWithIcon
            title="Add line annotation"
            v-if="panel.configuration.showCreateLineButton"
            text="New line"
            icon="bi-bezier2"
            class="btn-primary my-1"
            @click="annotations.createLine()"
        />
        <ButtonWithIcon
            title="Add polygon annotation"
            v-if="panel.configuration.showCreatePolygonButton"
            text="New polygon"
            icon="bi-heptagon"
            class="btn-primary my-1"
            @click="annotations.createPolygon()"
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
