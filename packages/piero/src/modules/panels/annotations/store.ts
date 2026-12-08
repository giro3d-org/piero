import { defineStore } from 'pinia';
import { ref } from 'vue';

import { Configuration } from './Annotations';

export const useAnnotationPanelStore = defineStore('annotationPanel', () => {
    const configuration = ref<Configuration>(Configuration.parse({}));

    function setConfiguration(conf: Configuration): void {
        configuration.value = conf;
    }

    return {
        configuration,
        setConfiguration,
    };
});
