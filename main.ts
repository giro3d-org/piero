import type { ModuleConstructor, PieroApplication } from '@giro3d/piero';

import { createPieroApp, loadRemoteConfiguration } from '@giro3d/piero';
import { CityJSONLoader } from '@giro3d/piero-plugin-cityjson';
import { GeohashGeocoder } from '@giro3d/piero-plugin-geohash';
import { OBJLoader } from '@giro3d/piero-plugin-obj';
// Import Giro3D CSS
import '@giro3d/piero/piero.css';

// You can customize Piero's theme by using a custom .scss file
import './theme.scss';
import { analysis, loaders, misc, panels, search, widgets } from '@giro3d/piero/modules';
import z, { ZodError } from 'zod';

class Environment {
    public readonly baseUrl: string;
    public readonly title: string;

    public constructor() {
        this.baseUrl = import.meta.env.VITE_BASE_URL;
        this.title = import.meta.env.VITE_APP_TITLE ?? 'Piero';
    }
}

// Load the environment variables.
const env = new Environment();

function showError(e: Error): void {
    let messages: string[] = [];

    if (e instanceof ZodError) {
        messages = z.prettifyError(e).split('\n');
    } else {
        messages = [e.message];
    }

    const node = document.getElementById('app') as HTMLElement;
    node.innerHTML = `
            <div class="alert alert-danger m-4" role="alert">
              <h4 class="alert-heading"><i class="bi bi-exclamation-diamond-fill"></i> Invalid configuration</h4>
              ${messages.map(msg => `<span>${msg}</span><br/>`)}

              <hr>
              <p class="mb-0">Check your configuration file and retry.</p>
            </div>
        `;
}

async function start(): Promise<PieroApplication> {
    // Piero can either load a remote configuration from the provided 'config' URL param
    // i.e: http://piero.giro3d.org?config=my-remote-configuration.json
    // or load the static configuration file (config.ts) in the same folder as this file.
    const params = new URLSearchParams(document.location.search);
    const configurationUrl = params.get('config');
    let configuration = 'demo.json';
    let fallback = false;

    if (configurationUrl != null) {
        try {
            configuration = await loadRemoteConfiguration(configurationUrl);
        } catch (e) {
            console.warn(`Failed to fetch configuration from ${configurationUrl}`, e);
            fallback = true;
        }
    }

    // The list of all optional modules we want to use.
    // Since this is the default Piero app, we load all the modules
    // for demonstration purposes. However, in a customized Piero app,
    // you will want to select as few modules as possible for the best
    // performance and bundle size.
    const modules: ModuleConstructor[] = [
        /**
         * Miscellaneous modules
         */
        misc.Tour,
        misc.DownloadDataset,
        misc.PostProcessEntities,
        misc.Graticule,
        misc.UrlCoordinates,

        /**
         * Widgets
         */
        widgets.Attribution,
        widgets.Minimap,
        widgets.Coordinates,
        widgets.Navigation,

        /**
         * Toolbar panels
         */
        panels.Data,
        panels.Annotations,
        panels.Measurements,
        panels.Analysis,
        panels.Bookmarks,
        panels.Settings,
        panels.About,

        /**
         * Data loaders
         */

        // Built-in
        // You can also use `...loaders.all` to load all of them
        loaders.LAS,
        loaders.KML,
        loaders.GPX,
        loaders.GeoJSON,
        loaders.IFC,
        loaders.OSM,
        loaders.TMS,
        loaders.WMS,
        loaders.WMTS,
        loaders.GeoTIFF,
        loaders.Tiles3D,
        loaders.Mapbox,
        loaders.Potree,
        loaders.BDTopoLoader,

        // External plugins
        CityJSONLoader,
        OBJLoader,

        /**
         * Analysis tools
         */
        analysis.FloodingPlane,
        analysis.CrossSection,
        analysis.ClippingBox,

        /**
         * Search-related modules
         */
        // Built-in
        search.CoordinatesSearch,
        search.FrenchBanGeocoder,
        search.PhotonGeocoder,

        // External plugins
        GeohashGeocoder,
    ];

    // We are now ready to instantiate Piero on the #app DOM element of our webpage.*
    const app = await createPieroApp({
        baseUrl: env.baseUrl,
        configuration,
        container: '#app',
        modules,
    });
    if (fallback) {
        console.warn('Piero instantiated with default configuration.', app);
        app.context.notifications.warning(
            app.context.configuration.title ?? 'Configuration',
            'Could not use provided configuration, loaded default configuration instead.',
        );
    } else {
        console.info('Piero instantiated successfully.', app);
        app.context.notifications.success(
            app.context.configuration.title ?? 'Configuration',
            'Loading successful.',
        );
    }
    return app;
}

start()
    .then(app => {
        const configName = app.context.configuration.title;
        if (configName != null) {
            document.title = `${configName} · ${env.title}`;
        } else {
            document.title = env.title;
        }
    })
    .catch((e: Error) => {
        console.error('Failed to instanciate Piero', e);
        showError(e);
    });
