import type Instance from '@giro3d/giro3d/core/Instance';
import type PickResult from '@giro3d/giro3d/core/picking/PickResult';
import type {
    LineLabelFormatter,
    SurfaceLabelFormatter,
    VertexLabelFormatter,
} from '@giro3d/giro3d/entities/Shape';
import type { CreationOptions } from '@giro3d/giro3d/interactions/DrawTool';
import type { Vector3 } from 'three';

import Coordinates from '@giro3d/giro3d/core/geographic/Coordinates';
import CoordinateSystem from '@giro3d/giro3d/core/geographic/CoordinateSystem';
import { isMapPickResult } from '@giro3d/giro3d/core/picking/PickTilesAt';
import Shape, { isShapePickResult } from '@giro3d/giro3d/entities/Shape';
import DrawTool, {
    afterRemovePointOfRing,
    afterUpdatePointOfRing,
    inhibitHook,
    limitRemovePointHook,
} from '@giro3d/giro3d/interactions/DrawTool';
import { type ColorRepresentation, MathUtils, type Vector2 } from 'three';

import type {
    Annotation,
    AnnotationType,
    LineAnnotation,
    PointAnnotation,
    PolygonAnnotation,
} from '@/configuration/annotation';
import type { Coordinate3D } from '@/configuration/coordinate';
import type CameraController from '@/services/CameraController';
import type Picker from '@/services/picking';
import type { AttributeExtractorFn } from '@/services/picking';
import type { Attribute } from '@/types/Feature';
import type { ColorScheme } from '@/utils/theme';

import { SHAPE_POINT_RADIUS } from '@/constants';
import { customAttributeExtractors } from '@/services/picking';
import { useAnnotationStore } from '@/stores/annotations';
import { useCameraStore } from '@/stores/camera';
import Measure from '@/utils/Measure';
import { getColorScheme } from '@/utils/theme';

const pointFormatter: VertexLabelFormatter = values => {
    const shape = values.shape as Shape<AnnotationUserData>;
    if (shape.userData.annotation) {
        return shape.userData.annotation.title;
    }

    return null;
};

const surfaceFormatter: SurfaceLabelFormatter = values => {
    const shape = values.shape as Shape<AnnotationUserData>;
    if (shape.userData.annotation) {
        return shape.userData.annotation.title;
    }

    return null;
};

const lineFormatter: LineLabelFormatter = values => {
    const shape = values.shape as Shape<AnnotationUserData>;
    if (shape.userData.annotation) {
        return shape.userData.annotation.title;
    }

    return null;
};

export type AnnotationUserData = {
    annotation?: Annotation;
    highlightable: boolean;
    highlightColor: ColorRepresentation;
    measurements: {
        area?: number | null;
        length?: number | null;
        minmax: [number, number];
        perimeter?: number | null;
    };
    type: AnnotationType;
};

const attributeExtractor: AttributeExtractorFn = (pickResult, groups) => {
    if (isShapePickResult(pickResult)) {
        const shape = pickResult.entity;
        if ('annotation' in shape.userData) {
            const userData = shape.userData as AnnotationUserData;
            if (userData.annotation != null) {
                const annotation = userData.annotation;
                const attributes: Attribute[] = [{ key: 'Name', value: annotation.title }];

                if (annotation.properties) {
                    Object.entries(annotation.properties).forEach(([key, value]) =>
                        attributes.push({
                            key,
                            value,
                        }),
                    );
                }

                groups.set('Annotation', attributes);
            }
            if (userData.measurements != null) {
                const { area, length, perimeter } = userData.measurements;
                if (area == null && perimeter == null && length == null) {
                    return;
                }

                const attributes: Attribute[] = [];

                if (area != null) {
                    const crs = pickResult.entity.instance.coordinateSystem;
                    const symbol = crs.horizontal?.unit?.getSymbol();

                    attributes.push({ key: 'Area', value: `${area.toFixed(1)}${symbol}²` });
                }

                if (perimeter != null) {
                    const crs = pickResult.entity.instance.coordinateSystem;
                    const symbol = crs.horizontal?.unit?.getSymbol();

                    attributes.push({
                        key: 'Perimeter',
                        value: `${perimeter.toFixed(1)}${symbol}`,
                    });
                }

                if (length != null) {
                    const crs = pickResult.entity.instance.coordinateSystem;
                    const symbol = crs.horizontal?.unit?.getSymbol();

                    attributes.push({
                        key: 'Length',
                        value: `${length.toFixed(1)}${symbol}`,
                    });
                }

                groups.set('Measurements', attributes);
            }
        }
    }
};
customAttributeExtractors.push(attributeExtractor);

export default class AnnotationManager {
    private readonly _boundExitEdition: (e: MouseEvent) => void;
    private readonly _boundOnEndDrag: () => void;
    private readonly _boundOnKeyDown: (e: KeyboardEvent) => void;
    private readonly _boundOnStartDrag: () => void;
    private readonly _cameraStore = useCameraStore();
    private readonly _colorScheme: ColorScheme = getColorScheme();
    private readonly _drawTool: DrawTool;
    private _editedAnnotation: Annotation | null = null;
    private _editedShape: Shape<AnnotationUserData> | null = null;
    private _editedShapePreviousPoints: Vector3[] | null = null;
    private readonly _instance: Instance;

    private _isEditing = false;
    private readonly _picker: Picker;
    private readonly _shapes: Map<string, Shape<AnnotationUserData>> = new Map();
    private readonly _store = useAnnotationStore();

    public constructor(instance: Instance, camera: CameraController, picker: Picker) {
        this._instance = instance;
        this._picker = picker;
        this._drawTool = new DrawTool({ instance });

        // FIXME this would override whatever setting is currently
        // present (depending on navigation modes)
        this._boundOnEndDrag = (): void => {
            camera.enabled = true;
        };
        this._boundOnStartDrag = (): void => {
            camera.enabled = false;
        };

        this._boundExitEdition = (): void => {
            this._instance.domElement.removeEventListener('contextmenu', this._boundExitEdition);
            this.stopEdition(false);
        };

        // We want to prevent moving the camera while dragging a point
        this._drawTool.addEventListener('start-drag', this._boundOnStartDrag);
        this._drawTool.addEventListener('end-drag', this._boundOnEndDrag);

        this._boundOnKeyDown = this.onKeyDown.bind(this);
        document.addEventListener('keydown', this._boundOnKeyDown);

        this._store.$onAction(({ after, args, name }) => {
            after(() => {
                switch (name) {
                    case 'add':
                        this.onAnnotationCreated(args[0]);
                        break;
                    case 'createLine':
                        this.drawLine(args[0]);
                        break;
                    case 'createPoint':
                        this.drawPoint(args[0]);
                        break;
                    case 'createPolygon':
                        this.drawPolygon(args[0]);
                        break;
                    case 'edit':
                        this.editAnnotation(args[0]);
                        break;
                    case 'goTo':
                        this.goTo(args[0]);
                        break;
                    case 'remove':
                        this.deleteAnnotation(args[0]);
                        break;
                    case 'setShowLabels':
                        this.udpateLabelVisibility(args[0]);
                        break;
                    case 'stopEdition':
                        this.stopEdition(false);
                        break;
                    case 'setVisible':
                        this.updateVisibility(args[0], args[1]);
                }
            });
        });

        this._store.annotations.forEach(ann => this.onAnnotationCreated(ann));
    }

    public dispose(): void {
        document.removeEventListener('keydown', this._boundOnKeyDown);

        this._drawTool.removeEventListener('start-drag', this._boundOnStartDrag);
        this._drawTool.removeEventListener('end-drag', this._boundOnEndDrag);

        this._shapes.forEach(shape => this._instance.remove(shape));
        this._drawTool.dispose();
    }

    private addShape(shape: Shape<AnnotationUserData>, annotation: Annotation): void {
        shape.userData.type = annotation.type;
        shape.userData.annotation = annotation;
        shape.userData.highlightable = true;

        this.computeMeasurements(shape);

        this._shapes.set(annotation.id, shape);
        this._instance.add(shape).catch(console.warn);
        shape.rebuildLabels();
    }

    private computeMeasurements(shape: Shape<AnnotationUserData>): void {
        shape.userData.measurements = {
            minmax: Measure.getMinMaxAltitudes(shape),
        };

        if (shape.userData.type === 'polygon') {
            shape.userData.measurements.perimeter = shape.getLength();
        }
        if (shape.userData.type === 'linestring') {
            shape.userData.measurements.length = shape.getLength();
        }
        if (shape.userData.type === 'polygon') {
            shape.userData.measurements.area = shape.getArea();
        }
    }

    private createLineStringShape(points: Vector3[]): Shape<AnnotationUserData> {
        const result = new Shape<AnnotationUserData>({
            beforeRemovePoint: limitRemovePointHook(2),
            color: this._colorScheme.primary,
            lineLabelFormatter: lineFormatter,
            showLine: true,
            showLineLabel: this._store.showLabels,
            showSegmentLabels: false,
            showVertexLabels: false,
            showVertices: true,
        });
        result.setPoints(points);
        return result;
    }

    private createPointShape(point: Vector3): Shape<AnnotationUserData> {
        const result = new Shape<AnnotationUserData>({
            beforeRemovePoint: inhibitHook,
            color: this._colorScheme.primary,
            showLine: false,
            showVertexLabels: this._store.showLabels,
            showVertices: true,
            vertexLabelFormatter: pointFormatter,
            vertexRadius: SHAPE_POINT_RADIUS,
        });
        result.setPoints([point]);

        return result;
    }

    private createPolygonShape(points: Vector3[]): Shape<AnnotationUserData> {
        const result = new Shape<AnnotationUserData>({
            afterRemovePoint: afterRemovePointOfRing,
            afterUpdatePoint: afterUpdatePointOfRing,
            beforeRemovePoint: limitRemovePointHook(4), // We take into account the doubled first/last point
            color: this._colorScheme.primary,
            showLine: true,
            showSurface: true,
            showSurfaceLabel: this._store.showLabels,
            showVertexLabels: false,
            showVertices: true,
            surfaceLabelFormatter: surfaceFormatter,
        });
        result.setPoints(points);
        return result;
    }

    private deleteAnnotation(id: string): void {
        const shape = this._shapes.get(id);
        if (shape) {
            this._instance.remove(shape);
            this._shapes.delete(id);
        }
    }

    private async draw(
        drawFn: 'createLineString' | 'createPoint' | 'createPolygon',
        opts?: Partial<CreationOptions>,
    ): Promise<Shape | null> {
        this._store.setIsUserDrawing(true);

        try {
            try {
                const shape = await this._drawTool[drawFn]({
                    ...this.getCreationOptions(),
                    ...opts,
                });

                if (shape) {
                    this._instance.remove(shape);
                }

                return shape;
            } catch (e) {
                console.warn(e);
                return null;
            }
        } finally {
            this._store.setIsUserDrawing(false);
        }
    }

    private drawLine(onFinished: (annotation: LineAnnotation) => void): void {
        this.draw('createLineString')
            .then(shape => {
                if (shape) {
                    const points: Coordinate3D[] = shape.points.map(p => {
                        const c = new Coordinates(
                            this._instance.coordinateSystem,
                            p.x,
                            p.y,
                            p.z,
                        ).as(CoordinateSystem.epsg4979);
                        return [c.longitude, c.latitude, c.altitude];
                    });
                    onFinished({
                        coordinates: points,
                        id: MathUtils.generateUUID(),
                        title: 'Untitled',
                        type: 'linestring',
                    });
                }
            })
            .catch(console.warn);
    }

    private drawPoint(onFinished: (annotation: PointAnnotation) => void): void {
        this.draw('createPoint', {
            borderWidth: 3,
            vertexRadius: SHAPE_POINT_RADIUS,
        })
            .then(shape => {
                if (shape) {
                    const { x, y, z } = shape.points[0];
                    const { altitude, latitude, longitude } = new Coordinates(
                        this._instance.coordinateSystem,
                        x,
                        y,
                        z,
                    ).as(CoordinateSystem.epsg4979);
                    onFinished({
                        coordinate: [longitude, latitude, altitude],
                        id: MathUtils.generateUUID(),
                        title: 'Untitled',
                        type: 'point',
                    });
                }
            })
            .catch(console.warn);
    }

    private drawPolygon(onFinished: (annotation: PolygonAnnotation) => void): void {
        this.draw('createPolygon')
            .then(shape => {
                if (shape) {
                    const points: Coordinate3D[] = shape.points.map(p => {
                        const c = new Coordinates(
                            this._instance.coordinateSystem,
                            p.x,
                            p.y,
                            p.z,
                        ).as(CoordinateSystem.epsg4979);
                        return [c.longitude, c.latitude, c.altitude];
                    });
                    onFinished({
                        coordinates: points,
                        id: MathUtils.generateUUID(),
                        title: 'Untitled',
                        type: 'polygon',
                    });
                }
            })
            .catch(console.warn);
    }

    private editAnnotation(annotation: Annotation): void {
        const shape = this._shapes.get(annotation.id);

        if (!shape) {
            console.warn(`no shape found for annotation ${annotation.id}`);
            return;
        }

        this._editedShape = shape;
        this._editedShapePreviousPoints = [...shape.points];
        this._editedAnnotation = annotation;

        shape.color = this._colorScheme.primaryLight;
        shape.userData.highlightable = false;

        this._instance.notifyChange(shape);

        this._store.setIsUserDrawing(true);

        this._instance.domElement.addEventListener('contextmenu', this._boundExitEdition);

        this._isEditing = true;

        this._drawTool.enterEditMode({
            pick: this.pick.bind(this),
            shapesToEdit: [shape],
        });
    }

    private filterPickResults(results: PickResult[], edition: boolean): PickResult[] {
        if (!edition) {
            // Avoid picking shapes in creation mode
            return results.filter(res => !isShapePickResult(res));
        }

        return results;
    }

    private getCreationOptions(): CreationOptions {
        return {
            color: this._colorScheme.primary,
            pick: this.pick.bind(this),
        };
    }

    private goTo(annotation: Annotation): void {
        const shape = this._shapes.get(annotation.id);
        if (!shape) {
            return;
        }

        this._cameraStore.lookTopDownAt(shape);
    }

    private loadCoordinate(wgs84: Coordinate3D): Vector3 {
        const [lon, lat, alt] = wgs84;
        return Coordinates.WGS84(lat, lon, alt).as(this._instance.coordinateSystem).toVector3();
    }

    private onAnnotationCreated(annotation: Annotation): void {
        if (this._shapes.has(annotation.id)) {
            return;
        }

        switch (annotation.type) {
            case 'linestring':
                const lineShape = this.createLineStringShape(
                    annotation.coordinates.map(wgs84 => this.loadCoordinate(wgs84)),
                );
                this.addShape(lineShape, annotation);
                break;
            case 'point':
                const pointShape = this.createPointShape(
                    this.loadCoordinate(annotation.coordinate),
                );
                this.addShape(pointShape, annotation);
                break;
            case 'polygon':
                const polygonShape = this.createPolygonShape(
                    annotation.coordinates.map(wgs84 => this.loadCoordinate(wgs84)),
                );
                this.addShape(polygonShape, annotation);
                break;
        }
    }

    private onKeyDown(e: KeyboardEvent): void {
        if (e.code === 'Escape') {
            this.stopEdition(true);
        }
    }

    private pick(event: MouseEvent | Vector2): PickResult[] {
        let results: PickResult[];

        switch (this._store.annotationMode) {
            case 'mapOnly':
                results = this.pickMap(event);
                break;
            case 'normal':
                results = this.pickDefault(event);
                break;
            case 'objectsOnly':
                results = this.pickFeatures(event);
                break;
        }

        return results;
    }

    private pickDefault(event: MouseEvent | Vector2): PickResult[] {
        const results = this._instance.pickObjectsAt(event, { sortByDistance: true });

        return this.filterPickResults(results, this._isEditing);
    }

    private pickFeatures(event: MouseEvent | Vector2): PickResult[] {
        const results = this._picker.getObjectsAt(this._instance, event, 0) ?? [];

        return this.filterPickResults(results, this._isEditing);
    }

    private pickMap(event: MouseEvent | Vector2): PickResult[] {
        const results = this._instance.pickObjectsAt(event, {
            filter: res => isShapePickResult(res) || isMapPickResult(res),
            sortByDistance: true,
        });

        return this.filterPickResults(results, this._isEditing);
    }

    private stopEdition(restoreShape: boolean): void {
        this._drawTool.exitEditMode();
        this._isEditing = false;
        this._store.setIsUserDrawing(false);

        if (this._editedShape && this._editedAnnotation) {
            if (restoreShape && this._editedShapePreviousPoints) {
                this._editedShape.setPoints(this._editedShapePreviousPoints);
                this._editedShapePreviousPoints = null;
            }

            const annotation = this._editedAnnotation;
            const shape = this._editedShape;

            this._editedShape.color = this._colorScheme.primary;
            this._editedShape.userData.highlightable = true;
            this._editedShape = null;
            this._editedAnnotation = null;
            this._editedAnnotation = null;

            this._store.remove(annotation.id);
            const newAnnotation: Partial<Annotation> = {
                id: annotation.id,
                properties: annotation.properties,
                type: annotation.type,
            };
            this.updateAnnotationGeometry(shape, newAnnotation);
            this._store.add(newAnnotation as Annotation);
        }
    }

    private toWgs84(p: Vector3): Coordinate3D {
        const { x, y, z } = p;
        const { altitude, latitude, longitude } = new Coordinates(
            this._instance.coordinateSystem,
            x,
            y,
            z,
        ).as(CoordinateSystem.epsg4979);

        return [longitude, latitude, altitude];
    }

    private udpateLabelVisibility(show: boolean): void {
        this._shapes.forEach(shape => {
            switch (shape.userData.type) {
                case 'linestring':
                    shape.showLineLabel = show;
                    break;
                case 'point':
                    shape.showVertexLabels = show;
                    break;
                case 'polygon':
                    shape.showSurfaceLabel = show;
                    break;
            }
        });
    }

    private updateAnnotationGeometry(shape: Shape, annotation: Partial<Annotation>): void {
        switch (annotation.type) {
            case 'linestring':
            case 'polygon':
                annotation.coordinates = shape.points.map(p => this.toWgs84(p));
                break;
            case 'point':
                annotation.coordinate = this.toWgs84(shape.points[0]);
                break;
        }
    }

    private updateVisibility(id: string, visible: boolean): void {
        const shape = this._shapes.get(id);
        if (shape) {
            shape.visible = visible;
        }
    }
}
