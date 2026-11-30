<script setup lang="ts">
    defineProps<{
        show: boolean;
        showCancelButton?: boolean;
        showCloseButton?: boolean;
        showOkButton?: boolean;
        title: string;
    }>();

    defineEmits<{
        cancel: [];
        close: [];
        ok: [];
    }>();
</script>

<template>
    <div v-if="show">
        <div class="background"></div>
        <div
            :class="['modal', 'fade', 'd-block', show ? 'show' : null]"
            tabindex="-1"
            aria-labelledby="modalLabel"
            aria-hidden="true"
        >
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h1 class="modal-title fs-5" id="modalLabel">{{ title }}</h1>
                        <button
                            v-if="showCloseButton"
                            type="button"
                            class="btn-close"
                            @click="$emit('close')"
                            data-bs-dismiss="modal"
                            aria-label="Close"
                        ></button>
                    </div>
                    <div class="modal-body"><slot></slot></div>
                    <div class="modal-footer">
                        <button
                            type="button"
                            v-if="showCloseButton"
                            @click="$emit('close')"
                            class="btn btn-secondary"
                            data-bs-dismiss="modal"
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            v-if="showCancelButton"
                            @click="$emit('cancel')"
                            class="btn btn-secondary"
                            data-bs-dismiss="modal"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            @click="$emit('ok')"
                            v-if="showOkButton"
                            class="btn btn-primary"
                            data-bs-dismiss="modal"
                        >
                            OK
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
    .background {
        opacity: 0.5;
        position: fixed;
        z-index: 1;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background-color: black;
    }
</style>
