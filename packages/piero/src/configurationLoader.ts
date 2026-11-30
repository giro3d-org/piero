import type z from 'zod';

import CoordinateSystem from '@giro3d/giro3d/core/geographic/CoordinateSystem';

import type { CrsDefinition } from './configuration/crs';

import { Configuration, ConfigurationError } from './configuration/configuration';
import { type DatasetOrGroup, isDatagroupConfig, visit } from './configuration/dataset';
import Fetcher from './utils/Fetcher';

export type ConfigurationOutput = z.output<typeof Configuration>;

let currentConfiguration: Readonly<ConfigurationOutput> | null = null;

/** Check for errors that cannot be caught by Zod validation */
function checkConfiguration(config: Configuration): void {
    if (config.data) {
        checkUniqueDatasetsIds(config.data);
    }
}

function checkUniqueDatasetsIds(data: DatasetOrGroup[]): void {
    const ids = new Set<string>();

    data.forEach(item =>
        visit(item, ds => {
            if (!isDatagroupConfig(ds)) {
                if (ids.has(ds.id)) {
                    throw new ConfigurationError(`Duplicate dataset id: ${ds.id}`);
                }
                ids.add(ds.id);
            }
        }),
    );
}

export function getConfig(): Readonly<ConfigurationOutput> {
    if (currentConfiguration == null) {
        throw new Error('No configuration loaded');
    }
    return currentConfiguration;
}

export async function loadRemoteConfiguration(url: string): Promise<ConfigurationOutput> {
    const json = await Fetcher.fetchJson(url);

    return Configuration.parse(json);
}

export async function setConfiguration(newConfiguration: Configuration): Promise<void> {
    checkConfiguration(newConfiguration);

    const actual = Configuration.parse(newConfiguration);
    let crsToRegister: CrsDefinition[] = [];

    if (actual.crsDefinitions == null) {
        console.warn(
            'Configuration is not specifying CRS definitions. You should define the projections you use. See https://gitlab.com/giro3d/piero/-/issues/78 for more information.',
        );

        crsToRegister.push(
            {
                definition:
                    '+proj=lcc +lat_0=46.5 +lon_0=3 +lat_1=49 +lat_2=44 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs',
                name: 'EPSG:2154',
            },
            {
                definition:
                    '+proj=merc +a=6378137 +b=6378137 +lat_ts=0 +lon_0=0 +x_0=0 +y_0=0 +k=1 +units=m +nadgrids=@null +wktext +no_defs +type=crs',
                name: 'EPSG:3857',
            },
            {
                definition:
                    '+proj=lcc +lat_1=45.25 +lat_2=46.75 +lat_0=46 +lon_0=3 +x_0=1700000 +y_0=5200000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
                name: 'EPSG:3946',
            },
            {
                definition:
                    '+proj=lcc +lat_0=48 +lon_0=3 +lat_1=47.25 +lat_2=48.75 +x_0=1700000 +y_0=7200000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs',
                name: 'EPSG:3948',
            },
            { definition: '+proj=longlat +ellps=GRS80 +no_defs +type=crs', name: 'EPSG:4171' },
            { definition: '+proj=longlat +datum=WGS84 +no_defs +type=crs', name: 'EPSG:4326' },
            {
                definition:
                    'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]',
                name: 'IGNF:WGS84G',
            },
        );
    } else {
        crsToRegister = actual.crsDefinitions;
    }

    for (const { definition, name } of crsToRegister) {
        try {
            CoordinateSystem.register(name, definition);
        } catch (error: unknown) {
            console.error(`Failed to register CRS "${name}" as "${definition}".`);
            throw error;
        }
    }

    currentConfiguration = actual;
    // Reserve promise usage for future
    return Promise.resolve();
}
