import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Annotation } from '@/configuration/annotation';
import type { Configuration } from '@/configuration/configuration';

import { useAnnotationStore } from '@/stores/annotations';

import type { AnnotationApi } from './annotations';

import { AnnotationApiImpl } from './annotations';

const configAnnotations: Annotation[] = vi.hoisted(() => [
    {
        coordinate: [1, 2, 3],
        id: 'foo',
        properties: { yummy: true },
        title: 'Foo',
        type: 'point',
    },
]);

vi.mock(import('@/configurationLoader'), () => ({
    getConfig: (): Configuration =>
        ({
            annotations: configAnnotations,
        }) as Configuration,
}));

let api: AnnotationApi;
beforeEach(() => {
    api = new AnnotationApiImpl(useAnnotationStore(createPinia()));
});

describe('CRUD', () => {
    it('get', () => {
        expect(api.get('foo')).toEqual({
            coordinate: [1, 2, 3],
            id: 'foo',
            isEditing: false,
            properties: { yummy: true },
            title: 'Foo',
            type: 'point',
            visible: true,
        });
    });
});
