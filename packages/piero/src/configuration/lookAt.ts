/* eslint-disable perfectionist/sort-objects */

import type { Camera } from 'three';

import Coordinates from '@giro3d/giro3d/core/geographic/Coordinates';
import CoordinateSystem from '@giro3d/giro3d/core/geographic/CoordinateSystem';
import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import z from 'zod';

import type { CrsName } from './crs';

import { Degree, Meter } from './units';

export interface LookAt {
    altitude: Meter;
    heading: Degree;
    latitude: Degree;

    longitude: Degree;
    tilt: Degree;
}

export const LookAt: z.ZodType<LookAt> = z.object({
    latitude: Degree,
    longitude: Degree,
    altitude: Meter,

    heading: Degree,
    tilt: Degree,
});
z.globalRegistry.add(LookAt, { id: 'LookAt' });

const FORWARD = new Vector3(0, 1, 0);
const quaternion = new Quaternion();
const direction = new Vector3();
const coordinates = new Coordinates(CoordinateSystem.epsg3857, 0, 0, 0);

function toLookAtLocal(crs: CoordinateSystem, camera: Camera): LookAt {
    // Assumes that the local position is the world position since
    // we generally put cameras at the root of the scene graph.
    const { x, y, z } = camera.position;

    // Of course this assumes that we are in a local coordinate system where Z is up.
    const { latitude, longitude } = coordinates
        .set(typeof crs === 'string' ? CoordinateSystem.get(crs) : crs, x, y, z)
        .as(CoordinateSystem.epsg4326);

    camera.getWorldDirection(direction);

    quaternion.setFromUnitVectors(new Vector3(0, 1, 0), direction);
    const euler = new Euler(0, 0, 0, 'ZXY').setFromQuaternion(quaternion, 'ZXY');

    // Note that heading rotates clockwise, so we have to invert the rotation
    const heading = MathUtils.radToDeg(-euler.z);
    const tilt = MathUtils.radToDeg(euler.x);

    return { altitude: z, heading, latitude, longitude, tilt };
}

export function getLookAtTarget(origin: Vector3, lookAt: LookAt): Vector3 {
    // TODO this assumes that heading = 0 is north,
    // which is the case of most, but not all coordinate systems...
    const heading = MathUtils.degToRad(lookAt.heading);
    const tilt = MathUtils.degToRad(lookAt.tilt);

    // We don't support roll currently, because the camera controller
    // does not seem to support it as well.
    const roll = 0;

    const euler = new Euler(tilt, roll, -heading, 'ZXY');

    const target = origin.clone().addScaledVector(FORWARD.clone().applyEuler(euler), 1000);

    return target;
}

export function toLookAt(crs: CoordinateSystem | CrsName, camera: Camera): LookAt {
    const actualCrs = typeof crs === 'string' ? CoordinateSystem.get(crs) : crs;
    if (actualCrs.isEpsg(4978)) {
        throw new Error('Globe is not supported yet');
    }
    return toLookAtLocal(actualCrs, camera);
}
