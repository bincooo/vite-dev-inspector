import type { ComponentItem } from '@vdi/shared';
import {
  boolAttr,
  disabledAttr,
  eventAttr,
  sizeAttr,
  textAttr,
} from '../attrs';

export function general(): ComponentItem[] {
  return [
    {
      tag: 'a-button',
      label: '按钮',
      icon: 'i-vaadin:button',
      snippet: '<a-button type="primary">按钮</a-button>',
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'primary',
          options: ['primary', 'default', 'dashed', 'link', 'text'],
        }),
        sizeAttr(),
        boolAttr('loading', '加载中'),
        disabledAttr(),
        boolAttr('danger', '危险按钮'),
        boolAttr('ghost', '幽灵属性'),
        boolAttr('block', '宽度撑满'),
        textAttr('href', '链接地址'),
        eventAttr('@click', '点击事件'),
        eventAttr('@focus', '聚焦事件'),
        eventAttr('@blur', '失焦事件'),
      ],
    },
    {
      tag: 'a-tag',
      label: '标签',
      icon: 'i-ant-design:tag-outlined',
      snippet: '<a-tag color="blue">标签</a-tag>',
      attrs: [
        textAttr('color', '颜色', {
          defaultValue: 'blue',
          options: ['blue', 'green', 'red', 'orange', 'purple', 'cyan', 'gold'],
        }),
        boolAttr('closable', '可关闭'),
        boolAttr('bordered', '边框'),
        eventAttr('@click', '点击事件'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'a-typography-text',
      label: '文本',
      icon: 'i-ant-design:font-colors-outlined',
      snippet: '<a-typography-text>文本内容</a-typography-text>',
      attrs: [
        textAttr('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
        boolAttr('strong', '加粗'),
        boolAttr('italic', '斜体'),
        boolAttr('underline', '下划线'),
        boolAttr('delete', '删除线'),
        boolAttr('copyable', '可复制'),
        boolAttr('mark', '标记'),
        eventAttr('@copy', '复制事件'),
      ],
    },
    {
      tag: 'a-typography-title',
      label: '标题',
      icon: 'i-ant-design:format-painter-outlined',
      snippet: '<a-typography-title :level="3">标题</a-typography-title>',
      attrs: [
        textAttr('level', '层级', {
          defaultValue: '1',
          options: ['1', '2', '3', '4', '5'],
        }),
        textAttr('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
        boolAttr('copyable', '可复制'),
        boolAttr('ellipsis', '省略'),
        eventAttr('@copy', '复制事件'),
      ],
    },
    {
      tag: 'a-typography-paragraph',
      label: '段落',
      icon: 'i-ant-design:align-left-outlined',
      snippet: '<a-typography-paragraph>段落内容</a-typography-paragraph>',
      attrs: [
        textAttr('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
        boolAttr('copyable', '可复制'),
        boolAttr('editable', '可编辑'),
        boolAttr('ellipsis', '省略'),
        eventAttr('@copy', '复制事件'),
      ],
    },
    {
      tag: 'a-flex',
      label: '弹性布局',
      icon: 'i-ant-design:appstore-outlined',
      snippet: '<a-flex gap="small"><span>项</span></a-flex>',
      attrs: [
        textAttr('gap', '间距', {
          options: ['small', 'middle', 'large'],
        }),
        textAttr('vertical', '垂直方向', {
          options: ['true', 'false'],
        }),
        textAttr('justify', '主轴对齐', {
          options: ['start', 'center', 'end', 'space-between', 'space-around'],
        }),
        textAttr('align', '交叉轴对齐', {
          options: ['start', 'center', 'end', 'stretch'],
        }),
        boolAttr('wrap', '换行'),
      ],
    },
    {
      tag: 'a-float-button',
      label: '悬浮按钮',
      icon: 'i-ant-design:plus-circle-outlined',
      snippet: '<a-float-button type="primary" />',
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'default',
          options: ['default', 'primary'],
        }),
        textAttr('shape', '形状', { options: ['circle', 'square'] }),
        textAttr('description', '描述文字'),
        textAttr('tooltip', '提示文字'),
      ],
    },
    {
      tag: 'a-float-button-group',
      label: '悬浮按钮组',
      icon: 'i-ant-design:menu-outlined',
      snippet:
        '<a-float-button-group shape="circle">\n  <a-float-button />\n</a-float-button-group>',
      attrs: [
        textAttr('shape', '形状', { options: ['circle', 'square'] }),
        textAttr('trigger', '展开方式', { options: ['hover', 'click'] }),
      ],
    },
    {
      tag: 'a-border-beam',
      label: '流光边框',
      icon: 'i-ant-design:thunderbolt-outlined',
      snippet: '<a-border-beam>内容</a-border-beam>',
      attrs: [
        textAttr('color', '流光颜色'),
        textAttr('duration', '周期'),
        textAttr('size', '光带宽度'),
      ],
    },
  ];
}
