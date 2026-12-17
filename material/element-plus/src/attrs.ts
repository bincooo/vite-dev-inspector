import { createAttrHelpers, textAttr } from '@vdi/shared/catalog';
export { textAttr, placeholderAttr } from '@vdi/shared/catalog';

// Element Plus 的尺寸档位是 large / default / small；布尔属性用开关或代码输入。
export const { boolAttr, disabledAttr, eventAttr, sizeAttr } =
  createAttrHelpers({
    sizes: ['large', 'default', 'small'],
    boolSetters: ['BoolSetter', 'CodeSetter'],
    eventValue: '(event) => { }',
  });

/** el-input / el-select 等清空按钮统一叫 clearable。 */
export const clearableAttr = (defaultValue?: string) =>
  boolAttr('clearable', '可清空', defaultValue);

/** Element Plus 的表单控件都是不带参数的 `v-model`。 */
export const modelAttr = (name = 'v-model') => textAttr(name, '双向绑定');
