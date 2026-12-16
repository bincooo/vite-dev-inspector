import type { ComponentItem } from '@vite-dev-inspector/shared';
import { boolAttr, eventAttr, textAttr } from '../attrs';

export function display(): ComponentItem[] {
  return [
    {
      tag: 'Card',
      label: '卡片',
      icon: 'i-ant-design:card-outlined',
      snippet:
        '<Card title="卡片标题" variant="outlined">\n  <p>卡片内容</p>\n</Card>',
      imports: ['import { Card } from "antd"'],
      attrs: [
        textAttr('title', '标题', { defaultValue: '卡片标题' }),
        textAttr('variant', '边框', {
          defaultValue: 'outlined',
          options: ['outlined', 'borderless', 'shadow'],
        }),
        boolAttr('hoverable', '悬浮效果'),
        textAttr('size', '尺寸', { options: ['default', 'small'] }),
      ],
    },
    {
      tag: 'Tabs',
      label: '标签页',
      icon: 'i-ant-design:tab-outlined',
      snippet:
        '<Tabs defaultActiveKey="1" items={[{ key: "1", label: "标签一" }, { key: "2", label: "标签二" }]} />',
      imports: ['import { Tabs } from "antd"'],
      attrs: [
        textAttr('defaultActiveKey', '默认激活', { defaultValue: '1' }),
        textAttr('tabPosition', '位置', {
          options: ['top', 'right', 'bottom', 'left'],
        }),
        boolAttr('centered', '居中'),
        eventAttr('onChange', '切换事件'),
      ],
    },
    {
      tag: 'List',
      label: '列表',
      icon: 'i-ant-design:unordered-list-outlined',
      snippet:
        '<List dataSource={["条目一", "条目二"]} renderItem={(item) => <List.Item>{item}</List.Item>} />',
      imports: ['import { List } from "antd"'],
      attrs: [
        textAttr('size', '尺寸', { options: ['small', 'default', 'large'] }),
        boolAttr('bordered', '边框'),
        boolAttr('loading', '加载中'),
        textAttr('footer', '底部内容'),
      ],
    },
  ];
}
