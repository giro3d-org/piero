import { EventDispatcher } from 'three';

import type { Annotation } from '@/configuration/annotation';
import type { AnnotationStore } from '@/stores/annotations';

export interface AnnotationApi extends EventDispatcher<AnnotationEvents> {
    /** Add an annotation. If an annotation already exists with the same ID, returns false. */
    add(annotation: Annotation): boolean;

    /** Gets the current number of annotations */
    get count(): number;
    /** Get an annotation by its ID */
    get(id: string): Annotation | undefined;

    /** Get all annotations */
    getAll(): Annotation[];

    /** Remove an annotation */
    remove(id: string): boolean;
}

export interface AnnotationEvents {
    created: { annotation: Annotation };
    removed: { id: string };
}

export class AnnotationApiImpl extends EventDispatcher<AnnotationEvents> implements AnnotationApi {
    public get count(): number {
        return this._store.count;
    }

    private readonly _store: AnnotationStore;

    public constructor(store: AnnotationStore) {
        super();
        this._store = store;

        store.$onAction(({ after, args, name }) => {
            after(() => {
                switch (name) {
                    case 'add':
                        this.dispatchEvent({ annotation: args[0], type: 'created' });
                        break;
                    case 'remove':
                        this.dispatchEvent({ id: args[0], type: 'removed' });
                        break;
                }
            });
        });
    }

    public add(annotation: Annotation): boolean {
        return this._store.add(annotation);
    }

    public get(id: string): Annotation | undefined {
        return this._store.get(id);
    }

    public getAll(): Annotation[] {
        return [...this._store.annotations];
    }

    public remove(id: string): boolean {
        return this._store.remove(id);
    }
}
