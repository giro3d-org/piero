import type { Object3D } from 'three';

import { MathUtils, Quaternion, Vector3 } from 'three';
import { EventDispatcher } from 'three';

export interface StartStopListenerEvents<T extends Object3D> {
    started: { object: T };
    stopped: { object: T };
}

// Radians per second
const MIN_ANGULAR_SPEED = MathUtils.degToRad(0.01);
// Scene units per second
const MIN_SPEED = 0.01;

export default class StartStopListener<T extends Object3D> extends EventDispatcher<
    StartStopListenerEvents<T>
> {
    private _isMoving: boolean = false;
    private _lastPosition: Vector3 = new Vector3(0, 0, 0);
    private _lastQuaternion: Quaternion = new Quaternion();
    private _now = performance.now();

    public constructor(private readonly _trackedObject: T) {
        super();
    }

    public update(): void {
        const now = performance.now();
        const dt = (now - this._now) / 1000;
        this._now = now;

        const object = this._trackedObject;
        const origin = object.position;
        const quaternion = object.quaternion;

        const dd = origin.distanceTo(this._lastPosition);
        const ad = quaternion.angleTo(this._lastQuaternion);

        const linearSpeed = dd / dt;
        const angularSpeed = ad / dt;

        const isNowMoving = linearSpeed > MIN_SPEED || angularSpeed > MIN_ANGULAR_SPEED;

        if (isNowMoving) {
            if (!this._isMoving) {
                queueMicrotask(() => this.dispatchEvent({ object, type: 'started' }));
            }
        } else {
            if (this._isMoving) {
                queueMicrotask(() => this.dispatchEvent({ object, type: 'stopped' }));
            }
        }

        this._isMoving = isNowMoving;
        this._lastPosition.copy(origin);
        this._lastQuaternion.copy(quaternion);
    }
}
