import z from 'zod';

/**
 * Base for all datasets in a Piero configuration.
 */
export interface Dataset {
    /**
     * The dataset attribution.
     */
    attribution?: string;
    /**
     * The dataset unique identifier.
     * Used by some modules to unambiguously find a dataset.
     */
    id: string;
    /**
     * The name of the dataset to display in the UI.
     */
    name: string;
    /**
     * The dataset's default opacity.
     * @defaultValue 1
     */
    opacity?: number;
    /**
     * The dataset type key, used to determine which loader to use.
     */
    type: string;
    /**
     * The dataset's default visibility.
     * @defaultValue false
     */
    visible?: boolean;
    /**
     * Additional properties added by dataset loaders (e.g., url, position, etc).
     * @internal
     */
    [key: string]: unknown;
}

export const Dataset = z
    .object({
        group: z.literal(false).optional().default(false),
        /**
         * The name of the dataset to display in the UI.
         */
        name: z.string().nonempty(),
        /**
         * The dataset unique identifier.
         * Used by some modules to unambiguously find a dataset.
         */
        id: z.string().nonempty(),
        /**
         * The dataset's default opacity.
         * @defaultValue 1
         */
        opacity: z.number().min(0).max(1).default(1).optional(),
        /**
         * The dataset type key, used to determine which loader to use.
         */
        type: z.string().nonempty(),
        /**
         * The dataset's default visibility.
         * @defaultValue false
         */
        visible: z.boolean().default(false).optional(),
        /**
         * The dataset attribution.
         */
        attribution: z.string().optional(),
    })
    .loose();
const _typeCheck: Dataset = {} as z.infer<typeof Dataset>;
z.globalRegistry.add(Dataset, { id: 'Dataset' });

/**
 * A Datagroup is a folder that allows grouping datasets (or other groups).
 */
export type Datagroup = {
    children: DatasetOrGroup[];
    group: true;
    name: string;
    visible?: boolean;
};

export type DatasetOrGroup = Datagroup | Dataset;

/** @internal */
export const Datagroup = z.lazy(() =>
    z.object({
        children: z.array(DatasetOrGroup),
        group: z.literal(true),
        /**
         * The name of the folder to display in the UI.
         */
        name: z.string().nonempty(),
        /**
         * The default visibility of the group.
         */
        visible: z.boolean().default(false).optional(),
    }),
);
z.globalRegistry.add(Datagroup, { id: 'Datagroup' });

export const DatasetOrGroup: z.ZodType<DatasetOrGroup> = z.discriminatedUnion('group', [
    Datagroup,
    Dataset,
]);
z.globalRegistry.add(DatasetOrGroup, { id: 'DatasetOrGroup' });

export function isDatagroupConfig(ds: DatasetOrGroup): ds is Datagroup {
    return ds.group === true;
}

export function visit(item: DatasetOrGroup, callback: (item: DatasetOrGroup) => void): void {
    callback(item);

    if (isDatagroupConfig(item)) {
        item.children.forEach(c => visit(c, callback));
    }
}
