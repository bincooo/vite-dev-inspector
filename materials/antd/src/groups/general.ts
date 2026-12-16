import type { ComponentItem } from '@vite-dev-inspector/shared';
import {
  boolAttr,
  eventAttr,
  sizeAttr,
  textAttr,
  disabledAttr,
} from '../attrs';

export function general(): ComponentItem[] {
  return [
    {
      tag: 'Button',
      label: '按钮',
      icon: 'i-ant-design:button-outlined',
      snippet: '<Button type="primary">按钮</Button>',
      imports: ['import { Button } from "antd"'],
      attrs: [
        textAttr('type', '类型', {
          defaultValue: 'primary',
          options: ['default', 'primary', 'dashed', 'text', 'link'],
        }),
        sizeAttr(),
        boolAttr('loading', '加载中'),
        disabledAttr(),
        boolAttr('danger', '危险按钮'),
        boolAttr('block', '宽度撑满'),
        eventAttr('onClick', '点击事件'),
      ],
    },
    {
      tag: 'Tag',
      label: '标签',
      icon: 'i-ant-design:tag-outlined',
      snippet: '<Tag color="blue">标签</Tag>',
      imports: ['import { Tag } from "antd"'],
      attrs: [
        textAttr('color', '颜色', {
          defaultValue: 'blue',
          options: [
            'blue',
            'green',
            'red',
            'orange',
            'purple',
            'cyan',
            'gold',
            'geekblue',
          ],
        }),
        boolAttr('closable', '可关闭'),
        boolAttr('bordered', '边框'),
        eventAttr('onClose', '关闭事件'),
      ],
    },
    {
      tag: 'Badge',
      label: '徽标',
      icon: 'i-ant-design:notification-outlined',
      snippet: '<Badge count={5}><Button>带徽标</Button></Badge>',
      imports: ['import { Badge, Button } from "antd"'],
      attrs: [
        textAttr('count', '数值', { defaultValue: '5' }),
        boolAttr('dot', '圆点模式'),
        textAttr('status', '状态', {
          options: ['success', 'processing', 'default', 'error', 'warning'],
        }),
      ],
    },
    {
      tag: 'Avatar',
      label: '头像',
      icon: 'i-ant-design:user-outlined',
      snippet:
        '<Avatar src="https://api.dicebear.com/9.x/thumbs/svg?seed=vdi">V</Avatar>',
      imports: ['import { Avatar } from "antd"'],
      attrs: [
        textAttr('src', '图片地址'),
        textAttr('size', '尺寸', { options: ['small', 'default', 'large'] }),
        textAttr('shape', '形状', { options: ['circle', 'square'] }),
      ],
    },
    {
      tag: 'Divider',
      label: '分割线',
      icon: 'i-ant-design:minus-outlined',
      snippet: '<Divider>分割线</Divider>',
      imports: ['import { Divider } from "antd"'],
      attrs: [
        textAttr('type', '类型', { options: ['horizontal', 'vertical'] }),
        textAttr('orientation', '文字位置', {
          options: ['left', 'center', 'right'],
        }),
        boolAttr('plain', '朴素文字'),
      ],
    },
    {
      tag: 'Space',
      label: '间距',
      icon: 'i-ant-design:column-width-outlined',
      snippet:
        '<Space direction="vertical">\n  <Button>上</Button>\n  <Button>下</Button>\n</Space>',
      imports: ['import { Space, Button } from "antd"'],
      attrs: [
        textAttr('direction', '方向', { options: ['vertical', 'horizontal'] }),
        textAttr('size', '间距', { options: ['small', 'middle', 'large'] }),
        boolAttr('wrap', '自动换行'),
      ],
    },
    {
      tag: 'Typography.Text',
      label: '文本',
      icon: 'i-ant-design:font-colors-outlined',
      snippet: '<Typography.Text>文本内容</Typography.Text>',
      imports: ['import { Typography } from "antd"'],
      attrs: [
        textAttr('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
        boolAttr('strong', '加粗'),
        boolAttr('delete', '删除线'),
        boolAttr('code', '代码样式'),
        eventAttr('onClick', '点击事件'),
      ],
    },
    {
      tag: 'Typography.Title',
      label: '标题',
      icon: 'i-ant-design:font-outlined',
      snippet: '<Typography.Title level={3}>标题</Typography.Title>',
      imports: ['import { Typography } from "antd"'],
      attrs: [
        textAttr('level', '级别', {
          defaultValue: '3',
          options: ['1', '2', '3', '4', '5'],
        }),
        textAttr('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
      ],
    },
  ];
}
