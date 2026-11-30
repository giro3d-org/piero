import type z from 'zod';

import CoordinateSystem from '@giro3d/giro3d/core/geographic/CoordinateSystem';
import VectorSource from '@giro3d/giro3d/sources/VectorSource';
import KMLFormat from 'ol/format/KML';
import { MathUtils } from 'three';

import type { DatasetBuilder, DatasetBuildResult, LoadDatasetFromFile } from '@/api/dataset';
import type { PieroContext } from '@/context';
import type { Module } from '@/module';

import * as config from '@/configuration';
import { CrsName } from '@/configuration/crs';
import { OpenLayersFlatStyleLike } from '@/configuration/style';
import { getStringUrl, toGiro3DLayer } from '@/utils/Configuration';
import { toOpenLayersStyle } from '@/utils/style';

const DATASET_TYPE = 'kml';

export const KMLDataset = config.layer.Layer.extend({
    projection: CrsName.optional().default('EPSG:4326'),
    style: OpenLayersFlatStyleLike.optional(),
    url: config.url.Url,
});
export type KMLDataset = z.infer<typeof KMLDataset>;

const builder: DatasetBuilder = context => {
    const dataset = KMLDataset.parse(context.dataset);

    const source = new VectorSource({
        data: {
            format: new KMLFormat({
                extractStyles: dataset.style == null,
            }),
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
        type: 'kml',
        url: getStringUrl(context.file),
        visible: true,
    } satisfies KMLDataset;

    return Promise.resolve(result);
};

/**
 * Add support for KML (Keyhole Markup Language) files.
 */
export default class KML implements Module {
    public readonly id = 'builtin-loader-kml';
    public readonly name = 'KML';

    public initialize(context: PieroContext): Promise<void> | void {
        context.datasets.registerDatasetType(DATASET_TYPE, {
            builder,
            fileExtensions: ['kml'],
            icon: 'fg-polygon-pt',
            loader,
            name: 'KML',
        });
    }
}
