import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Annotation, PointAnnotation } from '@/configuration/annotation';
import type { Configuration } from '@/configuration/configuration';

import type { AnnotationStore } from './annotations';

import { useAnnotationStore } from './annotations';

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

let store: AnnotationStore = useAnnotationStore(createPinia());

beforeEach(() => {
    store = useAnnotationStore(createPinia());
});

it('should load annotations from configuration', () => {
    const store = useAnnotationStore(createPinia());

    expect(store.count).toEqual(1);
    expect(store.annotations[0]).toEqual({
        coordinate: [1, 2, 3],
        id: 'foo',
        isEditing: false,
        properties: { yummy: true },
        title: 'Foo',
        type: 'point',
        visible: true,
    });
});

describe('CRUD', () => {
    it('get', () => {
        expect(store.get('foo')).toEqual({
            coordinate: [1, 2, 3],
            id: 'foo',
            isEditing: false,
            properties: { yummy: true },
            title: 'Foo',
            type: 'point',
            visible: true,
        });
    });

    it('add', () => {
        const ann: PointAnnotation = {
            coordinate: [4, 5, 6],
            id: 'bar',
            properties: { whammy: 'yes' },
            title: 'Bar',
            type: 'point',
        };

        expect(store.add(ann)).toEqual(true);
        expect(store.add(ann)).toEqual(false);

        expect(store.get('foo')).toBeDefined();
        expect(store.get('bar')).toEqual({
            coordinate: [4, 5, 6],
            id: 'bar',
            isEditing: false,
            properties: { whammy: 'yes' },
            title: 'Bar',
            type: 'point',
            visible: true,
        });
    });

    it('remove', () => {
        expect(store.remove('foo')).toEqual(true);
        expect(store.remove('foo')).toEqual(false);

        expect(store.get('foo')).toBeUndefined();
    });
});
