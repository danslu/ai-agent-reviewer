export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Record<string, unknown>
    ? DeepPartial<T[K]>
    : T[K] extends Array<infer U>
    ? Array<DeepPartial<U>>
    : T[K];
};
