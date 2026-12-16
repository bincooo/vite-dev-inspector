import type { ComponentItem } from '@vite-dev-inspector/shared';
import { boolAttr, eventAttr, textAttr } from '../attrs';

export function display(): ComponentItem[] {
  return [
    {
      tag: 'u-swiper',
      label: '轮播',
      icon: 'i-ant-design:picture-outlined',
      snippet: '<u-swiper :list="list" mode="round" />',
      attrs: [
        textAttr(':list', '轮播列表'),
        textAttr('mode', '指示器模式', {
          options: ['round', 'rect', 'number', 'none'],
        }),
        boolAttr('autoplay', '自动播放', 'true'),
        textAttr('interval', '切换间隔'),
        eventAttr('@change', '切换事件'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-swipe-action',
      label: '滑动操作',
      icon: 'i-ant-design:swap-outlined',
      snippet: '<u-swipe-action><u-cell-item title="滑动" /></u-swipe-action>',
      attrs: [
        boolAttr('disabled', '禁用滑动'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-table',
      label: '表格',
      icon: 'i-ant-design:table-outlined',
      snippet: '<u-table><u-tr><u-th>标题</u-th></u-tr></u-table>',
      attrs: [
        boolAttr('border', '边框', 'true'),
        textAttr('align', '对齐', {
          options: ['left', 'center', 'right'],
        }),
      ],
    },
    {
      tag: 'u-circle-progress',
      label: '圆形进度',
      icon: 'i-ant-design:progress-outlined',
      snippet: '<u-circle-progress :percent="50" />',
      attrs: [
        textAttr('percent', '百分比'),
        textAttr('type', '类型', {
          options: ['default', 'animation'],
        }),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'u-line-progress',
      label: '线形进度',
      icon: 'i-ant-design:line-outlined',
      snippet: '<u-line-progress :percent="50" />',
      attrs: [
        textAttr('percent', '百分比'),
        boolAttr('show-percent', '显示百分比', 'true'),
        textAttr('active-color', '激活颜色'),
      ],
    },
    {
      tag: 'u-count-down',
      label: '倒计时',
      icon: 'i-ant-design:clock-circle-outlined',
      snippet: '<u-count-down :time="3600" />',
      attrs: [
        textAttr(':time', '倒计时时长'),
        textAttr('format', '格式'),
        boolAttr('auto-start', '自动开始', 'true'),
        eventAttr('@change', '变化事件'),
        eventAttr('@end', '结束事件'),
      ],
    },
    {
      tag: 'u-count-to',
      label: '数字滚动',
      icon: 'i-ant-design:number-outlined',
      snippet: '<u-count-to :end="100" />',
      attrs: [
        textAttr('end', '结束值'),
        textAttr('start', '起始值'),
        textAttr('duration', '动画时长'),
        eventAttr('@end', '结束事件'),
      ],
    },
    {
      tag: 'u-skeleton',
      label: '骨架屏',
      icon: 'i-ant-design:loading-outlined',
      snippet: '<u-skeleton :loading="true" />',
      attrs: [
        boolAttr('loading', '加载中', 'true'),
        boolAttr('animate', '动画'),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'u-notice-bar',
      label: '滚动通知',
      icon: 'i-ant-design:notification-outlined',
      snippet: '<u-notice-bar text="通知内容" mode="horizontal" />',
      attrs: [
        textAttr('text', '通知内容'),
        textAttr('mode', '模式', {
          options: ['horizontal', 'vertical'],
        }),
        boolAttr('autoplay', '自动播放', 'true'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-section',
      label: '查看更多',
      icon: 'i-ant-design:profile-outlined',
      snippet: '<u-section title="标题" />',
      attrs: [
        textAttr('title', '标题'),
        boolAttr('right', '显示右侧', 'true'),
        eventAttr('@more', '更多事件'),
      ],
    },
    {
      tag: 'u-read-more',
      label: '展开阅读',
      icon: 'i-ant-design:expand-outlined',
      snippet: '<u-read-more><view>内容</view></u-read-more>',
      attrs: [
        textAttr('text', '内容'),
        textAttr('toggle', '展开/收起文字'),
        textAttr('show-height', '显示高度'),
      ],
    },
    {
      tag: 'u-time-line',
      label: '时间线',
      icon: 'i-ant-design:history-outlined',
      snippet:
        '<u-time-line><u-time-line-item>步骤</u-time-line-item></u-time-line>',
      attrs: [],
    },
    {
      tag: 'u-lazy-load',
      label: '懒加载',
      icon: 'i-ant-design:cloud-download-outlined',
      snippet: '<u-lazy-load :threshold="100" />',
      attrs: [
        textAttr('threshold', '触发距离'),
        textAttr('duration', '动画时长'),
      ],
    },
    {
      tag: 'u-fab',
      label: '悬浮按钮',
      icon: 'i-ant-design:plus-circle-outlined',
      snippet: '<u-fab />',
      attrs: [
        textAttr('position', '位置', {
          options: ['left', 'right'],
        }),
        textAttr('bg-color', '背景色'),
        eventAttr('@click', '点击事件'),
      ],
    },
  ];
}
