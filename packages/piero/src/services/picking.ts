import type Instance from '@giro3d/giro3d/core/Instance';
import type PickResult from '@giro3d/giro3d/core/picking/PickResult';
import type Entity from '@giro3d/giro3d/entities/Entity';
import type Giro3DMap from '@giro3d/giro3d/entities/Map';
import type { FeatureLike } from 'ol/Feature';
import type { Vector2, Vector3 } from 'three';

import { isVectorPickFeature } from '@giro3d/giro3d/core/picking/PickResult';
import { isMapPickResult } from '@giro3d/giro3d/core/picking/PickTilesAt';
import DrapedFeatureCollection from '@giro3d/giro3d/entities/DrapedFeatureCollection';
import FeatureCollection from '@giro3d/giro3d/entities/FeatureCollection';
import { isMap } from '@giro3d/giro3d/entities/Map';
import { isShapePickResult } from '@giro3d/giro3d/entities/Shape';
import { type Object3D } from 'three';

import type { Dataset } from '@/configuration/dataset';
import type ClippingBoxAnalysis from '@/modules/analysis/ClippingBox';
import type { Attribute, AttributesGroups } from '@/types/Feature';

import { moduleId as clippingBoxModuleId } from '@/modules/analysis/ClippingBox';
import { useModuleStore } from '@/stores/modules';
import Feature from '@/types/Feature';

export type AttributeExtractorFn<T extends PickResult = PickResult> = (
    pickResult: T,
    attributesGroups: AttributesGroups,
) => void;

const extractDatasetAttributes: AttributeExtractorFn = (pickResult, groups) => {
    if (pickResult.entity) {
        const dataset = pickResult.entity.userData.dataset;
        if (dataset != null) {
            groups.set('Dataset', [{ key: 'Name', value: (dataset as Dataset).name }]);
        }
    }
};

const unwantedFeatureProperties = new Set([
    '___37499262-65c9-FeatureCollection_ID', // Magic key used by FeatureCollection entity
    'geometry',
    'geometryProperty',
]);

function getFeatureAttributes(feature: FeatureLike): Attribute[] {
    return Object.entries(feature.getProperties())
        .filter(([k]) => !unwantedFeatureProperties.has(k))
        .map(([key, value]) => ({ key, value }));
}

const extractLayerFeatureAttributes: AttributeExtractorFn = (pickResult, groups) => {
    if (isMapPickResult(pickResult)) {
        const { features } = pickResult;
        if (features && features.length > 0) {
            features.forEach((f, idx) => {
                if (isVectorPickFeature(f)) {
                    const dataset = f.layer.userData.dataset;
                    const attributes: Attribute[] = [];

                    if (
                        dataset != null &&
                        typeof dataset === 'object' &&
                        'name' in dataset &&
                        typeof dataset['name'] === 'string'
                    ) {
                        attributes.push({ key: 'Dataset', value: dataset.name });
                    }

                    attributes.push(...getFeatureAttributes(f.feature));

                    groups.set(`Feature ${idx + 1}`, attributes);
                }
            });
        }
    }
};

const extract3DObjectAttributes: AttributeExtractorFn = (pickResult, groups) => {
    const entity = pickResult.entity;
    if (entity == null) {
        return;
    }

    if (entity instanceof FeatureCollection || entity instanceof DrapedFeatureCollection) {
        const userData = pickResult.object.userData;
        if (userData != null && 'feature' in userData) {
            groups.set('Feature', getFeatureAttributes(userData.feature));
        }
    }
};

export const customAttributeExtractors: AttributeExtractorFn[] = [
    extractDatasetAttributes,
    extractLayerFeatureAttributes,
    extract3DObjectAttributes,
];

function comparePickResults(a: PickResult, b: PickResult): number {
    if (isShapePickResult(a)) {
        return -1;
    }
    if (isShapePickResult(b)) {
        return 1;
    }

    return a.distance - b.distance;
}

export default class Picker {
    private readonly _moduleStore = useModuleStore();

    public getFeatureFromPickedObject(pickedObject: PickResult): Feature | null {
        const attributesGroups: AttributesGroups = new Map();
        for (const extractor of customAttributeExtractors) {
            extractor(pickedObject, attributesGroups);
        }

        return new Feature(attributesGroups, pickedObject.point);
    }

    public getFirstFeatureAt(
        instance: Instance,
        e: MouseEvent | Vector2,
        radius = 1,
        filterOnObjects?: (obj: Entity | Object3D) => boolean,
    ): PickResult[] | null {
        const picked = this.getObjectsAt(instance, e, radius, filterOnObjects);
        if (picked != null && picked.length > 0) {
            return picked;
        }

        const pickedOnMap = this.getMapAt(instance, e, radius);
        if (pickedOnMap) {
            return [pickedOnMap];
        }

        return null;
    }

    /**
     * Gets the point on map or grid where the user clicked.
     *
     * @param e - Mouse event
     * @param radius - Radius - the smaller, the faster and more precise (but
     * may return nothing)
     * @returns Result or null if nothing found
     */
    public getMapAt(instance: Instance, e: MouseEvent | Vector2, radius = 1): PickResult | null {
        const where = instance.getObjects(o => (o as Giro3DMap).isMap);
        const picked = instance
            .pickObjectsAt(e, {
                limit: 1,
                pickFeatures: true,
                radius,
                sortByDistance: true,
                where,
            })
            .at(0);
        return picked ?? null;
    }

    public getMouseCoordinate(instance: Instance, mouse: Vector2): Vector3 | null {
        const where = instance.getObjects(o => (o as Giro3DMap).isMap);

        const picked = instance
            .pickObjectsAt(mouse, {
                limit: 1,
                radius: 0,
                where,
            })
            .at(0);
        return picked?.point ?? null;
    }

    /**
     * Gets the closest dataset object from where the user clicked.
     * Does **NOT** pick on the base map!
     *
     * @param e - Mouse event
     * @param radius - Radius - the smaller, the faster and more precise (but
     * may return nothing)
     * @returns Result or null if notthing found
     */
    public getObjectsAt(
        instance: Instance,
        e: MouseEvent | Vector2,
        radius = 1,
        filterOnObjects?: (obj: Entity | Object3D) => boolean,
    ): PickResult[] | null {
        let where = instance.getObjects(o => isMap(o) !== true);
        if (filterOnObjects) {
            where = where.filter(filterOnObjects);
        }

        const picked = instance.pickObjectsAt(e, {
            filter: res => this.filterPick(instance, res),
            pickFeatures: true,
            radius,
            where,
        });

        picked.sort(comparePickResults);

        return picked ?? null;
    }

    public hasFeature(instance: Instance, mouse: Vector2): boolean {
        const where = instance.getObjects(o => (o as Giro3DMap).isMap !== true);

        const picked = instance
            .pickObjectsAt(mouse, {
                limit: 1,
                radius: 0,
                where,
            })
            .at(0);
        return picked != null;
    }

    public pick(
        instance: Instance,
        event: MouseEvent | Vector2,
    ): { feature: Feature | null; pickResult: PickResult; point: Vector3 } | null {
        const picked = this.getFirstFeatureAt(instance, event)?.at(0);
        if (picked) {
            const feature = this.getFeatureFromPickedObject(picked);
            if (feature) {
                return { feature, pickResult: picked, point: picked.point };
            }
        }
        return null;
    }

    protected filterPick(instance: Instance, result: PickResult): boolean {
        const clippingBoxModule =
            this._moduleStore.getModule<ClippingBoxAnalysis>(clippingBoxModuleId);

        if (clippingBoxModule != null && clippingBoxModule.isClippingBoxEnabled()) {
            const containsPoint = clippingBoxModule.getClippingBox().containsPoint(result.point);
            if (clippingBoxModule.isClippingBoxInverted()) {
                if (containsPoint) {
                    return false;
                }
            } else {
                if (!containsPoint) {
                    return false;
                }
            }
        }

        if (result.distance < instance.view.camera.near) {
            return false;
        }
        if (
            // far & near might be equal if we're basically lost (e.g. loading data in wrong projection)
            // let picking go through, so the user can at least rotate and navigate properly
            instance.view.camera.far !== instance.view.camera.near &&
            result.distance > instance.view.camera.far
        ) {
            return false;
        }

        return true;
    }
}
