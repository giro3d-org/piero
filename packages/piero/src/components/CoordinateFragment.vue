<script setup lang="ts">
    defineProps<{ prefix: string; suffix?: string; value: string }>();
</script>

<template>
    <div class="text-muted">
        <div class="me-1">
            <span class="fw-bold">{{ prefix }}</span>
            <span class="ms-1">{{ value }}</span>
            <span v-if="suffix != null">{{ suffix }}</span>
        </div>
    </div>
</template>

<style scoped>
    div {
        font-size: small;
    }
</style>
