import type { ComponentItem } from '@vdi/shared';
import { boolAttr, eventAttr, textAttr } from '../attrs';

export function feedback(): ComponentItem[] {
  return [
    {
      tag: 'el-alert',
      label: '提示',
      icon: 'i-ep:info-filled',
      snippet: '<el-alert title="提示文案" type="info" show-icon />',
      attrs: [
        textAttr('title', '标题'),
        textAttr('type', '类型', {
          defaultValue: 'info',
          options: ['success', 'warning', 'info', 'error'],
        }),
        textAttr('description', '描述'),
        textAttr('effect', '主题', { options: ['light', 'dark'] }),
        boolAttr('closable', '可关闭'),
        boolAttr('show-icon', '显示图标'),
        boolAttr('center', '居中'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'el-dialog',
      label: '对话框',
      icon: 'i-ep:copy-document',
      snippet:
        '<el-dialog v-model="visible" title="对话框">\n  内容\n</el-dialog>',
      attrs: [
        textAttr('v-model', '是否显示'),
        textAttr('title', '标题'),
        textAttr('width', '宽度', { defaultValue: '50%' }),
        textAttr('top', '距顶距离'),
        boolAttr('fullscreen', '全屏'),
        boolAttr('modal', '遮罩'),
        boolAttr('append-to-body', '挂到 body'),
        boolAttr('lock-scroll', '锁定滚动'),
        boolAttr('draggable', '可拖拽'),
        boolAttr('show-close', '关闭按钮'),
        boolAttr('close-on-click-modal', '点遮罩关闭'),
        eventAttr('@open', '打开事件'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'el-drawer',
      label: '抽屉',
      icon: 'i-ep:expand',
      snippet:
        '<el-drawer v-model="visible" title="抽屉">\n  内容\n</el-drawer>',
      attrs: [
        textAttr('v-model', '是否显示'),
        textAttr('title', '标题'),
        textAttr('direction', '方向', {
          defaultValue: 'rtl',
          options: ['rtl', 'ltr', 'ttb', 'btt'],
        }),
        textAttr('size', '尺寸', { defaultValue: '30%' }),
        boolAttr('with-header', '显示标题'),
        boolAttr('modal', '遮罩'),
        boolAttr('destroy-on-close', '关闭销毁'),
        eventAttr('@open', '打开事件'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'el-popconfirm',
      label: '气泡确认',
      icon: 'i-ep:question-filled',
      snippet:
        '<el-popconfirm title="确认删除？">\n  <template #reference>\n    <el-button>删除</el-button>\n  </template>\n</el-popconfirm>',
      attrs: [
        textAttr('title', '提示文案'),
        textAttr('confirm-button-text', '确认文案'),
        textAttr('cancel-button-text', '取消文案'),
        textAttr('confirm-button-type', '确认按钮类型', {
          defaultValue: 'primary',
          options: ['primary', 'success', 'warning', 'danger', 'info'],
        }),
        textAttr('width', '宽度'),
        textAttr('icon', '图标'),
        eventAttr('@confirm', '确认事件'),
        eventAttr('@cancel', '取消事件'),
      ],
    },
    {
      tag: 'el-popover',
      label: '弹出框',
      icon: 'i-ep:chat-dot-round',
      snippet:
        '<el-popover title="标题" content="内容" trigger="hover">\n  <template #reference>\n    <el-button>悬停</el-button>\n  </template>\n</el-popover>',
      attrs: [
        textAttr('title', '标题'),
        textAttr('content', '内容'),
        textAttr('trigger', '触发方式', {
          defaultValue: 'hover',
          options: ['hover', 'click', 'focus', 'contextmenu'],
        }),
        textAttr('placement', '出现位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        textAttr('width', '宽度'),
        textAttr('effect', '主题', { options: ['light', 'dark'] }),
        boolAttr('disabled', '禁用'),
        eventAttr('@show', '显示事件'),
        eventAttr('@hide', '隐藏事件'),
      ],
    },
    {
      tag: 'el-tooltip',
      label: '文字提示',
      icon: 'i-ep:question-filled',
      snippet:
        '<el-tooltip content="提示文案" placement="top">\n  <el-button>悬停</el-button>\n</el-tooltip>',
      attrs: [
        textAttr('content', '提示内容'),
        textAttr('placement', '出现位置', {
          defaultValue: 'bottom',
          options: ['top', 'bottom', 'left', 'right'],
        }),
        textAttr('effect', '主题', { options: ['dark', 'light'] }),
        textAttr('trigger', '触发方式', {
          defaultValue: 'hover',
          options: ['hover', 'click', 'focus', 'contextmenu'],
        }),
        textAttr('show-after', '延迟显示'),
        textAttr('hide-after', '延迟隐藏'),
        boolAttr('disabled', '禁用'),
        boolAttr('raw-content', '渲染 HTML'),
      ],
    },
    {
      tag: 'el-progress',
      label: '进度条',
      icon: 'i-ep:data-line',
      snippet: '<el-progress :percentage="50" />',
      attrs: [
        textAttr('percentage', '百分比', { defaultValue: '50' }),
        textAttr('type', '类型', {
          defaultValue: 'line',
          options: ['line', 'circle', 'dashboard'],
        }),
        textAttr('status', '状态', {
          options: ['', 'success', 'exception', 'warning'],
        }),
        textAttr('stroke-width', '线宽'),
        boolAttr('text-inside', '文案内显'),
        boolAttr('show-text', '显示文案'),
        textAttr('color', '颜色'),
      ],
    },
    {
      tag: 'el-result',
      label: '结果页',
      icon: 'i-ep:success-filled',
      snippet:
        '<el-result icon="success" title="操作成功" sub-title="副标题" />',
      attrs: [
        textAttr('icon', '图标', {
          defaultValue: 'success',
          options: ['success', 'warning', 'info', 'error'],
        }),
        textAttr('title', '标题'),
        textAttr('sub-title', '副标题'),
      ],
    },
    {
      tag: 'el-skeleton',
      label: '骨架屏',
      icon: 'i-ep:files',
      snippet: '<el-skeleton :rows="3" animated />',
      attrs: [
        textAttr('rows', '行数', { defaultValue: '3' }),
        boolAttr('loading', '显示骨架'),
        boolAttr('animated', '播放动画'),
        textAttr('count', '重复次数'),
        textAttr('throttle', '节流毫秒'),
      ],
    },
    {
      tag: 'el-skeleton-item',
      label: '骨架单元',
      icon: 'i-ep:minus',
      snippet: '<el-skeleton-item variant="text" />',
      attrs: [
        textAttr('variant', '占位类型', {
          defaultValue: 'text',
          options: [
            'p',
            'text',
            'h1',
            'h3',
            'caption',
            'button',
            'image',
            'circle',
            'rect',
          ],
        }),
      ],
    },
    {
      tag: 'el-message',
      label: '消息提示',
      icon: 'i-ep:chat-dot-round',
      snippet: "ElMessage({ message: '操作成功', type: 'success' })",
      attrs: [
        textAttr('message', '内容', { defaultValue: '操作成功' }),
        textAttr('type', '类型', {
          defaultValue: 'success',
          options: ['success', 'warning', 'info', 'error'],
        }),
        boolAttr('plain', '朴素'),
        boolAttr('show-close', '可关闭'),
        textAttr('duration', '停留毫秒', { defaultValue: '3000' }),
      ],
    },
    {
      tag: 'el-message-box',
      label: '消息框',
      icon: 'i-ep:chat-line-square',
      snippet:
        "ElMessageBox.confirm('确认删除？', '提示', { type: 'warning' })",
      attrs: [
        textAttr('title', '标题', { defaultValue: '提示' }),
        textAttr('message', '内容', { defaultValue: '确认删除？' }),
        textAttr('type', '类型', {
          options: ['success', 'info', 'warning', 'error'],
        }),
        boolAttr('show-close', '可关闭'),
        boolAttr('draggable', '可拖拽'),
      ],
    },
    {
      tag: 'el-notification',
      label: '通知',
      icon: 'i-ep:bell',
      snippet: "ElNotification({ title: '通知', message: '有新的任务待处理' })",
      attrs: [
        textAttr('title', '标题', { defaultValue: '通知' }),
        textAttr('message', '内容', { defaultValue: '有新的任务待处理' }),
        textAttr('type', '类型', {
          options: ['success', 'warning', 'info', 'error'],
        }),
        textAttr('position', '位置', {
          defaultValue: 'top-right',
          options: ['top-right', 'top-left', 'bottom-right', 'bottom-left'],
        }),
        textAttr('duration', '停留毫秒', { defaultValue: '4500' }),
      ],
    },
    {
      tag: 'el-tour',
      label: '漫游引导',
      icon: 'i-ep:guide',
      snippet:
        '<el-tour v-model="open">\n  <el-tour-step :target="el" title="第一步" />\n</el-tour>',
      attrs: [
        textAttr('v-model', '是否开启'),
        textAttr('type', '类型', { options: ['default', 'primary'] }),
        textAttr('placement', '位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        boolAttr('mask', '遮罩'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'el-tour-step',
      label: '漫游引导·步骤',
      icon: 'i-ep:position',
      snippet:
        '<el-tour-step :target="el" title="第一步" description="说明" />',
      attrs: [
        textAttr('target', '目标元素'),
        textAttr('title', '标题'),
        textAttr('description', '描述'),
        textAttr('placement', '位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
      ],
    },
  ];
}
