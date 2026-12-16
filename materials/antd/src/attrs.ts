import { createAttrHelpers } from '@vite-dev-inspector/shared/catalog';

export { textAttr } from '@vite-dev-inspector/shared/catalog';

/** React antd 属性：尺寸三档；事件 prop 值带花括号（面板写回约定）。 */
export const { boolAttr, disabledAttr, eventAttr, sizeAttr } =
  createAttrHelpers({
    sizes: ['small', 'middle', 'large'],
    boolSetters: ['BoolSetter', 'CodeSetter'],
    eventValue: '{(e) => {}}',
  });
