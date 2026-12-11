export interface EventListener<E> {
    on<K extends keyof E>(event: K, listener: (value: E[K]) => void): void;
}
