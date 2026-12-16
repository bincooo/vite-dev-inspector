import { createAttrHelpers, textAttr } from '@vite-dev-inspector/shared/catalog';
export { textAttr, placeholderAttr } from '@vite-dev-inspector/shared/catalog';

export const { boolAttr, disabledAttr, eventAttr, sizeAttr } =
  createAttrHelpers({
    sizes: ['default', 'mini', 'small'],
    boolValue: 'false',
  });

export const modelAttr = (label = '双向绑定') => textAttr('v-model', label);
