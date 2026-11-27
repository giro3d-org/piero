import type { LookAt } from '@/configuration/lookAt';
import type { PieroContext } from '@/context';
import type { Module } from '@/module';

import { useCameraStore } from '@/stores/camera';

const PARAMS = {
    alt: 'alt',
    heading: 'heading',
    lat: 'lat',
    lon: 'lon',
    tilt: 'tilt',
};

function doUpdateUrl(lookAt: LookAt): void {
    const url = new URL(document.URL);

    const params = url.searchParams;

    params.set(PARAMS.lat, lookAt.latitude.toFixed(8));
    params.set(PARAMS.lon, lookAt.longitude.toFixed(8));
    params.set(PARAMS.alt, lookAt.altitude.toFixed(1));
    params.set(PARAMS.heading, lookAt.heading.toFixed(1));
    params.set(PARAMS.tilt, lookAt.tilt.toFixed(1));

    window.history.replaceState({}, '', url.toString());
}

function equals(a: LookAt, b: LookAt): boolean {
    if (Math.abs(a.latitude - b.latitude) > 0.00000001) {
        return false;
    }
    if (Math.abs(a.longitude - b.longitude) > 0.00000001) {
        return false;
    }
    if (Math.abs(a.altitude - b.altitude) > 0.5) {
        return false;
    }
    if (Math.abs(a.heading - b.heading) > 0.1) {
        return false;
    }
    if (Math.abs(a.tilt - b.tilt) > 0.1) {
        return false;
    }

    return true;
}

export default class UrlCoordinates implements Module {
    public readonly id = 'builtin-url-coordinates';
    public readonly name = 'Coordinates in URL';

    private readonly _camera = useCameraStore();
    private _lastLookAt: LookAt | null = null;

    private _timeout: NodeJS.Timeout | undefined;

    public initialize(context: PieroContext): Promise<void> | void {
        context.events.addEventListener('updated', this.updateUrl.bind(this));
        context.events.addEventListener('ready', this.setCameraPositionFromUrlValues.bind(this));
    }

    private setCameraPositionFromUrlValues(): void {
        const url = new URL(document.URL);

        const params = url.searchParams;

        const parse = (param: string): number | null => {
            const val = params.get(param);
            if (val == null) {
                return null;
            }

            return Number.parseFloat(val);
        };

        const latitude = parse(PARAMS.lat);
        const longitude = parse(PARAMS.lon);
        const altitude = parse(PARAMS.alt);
        const heading = parse(PARAMS.heading);
        const tilt = parse(PARAMS.tilt);

        if (
            latitude != null &&
            longitude != null &&
            altitude != null &&
            heading != null &&
            tilt != null
        ) {
            const lookAt: LookAt = {
                altitude,
                heading,
                latitude,

                longitude,
                tilt,
            };

            this._camera.goTo(lookAt);
        }
    }

    private updateUrl(): void {
        const lookAt = this._camera.cameraPosition;
        if (!lookAt) {
            return;
        }

        if (this._lastLookAt && equals(this._lastLookAt, lookAt)) {
            return;
        }

        clearTimeout(this._timeout);
        this._timeout = setTimeout(() => {
            this._lastLookAt = lookAt;
            doUpdateUrl(lookAt);
        }, 25);
    }
}
