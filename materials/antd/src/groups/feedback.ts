import type { ComponentItem } from '@vite-dev-inspector/shared';
import { boolAttr, eventAttr, textAttr } from '../attrs';

export function feedback(): ComponentItem[] {
  return [
    {
      tag: 'Alert',
      label: '提示',
      icon: 'i-ant-design:alert-outlined',
      snippet: '<Alert message="提示信息" type="info" showIcon />',
      imports: ['import { Alert } from "antd"'],
      attrs: [
        textAttr('message', '主要内容', { defaultValue: '提示信息' }),
        textAttr('description', '辅助内容'),
        textAttr('type', '类型', {
          defaultValue: 'info',
          options: ['success', 'info', 'warning', 'error'],
        }),
        boolAttr('showIcon', '显示图标', 'true'),
        boolAttr('closable', '可关闭'),
        eventAttr('onClose', '关闭事件'),
      ],
    },
    {
      tag: 'Modal',
      label: '对话框',
      icon: 'i-ant-design:modal-outlined',
      snippet:
        '<Modal open title="标题" onOk={() => {}} onCancel={() => {}}>\n  <p>内容</p>\n</Modal>',
      imports: ['import { Modal } from "antd"'],
      attrs: [
        boolAttr('open', '是否打开'),
        textAttr('title', '标题', { defaultValue: '标题' }),
        textAttr('okText', '确认文案'),
        textAttr('cancelText', '取消文案'),
        boolAttr('confirmLoading', '确认加载中'),
        eventAttr('onOk', '确认事件'),
        eventAttr('onCancel', '取消事件'),
      ],
    },
    {
      tag: 'Tooltip',
      label: '气泡',
      icon: 'i-ant-design:question-circle-outlined',
      snippet: '<Tooltip title="提示内容"><Button>悬浮查看</Button></Tooltip>',
      imports: ['import { Tooltip, Button } from "antd"'],
      attrs: [
        textAttr('title', '提示内容', { defaultValue: '提示内容' }),
        textAttr('placement', '位置', {
          options: ['top', 'left', 'right', 'bottom'],
        }),
        textAttr('color', '背景颜色'),
      ],
    },
    {
      tag: 'Spin',
      label: '加载中',
      icon: 'i-ant-design:loading-outlined',
      snippet: '<Spin tip="加载中…" />',
      imports: ['import { Spin } from "antd"'],
      attrs: [
        boolAttr('spinning', '旋转中', 'true'),
        textAttr('size', '尺寸', { options: ['small', 'default', 'large'] }),
        textAttr('tip', '提示文案'),
      ],
    },
    {
      tag: 'Progress',
      label: '进度条',
      icon: 'i-ant-design:dashboard-outlined',
      snippet: '<Progress percent={60} />',
      imports: ['import { Progress } from "antd"'],
      attrs: [
        textAttr('percent', '进度', { defaultValue: '60' }),
        textAttr('status', '状态', {
          options: ['success', 'exception', 'normal', 'active'],
        }),
        textAttr('type', '类型', { options: ['line', 'circle'] }),
      ],
    },
  ];
}
