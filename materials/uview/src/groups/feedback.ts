import type { ComponentItem } from '@vite-dev-inspector/shared';
import { boolAttr, eventAttr, modelAttr, textAttr } from '../attrs';

export function feedback(): ComponentItem[] {
  return [
    {
      tag: 'u-popup',
      label: '弹层',
      icon: 'i-ant-design:box-plot-outlined',
      snippet: '<u-popup v-model="show">内容</u-popup>',
      attrs: [
        modelAttr('显示控制'),
        textAttr('mode', '弹出模式', {
          options: ['top', 'bottom', 'left', 'right', 'center'],
        }),
        boolAttr('mask', '遮罩', 'true'),
        boolAttr('mask-close-able', '遮罩可关闭', 'true'),
        eventAttr('@change', '状态变化'),
      ],
    },
    {
      tag: 'u-empty',
      label: '空状态',
      icon: 'i-ant-design:inbox-outlined',
      snippet: '<u-empty text="暂无数据" />',
      attrs: [
        textAttr('text', '描述文字'),
        textAttr('mode', '模式', {
          options: ['data', 'car', 'order', 'list', 'message', 'search'],
        }),
        textAttr('icon', '图标'),
      ],
    },
    {
      tag: 'u-loadmore',
      label: '加载更多',
      icon: 'i-ant-design:loading-outlined',
      snippet: '<u-loadmore status="loading" />',
      attrs: [
        textAttr('status', '状态', {
          defaultValue: 'loadmore',
          options: ['loadmore', 'loading', 'nomore'],
        }),
        boolAttr('dot', '点点动画'),
        eventAttr('@loadmore', '加载更多事件'),
      ],
    },
    {
      tag: 'u-modal',
      label: '模态框',
      icon: 'i-ant-design:container-outlined',
      snippet: '<u-modal v-model="show" title="标题">内容</u-modal>',
      attrs: [
        modelAttr('显示控制'),
        textAttr('title', '标题'),
        textAttr('content', '内容'),
        boolAttr('show-cancel-button', '显示取消按钮'),
        eventAttr('@confirm', '确认事件'),
        eventAttr('@cancel', '取消事件'),
      ],
    },
    {
      tag: 'u-toast',
      label: '提示',
      icon: 'i-ant-design:message-outlined',
      snippet: '<u-toast />',
      attrs: [textAttr('z-index', '层级')],
    },
    {
      tag: 'u-action-sheet',
      label: '操作菜单',
      icon: 'i-ant-design:menu-unfold-outlined',
      snippet: '<u-action-sheet v-model="show" :list="list" />',
      attrs: [
        modelAttr('显示控制'),
        textAttr(':list', '菜单列表'),
        boolAttr('mask-close-able', '遮罩可关闭', 'true'),
        eventAttr('@select', '选择事件'),
      ],
    },
    {
      tag: 'u-loading-popup',
      label: '加载弹窗',
      icon: 'i-ant-design:loading-3-quarters-outlined',
      snippet: '<u-loading-popup v-model="show" />',
      attrs: [modelAttr('显示控制'), textAttr('text', '提示文字')],
    },
    {
      tag: 'u-top-tips',
      label: '顶部提示',
      icon: 'i-ant-design:notification-outlined',
      snippet: '<u-top-tips v-model="show" />',
      attrs: [
        modelAttr('显示控制'),
        textAttr('type', '类型', {
          options: ['default', 'primary', 'success', 'error', 'warning'],
        }),
        textAttr('duration', '显示时长'),
      ],
    },
    {
      tag: 'u-alert-tips',
      label: '警告提示',
      icon: 'i-ant-design:alert-outlined',
      snippet: '<u-alert-tips v-model="show" title="标题" />',
      attrs: [
        modelAttr('显示控制'),
        textAttr('title', '标题'),
        textAttr('content', '内容'),
        textAttr('type', '类型', {
          options: ['info', 'success', 'error', 'warning'],
        }),
      ],
    },
    {
      tag: 'u-no-network',
      label: '无网络',
      icon: 'i-ant-design:disconnect-outlined',
      snippet: '<u-no-network />',
      attrs: [eventAttr('@retry', '重试事件')],
    },
    {
      tag: 'u-full-screen',
      label: '全屏',
      icon: 'i-ant-design:fullscreen-outlined',
      snippet: '<u-full-screen v-model="show" />',
      attrs: [modelAttr('显示控制')],
    },
  ];
}
