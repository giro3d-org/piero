import type z from 'zod';

import CoordinateSystem from '@giro3d/giro3d/core/geographic/CoordinateSystem';
import VectorSource from '@giro3d/giro3d/sources/VectorSource';
import GeoJSONFormat from 'ol/format/GeoJSON';
import { MathUtils } from 'three';

import type { DatasetBuilder, DatasetBuildResult, LoadDatasetFromFile } from '@/api/dataset';
import type { PieroContext } from '@/context';
import type { Module } from '@/module';

import * as config from '@/configuration';
import { CrsName } from '@/configuration/crs';
import { OpenLayersFlatStyleLike } from '@/configuration/style';
import { getStringUrl, toGiro3DLayer } from '@/utils/Configuration';
import { toOpenLayersStyle } from '@/utils/style';

const DATASET_TYPE = 'geojson';

export const GeoJSONDataset = config.layer.Layer.extend({
    projection: CrsName.optional().default('EPSG:4326'),
    style: OpenLayersFlatStyleLike.optional(),
    url: config.url.Url,
});
export type GeoJSONDataset = z.infer<typeof GeoJSONDataset>;

const builder: DatasetBuilder = context => {
    const dataset = GeoJSONDataset.parse(context.dataset);

    const source = new VectorSource({
        data: {
            format: new GeoJSONFormat(),
            url: dataset.url,
        },
        dataProjection: CoordinateSystem.get(dataset.projection),
        style:
            dataset.style != null
                ? toOpenLayersStyle(dataset.style)
                : config.style.defaultVectorStyle,
    });

    const layer = toGiro3DLayer(source, dataset, context.instance);

    const result: DatasetBuildResult = {
        layers: [layer],
    };

    return Promise.resolve(result);
};

const loader: LoadDatasetFromFile = context => {
    const result = {
        group: false,
        id: MathUtils.generateUUID(),
        layerType: 'color',
        name: context.filename,
        projection: 'EPSG:4326',
        resolution: 1,
        type: 'geojson',
        url: getStringUrl(context.file),
        visible: true,
    } satisfies GeoJSONDataset;

    return Promise.resolve(result);
};

/**
 * Add support for GeoJSON files.
 */
export default class GeoJSON implements Module {
    public readonly id = 'builtin-loader-geojson';
    public readonly name = 'GeoJSON';

    public initialize(context: PieroContext): Promise<void> | void {
        context.datasets.registerDatasetType(DATASET_TYPE, {
            builder,
            fileExtensions: ['geojson', 'geo.json'],
            icon: 'fg-polygon-pt',
            loader,
            name: 'GeoJSON',
        });
    }
}
