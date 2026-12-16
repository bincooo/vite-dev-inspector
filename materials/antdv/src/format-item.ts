import type { ComponentItem } from '@vite-dev-inspector/shared';

// 与 a-* 标签的标准 PascalCase 转换不一致的导出名。
const aliases: Record<string, string> = {
  'a-range-picker': 'DateRangePicker',
  'a-textarea': 'TextArea',
  'a-qrcode': 'QRCode',
};

function componentName(tag: string): string {
  return (
    aliases[tag] ??
    tag.slice(1).replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
  );
}

/** 目录只维护一份 a-* 模板。按需引入时同时转换子组件，按出现顺序去重。 */
export function formatItem(
  item: ComponentItem,
  capitalLetters: boolean,
): ComponentItem {
  const { label, icon, attrs } = item;
  let { tag, snippet } = item;
  let imports: string[] | undefined;
  if (capitalLetters) {
    tag = componentName(tag);
    const names = new Set([tag]);
    snippet = snippet.replace(
      /(<\/?)(a-[a-z0-9-]+)(?=[\s/>])/g,
      (_, prefix: string, child: string) => {
        const name = componentName(child);
        names.add(name);
        return prefix + name;
      },
    );
    imports = [`import { ${[...names].join(', ')} } from "antdv-next";`];
  }
  return { tag, imports, label, icon, snippet, attrs };
}
