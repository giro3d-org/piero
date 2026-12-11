<script setup lang="ts">
    import { ref } from 'vue';

    import ModalOverlay from '@/components/ModalOverlay.vue';

    defineEmits<{ cancel: []; ok: [name: string] }>();
    const name = ref('Untitled');
</script>

<template>
    <ModalOverlay
        :show="true"
        :show-cancel-button="true"
        :show-ok-button="true"
        title="New annotation"
        @cancel="$emit('cancel')"
        @ok="$emit('ok', name)"
    >
        <form>
            <div class="mb-4">
                <label for="input-annotation-name" class="form-label">Name</label>
                <input
                    type="text"
                    class="form-control"
                    placeholder="New annotation"
                    v-model="name"
                    id="input-annotation-name"
                />
            </div>
        </form>
    </ModalOverlay>
</template>
