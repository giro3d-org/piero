<template>
    <div class="row" v-if="displayMode === 'cartesian'">
        <CoordinateFragment class="col-auto" :value="xValue" prefix="X" />
        <CoordinateFragment class="col-auto" :value="yValue" prefix="Y" />
        <CoordinateFragment class="col-auto" :value="zValue" prefix="Z" />
    </div>
    <div class="row row-cols-auto" v-if="displayMode === 'geographic'">
        <CoordinateFragment class="col" :value="latValue" prefix="Lat" suffix="°" />
        <CoordinateFragment class="col" :value="lonValue" prefix="Lon" suffix="°" />
        <CoordinateFragment class="col" :value="zValue" prefix="Alt" :suffix="unit.getSymbol()" />
    </div>
</template>

<script setup lang="ts">
    import type { Vector3Like } from 'three';

    import Coordinates from '@giro3d/giro3d/core/geographic/Coordinates';
    import CoordinateSystem from '@giro3d/giro3d/core/geographic/CoordinateSystem';
    import { LinearUnit } from '@giro3d/giro3d/core/geographic/Unit';
    import { computed } from 'vue';

    import { useGiro3dStore } from '@/stores/giro3d';

    import CoordinateFragment from './CoordinateFragment.vue';

    const { coordinates } = defineProps<{
        coordinates: Vector3Like | null;
        displayMode: 'cartesian' | 'geographic';
    }>();

    const scene = useGiro3dStore();

    const formatAltitude = (z: number): string => {
        const decimals = Math.round((z + 0) * 10);
        return (decimals / 10).toFixed(1);
    };

    const geo = computed(() =>
        coordinates
            ? new Coordinates(scene.getCRS(), coordinates.x, coordinates.y, coordinates.z).as(
                  CoordinateSystem.epsg4326,
              )
            : null,
    );

    const xValue = computed(() => (coordinates ? coordinates.x.toFixed(0) : '---'));
    const yValue = computed(() => (coordinates ? coordinates.y.toFixed(0) : '---'));
    const zValue = computed(() => (coordinates ? formatAltitude(coordinates.z) : '---'));

    const latValue = computed(() => (geo.value ? geo.value.latitude.toFixed(4) : '---.----'));
    const lonValue = computed(() => (geo.value ? geo.value.longitude.toFixed(4) : '---.----'));

    const unit = computed(() => scene.getCRS().vertical?.unit ?? LinearUnit.meters);
</script>

<style scoped></style>
