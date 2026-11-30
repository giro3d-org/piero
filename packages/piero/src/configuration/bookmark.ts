import type geojson from 'geojson';

import z from 'zod';

import { LookAt } from './lookAt';

export interface Bookmark {
    datasets?: string[];
    /** The camera position */
    lookAt: LookAt;
    /** Name of the bookmark displayed in the UI */
    title: string;
}

export const Bookmark: z.ZodType<Bookmark> = z.object({
    /** The camera position */
    lookAt: LookAt,
    /** Name of the bookmark displayed in the UI */
    datasets: z.array(z.string()).optional(),
    title: z.string().nonempty(),
});

z.globalRegistry.add(Bookmark, { id: 'Bookmark' });

export function fromGeojsonFeature(feature: geojson.Feature): Bookmark {
    const { datasets, heading, name, tilt } = feature.properties as {
        datasets?: string[];
        heading: number;
        name: string;
        tilt: number;
    };
    const geometry = feature.geometry as geojson.Point;
    const [longitude, latitude, altitude] = geometry.coordinates;

    return {
        datasets,
        lookAt: {
            altitude,
            heading,
            latitude,
            longitude,
            tilt,
        },
        title: name,
    };
}

export function toGeojsonFeature(bookmark: Bookmark): geojson.Feature {
    const { altitude, heading, latitude, longitude, tilt } = bookmark.lookAt;

    return {
        geometry: {
            coordinates: [longitude, latitude, altitude],
            type: 'Point',
        },
        properties: {
            datasets: bookmark.datasets,
            heading,
            name: bookmark.title,
            tilt,
        },
        type: 'Feature',
    };
}
