import { createAttrHelpers, textAttr } from '@vite-dev-inspector/shared/catalog';
export { textAttr, placeholderAttr } from '@vite-dev-inspector/shared/catalog';

export const { boolAttr, disabledAttr, eventAttr, sizeAttr } =
  createAttrHelpers({
    sizes: ['large', 'middle', 'small'],
    boolSetters: ['BoolSetter', 'CodeSetter'],
    eventValue: '(event) => { }',
  });

export const allowClearAttr = (defaultValue?: string) =>
  boolAttr('allow-clear', '允许清除', defaultValue);

export const modelAttr = (name: string) => textAttr(name, '双向绑定');
