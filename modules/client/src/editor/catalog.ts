import type { PropEntry } from '@vite-dev-inspector/shared';

export interface ComponentSchema {
  tag: string;
  label: string;
  group: string;
  selfClosing?: boolean;
  snippet?: string;
  props?: PropEntry[];
}

/** 兼容仅提供 componentTag 的调用方。这份内置模板不依赖外部物料包。 */
export const COMPONENT_CATALOG: ComponentSchema[] = [
  // ── 通用 ──
  {
    tag: 'a-button',
    label: '按钮',
    group: 'antdv/通用',
    snippet: '<a-button type="primary">按钮</a-button>',
  },
  {
    tag: 'a-tag',
    label: '标签',
    group: 'antdv/通用',
    snippet: '<a-tag color="blue">标签</a-tag>',
  },
  {
    tag: 'a-badge',
    label: '徽标',
    group: 'antdv/通用',
    selfClosing: false,
    snippet: '<a-badge count={5}><a-button>消息</a-button></a-badge>',
  },
  // ── 布局 ──
  {
    tag: 'a-divider',
    label: '分割线',
    group: 'antdv/布局',
    selfClosing: true,
    snippet: '<a-divider />',
  },
  {
    tag: 'a-space',
    label: '间距',
    group: 'antdv/布局',
    snippet: '<a-space><span>项</span></a-space>',
  },
  // ── 表单 ──
  {
    tag: 'a-input',
    label: '输入框',
    group: 'antdv/表单',
    selfClosing: true,
    snippet: '<a-input placeholder="请输入" />',
  },
  {
    tag: 'a-input-password',
    label: '密码框',
    group: 'antdv/表单',
    selfClosing: true,
    snippet: '<a-input-password placeholder="请输入密码" />',
  },
  {
    tag: 'a-select',
    label: '选择器',
    group: 'antdv/表单',
    selfClosing: true,
    snippet: '<a-select placeholder="请选择" style="width:100%" />',
  },
  {
    tag: 'a-date-picker',
    label: '日期',
    group: 'antdv/表单',
    selfClosing: true,
    snippet: '<a-date-picker style="width:100%" />',
  },
  {
    tag: 'a-switch',
    label: '开关',
    group: 'antdv/表单',
    selfClosing: true,
    snippet: '<a-switch />',
  },
  {
    tag: 'a-checkbox',
    label: '复选',
    group: 'antdv/表单',
    snippet: '<a-checkbox>复选框</a-checkbox>',
  },
  {
    tag: 'a-radio',
    label: '单选',
    group: 'antdv/表单',
    snippet: '<a-radio value="a">选项</a-radio>',
  },
  // ── 反馈 ──
  {
    tag: 'a-alert',
    label: '提示',
    group: 'antdv/反馈',
    snippet: '<a-alert message="提示信息" type="info" show-icon />',
  },
  // ── 数据展示 ──
  {
    tag: 'a-card',
    label: '卡片',
    group: 'antdv/数据展示',
    snippet: '<a-card title="标题"><p>内容</p></a-card>',
  },
];

/** 显式模板优先，其次用旧版内置目录，未知组件默认自闭合。 */
export function componentSnippet(tag: string, override?: string): string {
  if (override) return override;
  const schema = COMPONENT_CATALOG.find((item) => item.tag === tag);
  if (schema?.snippet) return schema.snippet;
  return !schema || schema.selfClosing ? `<${tag} />` : `<${tag}></${tag}>`;
}
