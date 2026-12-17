import type {
  EngineConfig,
  Preference,
  PreferenceValueType,
  Unregister,
} from './types';

/** 引擎全局配置（对齐 engineConfig.get / set / onChange）。 */
export function createEngineConfig(
  initial: Record<string, unknown> = {},
  engineVersion = '0.0.1',
): EngineConfig & {
  setEngineVersion(v: string): void;
  setPreferenceValue(key: string, value: PreferenceValueType): void;
} {
  const store = new Map<string, unknown>(Object.entries(initial));
  const watchers = new Map<string, Set<(value: unknown) => void>>();
  let version = engineVersion;
  const preferenceStore = new Map<string, PreferenceValueType>();

  const preference: Preference = {
    get(key, defaultValue) {
      return preferenceStore.has(key)
        ? preferenceStore.get(key)
        : (defaultValue ?? null);
    },
    contains(key) {
      return preferenceStore.has(key);
    },
  };

  return {
    get<T = unknown>(key: string, defaultValue?: T): T | undefined {
      return (store.has(key) ? store.get(key) : defaultValue) as T | undefined;
    },
    set(key: string, value: unknown): void {
      store.set(key, value);
      for (const cb of [...(watchers.get(key) ?? [])]) cb(value);
      for (const cb of [...(watchers.get('*') ?? [])]) cb(value);
    },
    has(key: string): boolean {
      return store.has(key);
    },
    onChange(key: string, cb: (value: unknown) => void): Unregister {
      let set = watchers.get(key);
      if (!set) {
        set = new Set();
        watchers.set(key, set);
      }
      set.add(cb);
      return () => {
        set!.delete(cb);
        if (!set!.size) watchers.delete(key);
      };
    },
    getEngineVersion: () => version,
    setEngineVersion(v: string): void {
      version = v;
    },
    setPreferenceValue(key: string, value: PreferenceValueType): void {
      preferenceStore.set(key, value);
    },
    getPreference: () => preference,
  };
}
