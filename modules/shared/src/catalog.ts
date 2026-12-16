import type { ComponentAttr } from './componentConfig';

/** API 和注入页面的目录只含数据；扩展脚本另行注入。 */
export function toComponentEntries<T extends { expand?: string }>(
  config?: readonly T[],
) {
  return (config ?? []).map(({ expand: _expand, ...entry }) => entry);
}

export function textAttr(
  name: string,
  label: string,
  extra: Partial<ComponentAttr> = {},
): ComponentAttr {
  return { name, label, group: '属性', ...extra };
}

export function placeholderAttr(defaultValue = '请输入'): ComponentAttr {
  return textAttr('placeholder', '占位文本', { defaultValue });
}

/** 物料库只指定差异。每次构造都返回独立的可变属性和选项数组。 */
export function createAttrHelpers(defaults: {
  sizes: string[];
  boolValue?: string;
  boolSetters?: string[];
  eventValue?: string;
}) {
  function boolAttr(
    name: string,
    label: string,
    defaultValue = defaults.boolValue,
  ): ComponentAttr {
    const attr = textAttr(name, label, {
      defaultValue,
      options: ['true', 'false'],
    });
    if (defaults.boolSetters) attr.setter = [...defaults.boolSetters];
    return attr;
  }

  function eventAttr(
    name: string,
    label: string,
    defaultValue = defaults.eventValue,
  ): ComponentAttr {
    const attr: ComponentAttr = { name, label, group: '事件' };
    if (defaultValue !== undefined) attr.defaultValue = defaultValue;
    return attr;
  }

  return {
    boolAttr,
    eventAttr,
    disabledAttr: () => boolAttr('disabled', '禁用'),
    sizeAttr: (options = [...defaults.sizes]) =>
      textAttr('size', '尺寸', { options }),
  };
}
