import type { ComponentItem } from '@vdi/shared';
import { boolAttr, eventAttr, sizeAttr, textAttr } from '../attrs';

export function layout(): ComponentItem[] {
  return [
    {
      tag: 'a-divider',
      label: '分割线',
      icon: 'i-pixel:divider',
      snippet: '<a-divider plain>标题</a-divider>',
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        boolAttr('dashed', '虚线'),
        textAttr('orientation', '文字方向', {
          options: ['left', 'center', 'right'],
        }),
        textAttr('size', '间距大小，仅对水平布局有效', {
          options: ['small', 'middle', 'large'],
        }),
        boolAttr('plain', '普通文字'),
        textAttr('title-placement', '分割线标题的位置', {
          options: ['start', 'center', 'end'],
        }),
      ],
    },
    {
      tag: 'a-space',
      label: '间距',
      icon: 'i-ant-design:column-height-outlined',
      snippet: '<a-space><span>Space项</span></a-space>',
      attrs: [
        textAttr('direction', '方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        textAttr('size', '间距', {
          options: ['small', 'middle', 'large'],
        }),
        boolAttr('wrap', '换行'),
        textAttr('align', '对齐', {
          options: ['start', 'center', 'end', 'baseline'],
        }),
      ],
    },
    {
      tag: 'a-layout',
      label: '布局',
      icon: 'i-ant-design:layout-outlined',
      snippet: '<a-layout><a-layout-sider /><a-layout /></a-layout>',
      attrs: [boolAttr('has-sider', '包含侧边栏')],
    },
    {
      tag: 'a-layout-sider',
      label: '侧边栏',
      icon: 'i-ant-design:menu-fold-outlined',
      snippet: '<a-layout-sider collapsible />',
      attrs: [
        boolAttr('collapsed', '折叠'),
        boolAttr('collapsible', '可折叠'),
        boolAttr('reverse-arrow', '反向箭头'),
        textAttr('width', '宽度'),
        textAttr('theme', '主题', {
          options: ['light', 'dark'],
        }),
      ],
    },
    {
      tag: 'a-row',
      label: '行',
      icon: 'i-ant-design:table-outlined',
      snippet:
        '<a-row :gutter="8" style="padding: 5px"><a-col :span="12">COL1</a-col><a-col :span="12">COL2</a-col></a-row>',
      attrs: [
        textAttr('gutter', '间距'),
        textAttr('justify', '水平对齐', {
          options: ['start', 'center', 'end', 'space-between', 'space-around'],
        }),
        textAttr('align', '垂直对齐', {
          options: ['top', 'middle', 'bottom'],
        }),
        boolAttr('wrap', '换行'),
      ],
    },
    {
      tag: 'a-col',
      label: '列',
      icon: 'i-ant-design:border-outer-outlined',
      snippet: '<a-col :span="11">COL1</a-col>',
      attrs: [
        textAttr('span', '跨度'),
        textAttr('offset', '偏移'),
        textAttr('push', '右移'),
        textAttr('pull', '左移'),
      ],
    },
    {
      tag: 'a-affix',
      label: '固钉',
      icon: 'i-ant-design:vertical-align-top-outlined',
      snippet: '<a-affix :offset-top="10"><a-button>固定</a-button></a-affix>',
      attrs: [
        textAttr('offset-top', '顶部偏移'),
        textAttr('offset-bottom', '底部偏移'),
        eventAttr('@change', '固定状态变化'),
      ],
    },
    {
      tag: 'a-space-compact',
      label: '紧凑布局',
      icon: 'i-ant-design:compress-outlined',
      snippet: '<a-space-compact><a-button>按钮</a-button></a-space-compact>',
      attrs: [
        textAttr('direction', '方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        boolAttr('block', '宽度撑满'),
        sizeAttr(),
      ],
    },
    {
      tag: 'a-splitter',
      label: '分隔面板',
      icon: 'i-ant-design:columns-outlined',
      snippet:
        '<a-splitter style="height: 200px">\n  <a-splitter-panel>左</a-splitter-panel>\n  <a-splitter-panel>右</a-splitter-panel>\n</a-splitter>',
      attrs: [
        textAttr('layout', '排列方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        boolAttr('lazy', '懒渲染'),
      ],
    },
    {
      tag: 'a-splitter-panel',
      label: '分隔面板·子项',
      icon: 'i-ant-design:border-horizontal-outlined',
      snippet: '<a-splitter-panel size="40%" min="20%">面板</a-splitter-panel>',
      attrs: [
        textAttr('size', '尺寸'),
        textAttr('min', '最小尺寸'),
        textAttr('max', '最大尺寸'),
        boolAttr('resizable', '可拖拽'),
        boolAttr('collapsible', '可折叠'),
      ],
    },
    {
      tag: 'a-masonry',
      label: '瀑布流',
      icon: 'i-ant-design:appstore-outlined',
      snippet:
        '<a-masonry :cols="3" :gutter="16">\n  <div>卡片</div>\n</a-masonry>',
      attrs: [
        textAttr('cols', '列数', { defaultValue: '3' }),
        textAttr('gutter', '间距', { defaultValue: '16' }),
        textAttr('column-width', '最小列宽'),
      ],
    },
  ];
}
