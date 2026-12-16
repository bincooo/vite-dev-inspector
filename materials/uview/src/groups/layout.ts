import type { ComponentItem } from '@vite-dev-inspector/shared';
import { boolAttr, eventAttr, modelAttr, textAttr } from '../attrs';

export function layout(): ComponentItem[] {
  return [
    {
      tag: 'u-cell-item',
      label: '单元格',
      icon: 'i-ant-design:bars-outlined',
      snippet: '<u-cell-item title="标题" value="内容" />',
      attrs: [
        textAttr('title', '标题'),
        textAttr('value', '内容'),
        textAttr('label', '描述'),
        boolAttr('border', '边框', 'true'),
        boolAttr('arrow', '箭头', 'true'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-card',
      label: '卡片',
      icon: 'i-ant-design:credit-card-outlined',
      snippet: '<u-card title="标题"><view>内容</view></u-card>',
      attrs: [
        textAttr('title', '标题'),
        boolAttr('border', '边框', 'true'),
        textAttr('padding', '内边距'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-grid-item',
      label: '宫格项',
      icon: 'i-ant-design:appstore-outlined',
      snippet: '<u-grid-item>宫格项</u-grid-item>',
      attrs: [eventAttr('@click', '点击事件')],
    },
    {
      tag: 'uni-view',
      label: '块级布局',
      icon: 'i-uil:vertical-distribution-center',
      snippet: '<uni-view>块级布局</uni-view>',
      attrs: [eventAttr('@click', '点击事件')],
    },
    {
      tag: 'u-grid',
      label: '宫格',
      icon: 'i-ant-design:table-outlined',
      snippet: '<u-grid :col="3"><u-grid-item>1</u-grid-item></u-grid>',
      attrs: [textAttr('col', '列数'), boolAttr('border', '边框', 'true')],
    },
    {
      tag: 'u-row',
      label: '行',
      icon: 'i-ant-design:table-outlined',
      snippet: '<u-row :gutter="16"><u-col :span="6" /></u-row>',
      attrs: [
        textAttr('gutter', '间距'),
        textAttr('justify', '水平对齐', {
          options: ['start', 'center', 'end', 'space-between', 'space-around'],
        }),
      ],
    },
    {
      tag: 'u-col',
      label: '列',
      icon: 'i-ant-design:border-outer-outlined',
      snippet: '<u-col :span="6" />',
      attrs: [textAttr('span', '跨度'), textAttr('offset', '偏移')],
    },
    {
      tag: 'u-collapse',
      label: '折叠面板',
      icon: 'i-ant-design:folder-open-outlined',
      snippet:
        '<u-collapse v-model="active"><u-collapse-item title="标题">内容</u-collapse-item></u-collapse>',
      attrs: [
        modelAttr('展开项'),
        boolAttr('accordion', '手风琴'),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'u-sticky',
      label: '吸顶',
      icon: 'i-ant-design:vertical-align-top-outlined',
      snippet: '<u-sticky><u-button>固定</u-button></u-sticky>',
      attrs: [textAttr('offset-top', '顶部偏移'), textAttr('z-index', '层级')],
    },
    {
      tag: 'u-cell-group',
      label: '单元格组',
      icon: 'i-ant-design:unordered-list-outlined',
      snippet: '<u-cell-group><u-cell-item title="项" /></u-cell-group>',
      attrs: [boolAttr('border', '边框', 'true')],
    },
    {
      tag: 'u-safe-bottom',
      label: '安全底部',
      icon: 'i-ant-design:vertical-align-bottom-outlined',
      snippet: '<u-safe-bottom />',
      attrs: [],
    },
    {
      tag: 'u-status-bar',
      label: '状态栏',
      icon: 'i-ant-design:border-top-outlined',
      snippet: '<u-status-bar />',
      attrs: [],
    },
  ];
}
