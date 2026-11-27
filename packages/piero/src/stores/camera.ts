import type Entity3D from '@giro3d/giro3d/entities/Entity3D';
import type { Box3, Object3D } from 'three';
import type { Ref } from 'vue';

import { defineStore } from 'pinia';
import { ref } from 'vue';

import type { LookAt } from '@/configuration/lookAt';
import type NavigationMode from '@/types/NavigationMode';

export const useCameraStore = defineStore('camera', () => {
    const cameraPosition = ref<LookAt>();
    const navigationMode = ref<NavigationMode>('orbit');
    const _isUserInteracting = ref<boolean>(false);

    function setCurrentPosition(pos: LookAt): void {
        cameraPosition.value = pos;
    }

    /** Gets the navigation mode */
    function getNavigationMode(): NavigationMode {
        return navigationMode.value;
    }

    function getNavigationModeRef(): Ref<NavigationMode> {
        return navigationMode;
    }

    /** Updates the navigation mode */
    function setNavigationMode(mode: NavigationMode): void {
        navigationMode.value = mode;
    }

    /** Gets wether the user is interacting with the controls or not */
    function isUserInteracting(): boolean {
        return _isUserInteracting.value;
    }

    /** Sets whether the user is interacting */
    function setIsUserInteracting(value: boolean): void {
        _isUserInteracting.value = value;
    }

    /** Moves the camera to look to an object from top-down with a smooth transition */
    function lookTopDownAt(_obj: Box3 | Entity3D | Object3D): void {
        // Nothing to do, rely on action listeners.
    }

    function goTo(_lookAt: LookAt): void {
        // Nothing to do, rely on action listeners.
    }

    return {
        cameraPosition,
        getNavigationMode,
        getNavigationModeRef,
        goTo,
        isUserInteracting,
        lookTopDownAt,
        setCurrentPosition,
        setIsUserInteracting,
        setNavigationMode,
    };
});
