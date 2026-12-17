import type { ComponentItem } from '@vdi/shared';
import { boolAttr, textAttr } from '../attrs';

const spanAttr = (name: string, label: string) => textAttr(name, label);

export function layout(): ComponentItem[] {
  return [
    {
      tag: 'el-row',
      label: '行',
      icon: 'i-ep:menu',
      snippet:
        '<el-row :gutter="16">\n  <el-col :span="12">列 1</el-col>\n  <el-col :span="12">列 2</el-col>\n</el-row>',
      attrs: [
        textAttr('gutter', '列间距'),
        textAttr('justify', '水平排列', {
          options: [
            'start',
            'center',
            'end',
            'space-around',
            'space-between',
            'space-evenly',
          ],
        }),
        textAttr('align', '垂直对齐', { options: ['top', 'middle', 'bottom'] }),
        boolAttr('wrap', '自动换行'),
        textAttr('tag', '自定义标签'),
      ],
    },
    {
      tag: 'el-col',
      label: '列',
      icon: 'i-ep:grid',
      snippet: '<el-col :span="12">列内容</el-col>',
      attrs: [
        spanAttr('span', '栅格宽度'),
        textAttr('offset', '左侧间隔'),
        textAttr('push', '向右移动'),
        textAttr('pull', '向左移动'),
        textAttr('xs', 'xs 宽度'),
        textAttr('sm', 'sm 宽度'),
        textAttr('md', 'md 宽度'),
        textAttr('lg', 'lg 宽度'),
        textAttr('xl', 'xl 宽度'),
      ],
    },
    {
      tag: 'el-space',
      label: '间距',
      icon: 'i-ep:rank',
      snippet:
        '<el-space>\n  <el-button>按钮</el-button>\n  <el-button>按钮</el-button>\n</el-space>',
      attrs: [
        textAttr('direction', '排列方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        textAttr('size', '间距', { options: ['small', 'default', 'large'] }),
        textAttr('alignment', '对齐', {
          options: ['center', 'start', 'end', 'baseline'],
        }),
        boolAttr('wrap', '自动换行'),
        boolAttr('fill', '撑满父级'),
      ],
    },
    {
      tag: 'el-divider',
      label: '分割线',
      icon: 'i-ep:minus',
      snippet: '<el-divider />',
      attrs: [
        textAttr('direction', '方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        textAttr('content-position', '文案位置', {
          options: ['left', 'center', 'right'],
        }),
        textAttr('border-style', '边框样式', {
          options: ['solid', 'dashed', 'dotted'],
        }),
      ],
    },
    {
      tag: 'el-container',
      label: '容器',
      icon: 'i-ep:monitor',
      snippet:
        '<el-container>\n  <el-aside width="200px">侧栏</el-aside>\n  <el-main>内容</el-main>\n</el-container>',
      attrs: [
        textAttr('direction', '子元素排列', {
          options: ['horizontal', 'vertical'],
        }),
      ],
    },
    {
      tag: 'el-header',
      label: '顶栏',
      icon: 'i-ep:top',
      snippet: '<el-header height="60px">顶栏</el-header>',
      attrs: [textAttr('height', '高度')],
    },
    {
      tag: 'el-aside',
      label: '侧栏',
      icon: 'i-ep:position',
      snippet: '<el-aside width="200px">侧栏</el-aside>',
      attrs: [textAttr('width', '宽度')],
    },
    {
      tag: 'el-main',
      label: '主区域',
      icon: 'i-ep:document',
      snippet: '<el-main>主区域</el-main>',
    },
    {
      tag: 'el-footer',
      label: '底栏',
      icon: 'i-ep:bottom',
      snippet: '<el-footer height="60px">底栏</el-footer>',
      attrs: [textAttr('height', '高度')],
    },
    {
      tag: 'el-affix',
      label: '固钉',
      icon: 'i-ep:paperclip',
      snippet: '<el-affix :offset="80">固钉内容</el-affix>',
      attrs: [
        textAttr('offset', '偏移距离', { defaultValue: '80' }),
        textAttr('position', '固定方向', {
          defaultValue: 'top',
          options: ['top', 'bottom'],
        }),
        textAttr('target', '监听容器'),
        textAttr('z-index', '层级'),
      ],
    },
  ];
}
