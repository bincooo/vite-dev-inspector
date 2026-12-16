import type {
  PluginDeclaration,
  PluginPreference,
  PluginOptions,
  PreferenceValueType,
} from './types';

/** 校验 preference 值是否满足声明里的 type。 */
function matchesType(
  value: PreferenceValueType,
  type: PluginDeclaration[string]['type'],
): boolean {
  if (!type) return true;
  if (type === 'array') return Array.isArray(value);
  return typeof value === type;
}

const hasOwn = (obj: object, key: string) =>
  Object.prototype.hasOwnProperty.call(obj, key);

/**
 * 插件级 preference：只允许读取 preferenceDeclaration 里声明的 key，
 * 未声明返回 undefined，未配置时回落到声明默认值 / 调用方默认值。
 */
export function createPreference(
  pluginName: string,
  declaration: PluginDeclaration | undefined,
  getPluginPreference: (name: string) => PluginOptions | null,
): PluginPreference {
  return {
    getPreferenceValue(key, defaultValue) {
      if (declaration && !hasOwn(declaration, key)) return undefined;
      const declared = declaration?.[key];
      const fromHost = getPluginPreference(pluginName)?.[key] as
        | PreferenceValueType
        | undefined;
      const value = fromHost ?? declared?.default ?? defaultValue;
      if (value === undefined || value === null) return defaultValue;
      if (!matchesType(value, declared?.type)) return defaultValue;
      return value;
    },
  };
}

/** 默认选项过滤：按声明白名单裁剪（对齐 customPluginFilterOptions）。 */
export function filterValidOptions(
  options: PluginOptions = {},
  declaration?: PluginDeclaration,
): PluginOptions {
  if (!declaration) return { ...options };
  const result: PluginOptions = {};
  for (const [key, value] of Object.entries(options)) {
    if (hasOwn(declaration, key)) result[key] = value;
  }
  return result;
}
