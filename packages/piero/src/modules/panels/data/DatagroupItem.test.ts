import type { Mock } from 'vitest';
import type { Component } from 'vue';

import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { beforeEach, expect, it, vi } from 'vitest';

import { useDatasetPanelStore } from '@/stores/datasetPanel';
import { Datagroup } from '@/types/Dataset';

import DatagroupItem from './DatagroupItem.vue';
import DatasetOrGroupItem from './DatasetOrGroupItem.vue';

vi.mock('@/stores/datasets', () => ({
    useDatasetStore: (): {} => ({}),
}));

let group: Datagroup;

beforeEach(() => {
    group = new Datagroup({
        children: [
            {
                id: 'aab8ab8c-6861-43b5-9c8b-f54e25828fa3',
                name: 'a',
                type: 'testType',
            },
            {
                id: 'ecbe0919-7c2f-437c-a60c-baac295eb076',
                name: 'ab',
                type: 'testType',
            },
            {
                id: 'c8664cc8-bbd3-4bf7-8a61-7d32ab75aef9',
                name: 'abc',
                type: 'testType',
            },
            {
                id: '6f99436a-61cb-405a-ad72-0b708afd1fcc',
                name: 'bcda',
                type: 'testTypeB',
            },
        ],
        name: 'my group',
        type: 'group',
        visible: true,
    });
});

it.for([true, false])('filters all children if %s', value => {
    // tests that all child elements of a datagroup have filter(...) called
    const childMocks: Mock[] = [];

    const pinia = createPinia();
    const datasetPanelStore = useDatasetPanelStore(pinia);
    datasetPanelStore.setExpanded(group.uuid, true);

    const datasetOrGroupItemStub: Component = {
        props: ['dataset'],
        setup(props, { expose }) {
            const m = vi.fn().mockReturnValue(value);
            childMocks.push(m);
            expose({
                filter: m,
            });
        },
        template: '<div />',
    };
    const wrapper = mount(DatagroupItem, {
        global: {
            stubs: {
                DatasetOrGroupItem: datasetOrGroupItemStub,
            },
        },
        props: {
            group: group,
        },
    });

    const children = wrapper.findAllComponents(DatasetOrGroupItem);

    expect(children.length).toBe(childMocks.length);
    expect(children.length).toBe(4);

    // @ts-expect-error wrong typing
    wrapper.vm.filter('', 'all-types', []);
    // @ts-expect-error wrong typing
    wrapper.vm.filter('a', 'all-types', []);
    // @ts-expect-error wrong typing
    wrapper.vm.filter('ab', 'all-types', []);
    // @ts-expect-error wrong typing
    wrapper.vm.filter('c', 'testType', []);
    // @ts-expect-error wrong typing
    wrapper.vm.filter('c', 'testTypeB', []);
    // @ts-expect-error wrong typing
    wrapper.vm.filter('', 'testTypeB', []);

    for (const m of childMocks) {
        expect(m).toHaveBeenCalledTimes(6);
    }
});
