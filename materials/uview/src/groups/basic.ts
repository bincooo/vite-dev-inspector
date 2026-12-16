import type { ComponentItem } from '@vite-dev-inspector/shared';
import {
  boolAttr,
  disabledAttr,
  eventAttr,
  sizeAttr,
  textAttr,
} from '../attrs';

export function basic(): ComponentItem[] {
  return [
    {
      tag: 'u-button',
      label: '按钮',
      icon: 'i-vaadin:button',
      snippet: '<u-button type="primary">按钮</u-button>',
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'default',
          options: ['default', 'primary', 'success', 'error', 'warning'],
        }),
        sizeAttr(['default', 'mini']),
        textAttr('shape', '形状', {
          options: ['square', 'circle'],
        }),
        boolAttr('plain', '朴素'),
        disabledAttr(),
        boolAttr('loading', '加载中'),
        textAttr('text', '按钮文字'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-icon',
      label: '图标',
      icon: 'i-mdi:star-four-points-outline',
      snippet: '<u-icon name="photo" />',
      attrs: [
        textAttr('name', '图标名称'),
        textAttr('color', '颜色'),
        textAttr('size', '大小'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-tag',
      label: '标签',
      icon: 'i-ant-design:tag-outlined',
      snippet: '<u-tag text="标签" type="primary" />',
      attrs: [
        textAttr('text', '文字'),
        textAttr('type', '类型', {
          defaultValue: 'primary',
          options: ['default', 'primary', 'success', 'error', 'warning'],
        }),
        textAttr('mode', '模式', {
          options: ['light', 'dark', 'plain'],
        }),
        textAttr('shape', '形状', {
          options: ['square', 'circle'],
        }),
        boolAttr('closeable', '可关闭'),
        eventAttr('@click', '点击事件'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'u-badge',
      label: '徽标',
      icon: 'i-ant-design:badge-outlined',
      snippet: '<u-badge count="9" />',
      attrs: [
        textAttr('count', '数量'),
        textAttr('type', '类型', {
          options: ['error', 'success', 'warning', 'primary'],
        }),
        sizeAttr(['default', 'mini']),
        boolAttr('showZero', '零值显示'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-image',
      label: '图片',
      icon: 'i-ant-design:picture-outlined',
      snippet: '<u-image src="" width="100" height="100" />',
      attrs: [
        textAttr('src', '图片地址'),
        textAttr('width', '宽度'),
        textAttr('height', '高度'),
        textAttr('mode', '裁剪模式', {
          options: ['scaleToFill', 'aspectFit', 'aspectFill', 'widthFix'],
        }),
        eventAttr('@click', '点击事件'),
        eventAttr('@error', '错误事件'),
      ],
    },
    {
      tag: 'u-text',
      label: '文本',
      icon: 'i-ant-design:font-colors-outlined',
      snippet: '<u-text>文本内容</u-text>',
      attrs: [
        textAttr('text', '文本内容'),
        textAttr('type', '类型', {
          options: ['default', 'primary', 'success', 'error', 'warning'],
        }),
        textAttr('size', '字体大小'),
        textAttr('color', '颜色'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-link',
      label: '链接',
      icon: 'i-ant-design:link-outlined',
      snippet: '<u-link href="https://example.com">链接</u-link>',
      attrs: [
        textAttr('href', '链接地址'),
        textAttr('text', '文字'),
        textAttr('type', '类型', {
          options: ['default', 'primary', 'success', 'error', 'warning'],
        }),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'u-divider',
      label: '分割线',
      icon: 'i-ant-design:divider-outlined',
      snippet: '<u-divider>分割线</u-divider>',
      attrs: [
        textAttr('type', '类型', {
          options: ['solid', 'dashed', 'dotted'],
        }),
        boolAttr('border', '边框', 'true'),
        textAttr('text', '文字'),
        textAttr('orientation', '文字方向', {
          options: ['left', 'center', 'right'],
        }),
      ],
    },
    {
      tag: 'u-line',
      label: '线条',
      icon: 'i-ant-design:line-outlined',
      snippet: '<u-line />',
      attrs: [
        textAttr('color', '颜色'),
        textAttr('direction', '方向', {
          options: ['row', 'col'],
        }),
        textAttr('type', '类型', {
          options: ['solid', 'dashed', 'dotted'],
        }),
      ],
    },
    {
      tag: 'u-gap',
      label: '间距',
      icon: 'i-ant-design:height-outlined',
      snippet: '<u-gap height="20" />',
      attrs: [textAttr('height', '高度'), textAttr('bg-color', '背景颜色')],
    },
    {
      tag: 'u-loading',
      label: '加载',
      icon: 'i-ant-design:loading-outlined',
      snippet: '<u-loading />',
      attrs: [
        textAttr('mode', '模式', {
          options: ['circle', 'flower'],
        }),
        textAttr('color', '颜色'),
      ],
    },
    {
      tag: 'u-mask',
      label: '遮罩',
      icon: 'i-ant-design:eye-invisible-outlined',
      snippet: '<u-mask :show="false" />',
      attrs: [boolAttr('show', '显示'), eventAttr('@click', '点击事件')],
    },
    {
      tag: 'u-transition',
      label: '动画',
      icon: 'i-ant-design:swap-outlined',
      snippet: '<u-transition :show="true"><view>内容</view></u-transition>',
      attrs: [
        textAttr('mode', '动画模式', {
          options: [
            'fade',
            'slide-up',
            'slide-down',
            'slide-left',
            'slide-right',
            'zoom',
          ],
        }),
        boolAttr('show', '显示'),
        eventAttr('@change', '状态变化'),
      ],
    },
    {
      tag: 'u-avatar',
      label: '头像',
      icon: 'i-ant-design:user-outlined',
      snippet: '<u-avatar src="" />',
      attrs: [
        textAttr('src', '图片地址'),
        textAttr('size', '尺寸'),
        textAttr('shape', '形状', {
          options: ['circle', 'square'],
        }),
        textAttr('text', '文字'),
        eventAttr('@click', '点击事件'),
      ],
    },
  ];
}
