import type { ComponentItem } from '@vdi/shared';
import { boolAttr, eventAttr, textAttr } from '../attrs';

export function navigation(): ComponentItem[] {
  return [
    {
      tag: 'a-breadcrumb',
      label: '面包屑',
      icon: 'i-mdi:breadcrumb',
      snippet:
        '<a-breadcrumb><a-breadcrumb-item>首页</a-breadcrumb-item></a-breadcrumb>',
      attrs: [textAttr('separator', '分隔符')],
    },
    {
      tag: 'a-dropdown',
      label: '下拉菜单',
      icon: 'i-ant-design:caret-down-outlined',
      snippet: '<a-dropdown><a-button>菜单</a-button></a-dropdown>',
      attrs: [
        textAttr('trigger', '触发方式', {
          options: ['click', 'hover', 'contextmenu'],
        }),
        textAttr('placement', '弹出位置', {
          options: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'],
        }),
        eventAttr('@visible-change', '显示状态变化'),
      ],
    },
    {
      tag: 'a-menu',
      label: '菜单',
      icon: 'i-ant-design:menu-outlined',
      snippet: '<a-menu mode="horizontal" />',
      attrs: [
        textAttr('mode', '模式', {
          options: ['vertical', 'horizontal', 'inline'],
        }),
        textAttr('theme', '主题', {
          options: ['light', 'dark'],
        }),
        boolAttr('selectable', '可选中'),
        eventAttr('@click', '点击事件'),
        eventAttr('@open-change', '展开变化'),
      ],
    },
    {
      tag: 'a-pagination',
      label: '分页',
      icon: 'i-ant-design:right-outlined',
      snippet: '<a-pagination :total="50" />',
      attrs: [
        textAttr('current', '当前页'),
        textAttr('page-size', '每页条数'),
        textAttr('total', '总条数'),
        boolAttr('show-size-changer', '显示条数切换'),
        boolAttr('show-quick-jumper', '显示快速跳转'),
        eventAttr('@change', '页码变化'),
        eventAttr('@show-size-change', '条数变化'),
      ],
    },
    {
      tag: 'a-steps',
      label: '步骤条',
      icon: 'i-ant-design:ordered-list-outlined',
      snippet: '<a-steps :current="1" />',
      attrs: [
        textAttr('current', '当前步骤'),
        textAttr('direction', '方向', {
          options: ['horizontal', 'vertical'],
        }),
        textAttr('status', '状态', {
          options: ['wait', 'process', 'finish', 'error'],
        }),
        eventAttr('@change', '步骤变化'),
      ],
    },
    {
      tag: 'a-tabs',
      label: '标签页',
      icon: 'i-mdi:tab',
      snippet: '<a-tabs><a-tab-pane key="1" tab="标签1" /></a-tabs>',
      attrs: [
        textAttr('active-key', '当前激活'),
        textAttr('type', '类型', {
          options: ['line', 'card', 'editable-card'],
        }),
        textAttr('tab-position', '页签位置', {
          options: ['top', 'right', 'bottom', 'left'],
        }),
        eventAttr('@change', '切换事件'),
        eventAttr('@edit', '编辑事件'),
      ],
    },
    {
      tag: 'a-anchor',
      label: '锚点',
      icon: 'i-ant-design:link-outlined',
      snippet:
        "<a-anchor :items=\"[{ key: 'basic', href: '#basic', title: '基础' }]\" />",
      attrs: [
        textAttr('items', '锚点数据'),
        textAttr('affix', '固定'),
        textAttr('offset-top', '偏移量'),
        textAttr('direction', '方向', {
          defaultValue: 'vertical',
          options: ['vertical', 'horizontal'],
        }),
        eventAttr('@change', '切换事件'),
      ],
    },
    {
      tag: 'a-tour',
      label: '漫游引导',
      icon: 'i-ant-design:compass-outlined',
      snippet:
        '<a-tour v-model:open="open" :steps="[{ title: \'第一步\', description: \'说明\' }]" />',
      attrs: [
        textAttr('v-model:open', '是否开启'),
        textAttr('steps', '步骤数据'),
        textAttr('placement', '位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        boolAttr('mask', '遮罩'),
        eventAttr('@close', '关闭事件'),
      ],
    },
  ];
}
