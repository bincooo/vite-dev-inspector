import type { ComponentItem } from '@vite-dev-inspector/shared';
import {
  boolAttr,
  disabledAttr,
  eventAttr,
  sizeAttr,
  textAttr,
} from '../attrs';

export function feedback(): ComponentItem[] {
  return [
    {
      tag: 'a-alert',
      label: '提示',
      icon: 'i-ant-design:alert-outlined',
      snippet: '<a-alert message="提示信息" type="info" show-icon />',
      attrs: [
        textAttr('message', '主要内容', { defaultValue: '提示信息' }),
        textAttr('description', '辅助内容'),
        textAttr('type', '类型', {
          defaultValue: 'info',
          options: ['success', 'info', 'warning', 'error'],
        }),
        boolAttr('show-icon', '显示图标', 'true'),
        boolAttr('closable', '可关闭'),
        boolAttr('banner', '边框模式'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'a-drawer',
      label: '抽屉',
      icon: 'i-ant-design:menu-unfold-outlined',
      snippet: '<a-drawer :open="false" title="标题">内容</a-drawer>',
      attrs: [
        textAttr(':open', '是否打开'),
        textAttr('placement', '位置', {
          defaultValue: 'right',
          options: ['top', 'right', 'bottom', 'left'],
        }),
        textAttr('width', '宽度'),
        boolAttr('mask', '显示遮罩'),
        boolAttr('mask-closable', '点击遮罩关闭', 'true'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'a-modal',
      label: '对话框',
      icon: 'i-ant-design:container-outlined',
      snippet: '<a-modal :open="false" title="标题">内容</a-modal>',
      attrs: [
        textAttr(':open', '是否打开'),
        textAttr('title', '标题'),
        boolAttr('centered', '垂直居中'),
        boolAttr('mask-closable', '点击遮罩关闭', 'true'),
        textAttr('width', '宽度'),
        eventAttr('@ok', '确定事件'),
        eventAttr('@cancel', '取消事件'),
      ],
    },
    {
      tag: 'a-popconfirm',
      label: '气泡确认',
      icon: 'i-ant-design:question-circle-outlined',
      snippet:
        '<a-popconfirm title="确认？" @confirm=""><a-button>删除</a-button></a-popconfirm>',
      attrs: [
        textAttr('title', '标题'),
        textAttr('ok-text', '确认按钮文字'),
        textAttr('cancel-text', '取消按钮文字'),
        disabledAttr(),
        eventAttr('@confirm', '确认事件'),
        eventAttr('@cancel', '取消事件'),
      ],
    },
    {
      tag: 'a-progress',
      label: '进度条',
      icon: 'i-ant-design:progress-outlined',
      snippet: '<a-progress :percent="50" />',
      attrs: [
        textAttr('percent', '百分比'),
        textAttr('type', '类型', {
          options: ['line', 'circle', 'dashboard'],
        }),
        textAttr('status', '状态', {
          options: ['success', 'exception', 'normal', 'active'],
        }),
        boolAttr('show-info', '显示信息', 'true'),
      ],
    },
    {
      tag: 'a-result',
      label: '结果',
      icon: 'i-ant-design:check-circle-outlined',
      snippet: '<a-result status="success" title="成功" />',
      attrs: [
        textAttr('status', '状态', {
          defaultValue: 'info',
          options: ['success', 'error', 'info', 'warning', '404', '403', '500'],
        }),
        textAttr('title', '标题'),
        textAttr('sub-title', '副标题'),
      ],
    },
    {
      tag: 'a-skeleton',
      label: '骨架屏',
      icon: 'i-ant-design:loading-outlined',
      snippet: '<a-skeleton active />',
      attrs: [
        boolAttr('active', '动画效果'),
        boolAttr('loading', '加载中'),
        boolAttr('avatar', '显示头像'),
        boolAttr('paragraph', '显示段落', 'true'),
        boolAttr('title', '显示标题', 'true'),
      ],
    },
    {
      tag: 'a-spin',
      label: '加载中',
      icon: 'i-ant-design:loading-3-quarters-outlined',
      snippet: '<a-spin />',
      attrs: [
        boolAttr('spinning', '旋转中', 'true'),
        sizeAttr(['small', 'default', 'large']),
        textAttr('tip', '提示文字'),
        textAttr('delay', '延迟时间'),
      ],
    },
  ];
}
