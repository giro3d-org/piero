import type { Vector3 } from 'three';

export interface Attribute {
    key: string;
    value: unknown;
}
export type AttributesGroups = Map<string, Attribute[]>;

export default class Feature {
    public readonly attributes: AttributesGroups;
    public readonly point: Vector3;

    public constructor(attributes: AttributesGroups, point: Vector3) {
        this.attributes = attributes;
        this.point = point.clone();
    }
}
