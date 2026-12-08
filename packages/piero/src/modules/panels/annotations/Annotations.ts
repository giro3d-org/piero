import z from 'zod';

import type { PieroContext } from '@/context';
import type { Module } from '@/module';

import AnnotationPanel from './AnnotationPanel.vue';
import { useAnnotationPanelStore } from './store';

export const Configuration = z.object({
    showCreateLineButton: z.boolean().optional().default(true),
    showCreatePointButton: z.boolean().optional().default(true),
    showCreatePolygonButton: z.boolean().optional().default(true),
    showExportButton: z.boolean().optional().default(true),
    showImportButton: z.boolean().optional().default(true),
});

export type Configuration = z.infer<typeof Configuration>;

export default class Annotations implements Module {
    public readonly id = 'builtin-panel-annotations';
    public readonly name = 'Annotations panel';

    public initialize(context: PieroContext): Promise<void> | void {
        const config = Configuration.parse(context.configuration.modules?.[this.id] ?? {});
        const store = useAnnotationPanelStore();
        store.setConfiguration(config);

        context.panels.register({
            component: AnnotationPanel,
            icon: 'bi-vector-pen',
            id: 'annotations',
            title: 'Annotations',
        });
    }
}
