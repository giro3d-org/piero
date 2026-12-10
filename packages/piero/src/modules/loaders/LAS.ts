import PointCloud from '@giro3d/giro3d/entities/PointCloud';
import COPCSource from '@giro3d/giro3d/sources/COPCSource';
import LASSource from '@giro3d/giro3d/sources/LASSource';
import { Copc } from 'copc';
import { MathUtils } from 'three';
import z from 'zod';

import type { DatasetBuilder, LoadDatasetFromFile } from '@/api/dataset';
import type { PieroContext } from '@/context';
import type { Module } from '@/module';

import * as config from '@/configuration';
import { ColorMap } from '@/configuration/colormap';
import { toGiro3DColorMap } from '@/utils/Configuration';
import { getStringUrl } from '@/utils/Configuration';
import { nonNull } from '@/utils/Types';

const Style = z.object({
    colorMap: ColorMap.default({ max: 100, min: 0, ramp: 'Greys' }),
});

export const LASDataset = config.dataset.Dataset.extend({
    attribute: z.string().optional(),
    style: Style.optional(),
    url: config.url.Url,
});
export type LASDataset = z.infer<typeof LASDataset>;

const lasBuilder: DatasetBuilder = context => {
    const dataset = LASDataset.parse(context.dataset);

    const entity = new PointCloud({
        source: new LASSource({
            url: dataset.url,
        }),
    });

    return Promise.resolve({
        entities: [entity],
    });
};

const copcBuilder: DatasetBuilder = context => {
    const dataset = LASDataset.parse(context.dataset);

    const entity = new PointCloud({
        source: new COPCSource({
            url: dataset.url,
        }),
    });

    const activeAttribute = dataset.attribute;
    entity.addEventListener('initialized', () => {
        if (activeAttribute != null) {
            entity.setColoringMode('attribute');
            entity.setActiveAttribute(activeAttribute);

            if (dataset.style?.colorMap != null) {
                entity.setAttributeColorMap(
                    activeAttribute,
                    toGiro3DColorMap(dataset.style.colorMap),
                );
            }
        }
    });

    return Promise.resolve({
        entities: [entity],
    });
};

const loadFromURL: LoadDatasetFromFile = async context => {
    const url = context.file as string;

    try {
        // Try to determine if remote file is COPC
        const metadata = await Copc.create(url);
        const rootpage = await Copc.loadHierarchyPage(url, metadata.info.rootHierarchyPage);
        const rootNode = nonNull(rootpage.nodes['0-0-0-0']);
        const view = await Copc.loadPointDataView(url, metadata, rootNode);
        const pointCount = view.pointCount;
        const z = view.getter('Z');
        let min = +Infinity;
        let max = -Infinity;
        for (let i = 0; i < pointCount; i += 1) {
            const p = z(i);
            min = Math.min(p, min);
            max = Math.max(p, max);
        }

        const copc: LASDataset = {
            attribute: 'Z',
            id: MathUtils.generateUUID(),
            name: context.filename,
            style: {
                colorMap: {
                    max: max,
                    min: min,
                    ramp: 'Viridis',
                },
            },
            type: 'copc',
            url,
            visible: true,
        };

        return copc;
    } catch {
        // File is a regular LAS file.
        const las: LASDataset = {
            id: MathUtils.generateUUID(),
            name: context.filename,
            type: 'las',
            url,
            visible: true,
        };

        return Promise.resolve(las);
    }
};

const loadFromFile: LoadDatasetFromFile = context => {
    const result: LASDataset = {
        id: MathUtils.generateUUID(),
        name: context.filename,
        // TODO we currently cannot stream a COPC file from a file, it causes an error during decoding
        // (something like "Error: Invalid EVLR header length (must be 60)"),
        // so we have to use the less performant non-streamable LAS format for now.
        type: 'las',
        url: getStringUrl(context.file),
        visible: true,
    };

    return Promise.resolve(result);
};

const loader: LoadDatasetFromFile = context => {
    if (typeof context.file === 'string') {
        return loadFromURL(context);
    }

    return loadFromFile(context);
};

/**
 * Add suport for LAS files, including COPC (Cloud-Optimized point cloud) files.
 */
export default class LAS implements Module {
    public readonly id = 'builtin-loader-las';
    public readonly name: string = 'LAS';

    public initialize(context: PieroContext): Promise<void> | void {
        context.datasets.registerDatasetType('las', {
            builder: lasBuilder,
            fileExtensions: ['laz', 'las'],
            icon: 'fg-multipoint',
            loader,
            name: 'LAS',
        });

        context.datasets.registerDatasetType('copc', {
            builder: copcBuilder,
            fileExtensions: ['copc.laz'],
            icon: 'fg-multipoint',
            loader,
            name: 'Cloud-Optimized Point Cloud (COPC)',
        });
    }
}
