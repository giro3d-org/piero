import { MathUtils } from 'three';
import z from 'zod';

import Download from '@/utils/Download';

import { Coordinate3D } from './coordinate';

export type AnnotationType = 'linestring' | 'point' | 'polygon';
export const AnnotationTypeSchema: z.ZodType<AnnotationType> = z.union([
    z.literal('point'),
    z.literal('polygon'),
    z.literal('linestring'),
]);
z.globalRegistry.add(AnnotationTypeSchema, { id: 'AnnotationType' });

export interface AnnotationBase {
    id: string;
    properties?: Record<string, boolean | number | string>;
    /** Name of the annotation displayed in the UI */
    title: string;
    type: AnnotationType;
}
export const AnnotationBaseSchema = z.object({
    id: z.string().nonempty(),
    properties: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
    title: z.string().nonempty(),
    type: AnnotationTypeSchema,
});
const __AnnotationBaseTypeCheck: AnnotationBase = {} as z.infer<typeof AnnotationBaseSchema>;
z.globalRegistry.add(AnnotationBaseSchema, { id: 'AnnotationBase' });

export interface PointAnnotation extends AnnotationBase {
    coordinate: Coordinate3D;
    type: 'point';
}
export const PointAnnotation = AnnotationBaseSchema.extend({
    coordinate: Coordinate3D,
    type: z.literal('point'),
});
const __PointAnnotationTypeCheck: PointAnnotation = {} as z.infer<typeof PointAnnotation>;

export interface LineAnnotation extends AnnotationBase {
    coordinates: Coordinate3D[];
    type: 'linestring';
}
export const LineAnnotation = AnnotationBaseSchema.extend({
    coordinates: z.array(Coordinate3D),
    type: z.literal('linestring'),
});
const __LineAnnotationTypeCheck: LineAnnotation = {} as z.infer<typeof LineAnnotation>;
z.globalRegistry.add(LineAnnotation, { id: 'LineAnnotation' });

export interface PolygonAnnotation extends AnnotationBase {
    coordinates: Coordinate3D[];
    type: 'polygon';
}
export const PolygonAnnotation = AnnotationBaseSchema.extend({
    coordinates: z.array(Coordinate3D),
    type: z.literal('polygon'),
});
const __PolygonAnnotationTypeCheck: PolygonAnnotation = {} as z.infer<typeof PolygonAnnotation>;
z.globalRegistry.add(PolygonAnnotation, { id: 'PolygonAnnotation' });

export type Annotation = LineAnnotation | PointAnnotation | PolygonAnnotation;
export const Annotation: z.ZodType<Annotation> = z.discriminatedUnion('type', [
    PointAnnotation,
    LineAnnotation,
    PolygonAnnotation,
]);
z.globalRegistry.add(Annotation, { id: 'Annotation' });

function getGeoJSONGeometry(annotation: Annotation): GeoJSON.Geometry {
    switch (annotation.type) {
        case 'linestring':
            return { coordinates: annotation.coordinates, type: 'LineString' };
        case 'point':
            return { coordinates: annotation.coordinate, type: 'Point' };
        case 'polygon':
            return { coordinates: [annotation.coordinates], type: 'Polygon' };
    }
}

function readGeoJSONPosition(pos: GeoJSON.Position): [number, number, number] {
    const [x, y, z] = pos;

    return [x, y, z ?? 0];
}

export function fromGeoJSONFeature(feature: GeoJSON.Feature): Annotation | null {
    const id = String(feature.id ?? MathUtils.generateUUID());
    const props = feature.properties ?? {};
    const geom = feature.geometry;
    const title = props['title'] ?? 'Untitled';

    switch (geom.type) {
        case 'LineString':
            return {
                coordinates: geom.coordinates.map(readGeoJSONPosition),
                id,
                title,
                type: 'linestring',
            };
        case 'Point':
            return {
                coordinate: readGeoJSONPosition(geom.coordinates),
                id,
                title,
                type: 'point',
            };
        case 'Polygon':
            return {
                coordinates: geom.coordinates[0].map(readGeoJSONPosition),
                id,
                title,
                type: 'polygon',
            };
    }

    return null;
}

export function fromGeoJSONFeatureCollection(
    geojson: GeoJSON.Feature | GeoJSON.FeatureCollection,
): Annotation[] {
    const features = geojson.type === 'FeatureCollection' ? geojson.features : [geojson];

    return features.map(fromGeoJSONFeature).filter(x => x !== null);
}

export function toGeoJSONFeature(annotation: Annotation): GeoJSON.Feature {
    const feature: GeoJSON.Feature = {
        geometry: getGeoJSONGeometry(annotation),
        id: annotation.id,
        properties: {
            title: annotation.title,
            updated: new Date().toISOString(),
            ...annotation.properties,
        },
        type: 'Feature',
    };

    return feature;
}

export function toGeoJSONFeatureCollection(annotations: Annotation[]): GeoJSON.FeatureCollection {
    const features = annotations.map(toGeoJSONFeature);

    return {
        features,
        type: 'FeatureCollection',
        // @ts-expect-error GeoJSON spec does not allow properties on FeatureCollection
        // But OWC requires it Oo
        id: `${Download.getBaseUrl()}#${MathUtils.generateUUID()}`,
        properties: {
            creator: 'Piero',
            generator: {
                title: 'Piero',
                uri: Download.getBaseUrl(),
            },
            lang: 'en',
            links: [
                {
                    href: 'http://www.opengis.net/spec/owc-atom/1.0/req/core',
                    rel: 'profile',
                    title: 'This file is compliant with version 1.0 of OGC Context',
                },
            ],
            title: 'Giro3D annotations',
            updated: new Date().toISOString(),
        },
    };
}
