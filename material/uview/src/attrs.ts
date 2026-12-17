import { createAttrHelpers, textAttr } from '@vdi/shared/catalog';
export { textAttr, placeholderAttr } from '@vdi/shared/catalog';

export const { boolAttr, disabledAttr, eventAttr, sizeAttr } =
  createAttrHelpers({
    sizes: ['default', 'mini', 'small'],
    boolValue: 'false',
  });

export const modelAttr = (label = '双向绑定') => textAttr('v-model', label);
