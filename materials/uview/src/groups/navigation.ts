import type { ComponentItem } from '@vite-dev-inspector/shared';
import { boolAttr, eventAttr, modelAttr, textAttr } from '../attrs';

export function navigation(): ComponentItem[] {
  return [
    {
      tag: 'u-navbar',
      label: '导航栏',
      icon: 'i-ant-design:layout-outlined',
      snippet: '<u-navbar title="标题" />',
      attrs: [
        textAttr('title', '标题'),
        boolAttr('back', '返回按钮'),
        textAttr('background', '背景色'),
        eventAttr('@back', '返回事件'),
      ],
    },
    {
      tag: 'u-tabs',
      label: '标签页',
      icon: 'i-ant-design:tabs-outlined',
      snippet: '<u-tabs :list="list" />',
      attrs: [
        textAttr(':list', '标签列表'),
        textAttr('current', '当前项'),
        modelAttr('当前项'),
        boolAttr('is-scroll', '可滚动', 'true'),
        textAttr('active-color', '激活颜色'),
        eventAttr('@change', '切换事件'),
      ],
    },
    {
      tag: 'u-tabbar',
      label: '底部导航',
      icon: 'i-ant-design:menu-outlined',
      snippet: '<u-tabbar :list="list" v-model="current" />',
      attrs: [
        textAttr(':list', '标签列表'),
        modelAttr('当前项'),
        boolAttr('border-top', '顶部边框', 'true'),
        eventAttr('@change', '切换事件'),
      ],
    },
    {
      tag: 'u-back-top',
      label: '返回顶部',
      icon: 'i-ant-design:vertical-align-top-outlined',
      snippet: '<u-back-top />',
      attrs: [
        textAttr('offset-top', '触发距离'),
        textAttr('duration', '动画时长'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-dropdown',
      label: '下拉菜单',
      icon: 'i-ant-design:caret-down-outlined',
      snippet: '<u-dropdown><u-dropdown-item title="选项" /></u-dropdown>',
      attrs: [eventAttr('@change', '变化事件')],
    },
    {
      tag: 'u-steps',
      label: '步骤条',
      icon: 'i-ant-design:ordered-list-outlined',
      snippet: '<u-steps :current="1" />',
      attrs: [
        textAttr('current', '当前步骤'),
        textAttr('mode', '模式', {
          options: ['number', 'dot'],
        }),
        textAttr('direction', '方向', {
          options: ['column', 'row'],
        }),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'u-pagination',
      label: '分页',
      icon: 'i-ant-design:right-outlined',
      snippet: '<u-pagination :total="50" />',
      attrs: [
        textAttr('total', '总条数'),
        textAttr('current', '当前页'),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'u-subsection',
      label: '分段器',
      icon: 'i-ant-design:control-outlined',
      snippet: '<u-subsection :list="list" v-model="current" />',
      attrs: [
        textAttr(':list', '标签列表'),
        modelAttr('当前项'),
        boolAttr('bold', '加粗'),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'u-index-list',
      label: '索引列表',
      icon: 'i-ant-design:ordered-list-outlined',
      snippet: '<u-index-list :index-list="list" />',
      attrs: [
        textAttr(':index-list', '索引列表'),
        eventAttr('@select', '选择事件'),
      ],
    },
  ];
}
