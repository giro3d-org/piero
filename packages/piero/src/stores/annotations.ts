import { defineStore } from 'pinia';
import { computed, reactive, ref } from 'vue';

import type {
    LineAnnotation,
    PointAnnotation,
    PolygonAnnotation,
} from '@/configuration/annotation';
import type AnnotationMode from '@/types/AnnotationMode';

import { type Annotation, fromGeoJSONFeature } from '@/configuration/annotation';
import { getConfig } from '@/configurationLoader';

function loadFromConfig(): StatefulAnnotation[] {
    const config = getConfig().annotations;
    if (!config) {
        return [];
    }

    return config.map(annotation => ({ isEditing: false, visible: true, ...annotation }));
}

export type StatefulAnnotation = Annotation & {
    isEditing: boolean;
    visible: boolean;
};

export const useAnnotationStore = defineStore('annotations', () => {
    const annotations = reactive<StatefulAnnotation[]>(loadFromConfig());
    const annotationMode = ref<AnnotationMode>('normal');
    const count = computed(() => annotations.length);
    const isUserDrawing = ref<boolean>(false);
    const showLabels = ref<boolean>(true);

    function add(annotation: Annotation): boolean {
        if (exists(annotation.id)) {
            return false;
        }
        annotations.push({ isEditing: false, visible: true, ...annotation });
        return true;
    }

    function remove(id: string): boolean {
        const index = annotations.findIndex(a => a.id === id);
        if (index !== -1) {
            annotations.splice(index, 1);
            return true;
        }
        return false;
    }

    function find(predicate: (annotation: Annotation) => boolean): Annotation | undefined {
        return annotations.find(predicate);
    }

    function exists(id: string): boolean {
        return get(id) !== undefined;
    }

    function get(id: string): StatefulAnnotation | undefined {
        return annotations.find(a => a.id === id);
    }

    function setShowLabels(v: boolean): void {
        showLabels.value = v;
    }

    function setVisible(id: string, visible: boolean): void {
        const annotation = get(id);
        if (annotation) {
            annotation.visible = visible;
        }
    }

    function setIsUserDrawing(value: boolean): void {
        isUserDrawing.value = value;
    }

    function setAnnotationMode(mode: AnnotationMode): void {
        annotationMode.value = mode;
    }

    async function importFromGeoJSON(data: Blob | string): Promise<void> {
        const text = typeof data === 'string' ? data : await data.text();
        const geojson = JSON.parse(text) as GeoJSON.Feature | GeoJSON.FeatureCollection;

        const features = geojson.type === 'FeatureCollection' ? geojson.features : [geojson];

        const parsed = features.map(fromGeoJSONFeature).filter(x => x !== null);

        parsed.forEach(ann => {
            add(ann);
        });
    }

    function createPoint(_onFinished: (annotation: PointAnnotation) => void): void {}

    function createLine(_onFinished: (annotation: LineAnnotation) => void): void {}

    function createPolygon(_onFinished: (annotation: PolygonAnnotation) => void): void {}

    function edit(annotation: Annotation): void {
        const stateful = get(annotation.id);
        if (stateful) {
            stateful.isEditing = true;
        }
    }

    function goTo(_annotation: Annotation): void {}

    function stopEdition(): void {
        annotations.forEach(a => (a.isEditing = false));
    }

    return {
        add,
        annotationMode,
        annotations,
        count,
        createLine,
        createPoint,
        createPolygon,
        edit,
        find,
        get,
        goTo,
        importFromGeoJSON,
        isUserDrawing,
        remove,
        setAnnotationMode,
        setIsUserDrawing,
        setShowLabels,
        setVisible,
        showLabels,
        stopEdition,
    };
});

export type AnnotationStore = ReturnType<typeof useAnnotationStore>;
