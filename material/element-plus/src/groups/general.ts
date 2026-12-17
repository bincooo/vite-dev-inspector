import type { ComponentItem } from '@vdi/shared';
import {
  boolAttr,
  disabledAttr,
  eventAttr,
  sizeAttr,
  textAttr,
} from '../attrs';

export function general(): ComponentItem[] {
  return [
    {
      tag: 'el-button',
      label: '按钮',
      icon: 'i-ep:pointer',
      snippet: '<el-button type="primary">按钮</el-button>',
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'primary',
          options: ['primary', 'success', 'warning', 'danger', 'info', 'text'],
        }),
        sizeAttr(),
        boolAttr('plain', '朴素按钮'),
        boolAttr('round', '圆角'),
        boolAttr('circle', '圆形'),
        boolAttr('link', '文字按钮'),
        boolAttr('loading', '加载中'),
        disabledAttr(),
        textAttr('native-type', '原生类型', {
          options: ['button', 'submit', 'reset'],
        }),
        textAttr('icon', '图标'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'el-button-group',
      label: '按钮组',
      icon: 'i-ep:grid',
      snippet:
        '<el-button-group>\n  <el-button>左</el-button>\n  <el-button>中</el-button>\n  <el-button>右</el-button>\n</el-button-group>',
      attrs: [sizeAttr(), textAttr('type', '类型')],
    },
    {
      tag: 'el-link',
      label: '链接',
      icon: 'i-ep:link',
      snippet:
        '<el-link type="primary" href="https://element-plus.org">链接</el-link>',
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'primary',
          options: ['primary', 'success', 'warning', 'danger', 'info'],
        }),
        boolAttr('underline', '下划线'),
        boolAttr('disabled', '禁用'),
        textAttr('href', '链接地址'),
        textAttr('target', '打开方式', { options: ['_blank', '_self'] }),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'el-text',
      label: '文本',
      icon: 'i-ep:document',
      snippet: '<el-text>文本内容</el-text>',
      attrs: [
        textAttr('type', '类型', {
          options: ['primary', 'success', 'warning', 'danger', 'info'],
        }),
        sizeAttr(),
        boolAttr('truncated', '超出省略'),
        boolAttr('tag', '自定义标签'),
        textAttr('line-clamp', '限制行数'),
      ],
    },
    {
      tag: 'el-tag',
      label: '标签',
      icon: 'i-ep:collection-tag',
      snippet: '<el-tag type="primary">标签</el-tag>',
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'primary',
          options: ['primary', 'success', 'info', 'warning', 'danger'],
        }),
        textAttr('effect', '主题', {
          defaultValue: 'light',
          options: ['light', 'dark', 'plain'],
        }),
        sizeAttr(),
        boolAttr('round', '圆角'),
        boolAttr('closable', '可关闭'),
        boolAttr('disable-transitions', '关闭动画'),
        eventAttr('@click', '点击事件'),
        eventAttr('@close', '关闭事件'),
      ],
    },
    {
      tag: 'el-icon',
      label: '图标',
      icon: 'i-ep:star',
      snippet: '<el-icon :size="16"><Star /></el-icon>',
      attrs: [textAttr('size', '尺寸'), textAttr('color', '颜色')],
    },
    {
      tag: 'el-badge',
      label: '徽标',
      icon: 'i-ep:collection-tag',
      snippet: '<el-badge :value="12"><el-button>回复</el-button></el-badge>',
      attrs: [
        textAttr('value', '显示值', { defaultValue: '12' }),
        textAttr('max', '最大值', { defaultValue: '99' }),
        textAttr('type', '类型', {
          options: ['primary', 'success', 'warning', 'danger', 'info'],
        }),
        boolAttr('is-dot', '小圆点'),
        boolAttr('hidden', '隐藏'),
      ],
    },
    {
      tag: 'el-backtop',
      label: '回到顶部',
      icon: 'i-ep:top',
      snippet: '<el-backtop :right="24" :bottom="24" />',
      attrs: [
        textAttr('right', '右侧距离', { defaultValue: '24' }),
        textAttr('bottom', '底部距离', { defaultValue: '24' }),
        textAttr('visibility-height', '触发高度', { defaultValue: '200' }),
        textAttr('target', '滚动容器'),
      ],
    },
    {
      tag: 'el-page-header',
      label: '页头',
      icon: 'i-ep:back',
      snippet: '<el-page-header title="返回" content="详情页" />',
      attrs: [
        textAttr('title', '左侧文本', { defaultValue: '返回' }),
        textAttr('content', '内容', { defaultValue: '详情页' }),
        eventAttr('@back', '返回事件'),
      ],
    },
    {
      tag: 'el-splitter',
      label: '分隔面板',
      icon: 'i-ep:operation',
      snippet:
        '<el-splitter>\n  <el-splitter-panel>左</el-splitter-panel>\n  <el-splitter-panel>右</el-splitter-panel>\n</el-splitter>',
      attrs: [
        textAttr('layout', '排列方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        textAttr('model-value', '面板尺寸'),
      ],
    },
    {
      tag: 'el-splitter-panel',
      label: '分隔面板·子项',
      icon: 'i-ep:full-screen',
      snippet: '<el-splitter-panel min="120">内容</el-splitter-panel>',
      attrs: [
        textAttr('size', '尺寸'),
        textAttr('min', '最小尺寸'),
        textAttr('max', '最大尺寸'),
      ],
    },
    {
      tag: 'el-check-tag',
      label: '可选标签',
      icon: 'i-ep:select',
      snippet: '<el-check-tag :checked="false">标签</el-check-tag>',
      attrs: [
        textAttr('v-model:checked', '选中状态'),
        boolAttr('disabled', '禁用'),
        eventAttr('@change', '变化事件'),
      ],
    },
  ];
}
