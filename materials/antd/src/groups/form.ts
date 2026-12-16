import type { ComponentItem } from '@vite-dev-inspector/shared';
import { boolAttr, disabledAttr, eventAttr, textAttr } from '../attrs';

export function form(): ComponentItem[] {
  return [
    {
      tag: 'Input',
      label: '输入框',
      icon: 'i-ant-design:edit-outlined',
      snippet: '<Input placeholder="请输入" />',
      imports: ['import { Input } from "antd"'],
      attrs: [
        textAttr('placeholder', '占位文本', { defaultValue: '请输入' }),
        textAttr('defaultValue', '默认值'),
        textAttr('prefix', '前缀'),
        disabledAttr(),
        boolAttr('allowClear', '允许清除'),
        eventAttr('onChange', '变化事件'),
      ],
    },
    {
      tag: 'Select',
      label: '选择器',
      icon: 'i-ant-design:caret-down-outlined',
      snippet: '<Select placeholder="请选择" style={{ width: 160 }} />',
      imports: ['import { Select } from "antd"'],
      attrs: [
        textAttr('placeholder', '占位文本', { defaultValue: '请选择' }),
        textAttr('mode', '模式', {
          options: ['multiple', 'tags'],
        }),
        boolAttr('allowClear', '允许清除'),
        disabledAttr(),
        eventAttr('onChange', '变化事件'),
      ],
    },
    {
      tag: 'Switch',
      label: '开关',
      icon: 'i-ant-design:switch-outlined',
      snippet: '<Switch defaultChecked />',
      imports: ['import { Switch } from "antd"'],
      attrs: [
        boolAttr('defaultChecked', '默认开'),
        boolAttr('checked', '受控开'),
        boolAttr('loading', '加载中'),
        disabledAttr(),
        eventAttr('onChange', '变化事件'),
      ],
    },
    {
      tag: 'Checkbox',
      label: '复选框',
      icon: 'i-ant-design:check-square-outlined',
      snippet: '<Checkbox defaultChecked>勾选</Checkbox>',
      imports: ['import { Checkbox } from "antd"'],
      attrs: [
        boolAttr('defaultChecked', '默认勾选'),
        boolAttr('checked', '受控勾选'),
        disabledAttr(),
        eventAttr('onChange', '变化事件'),
      ],
    },
    {
      tag: 'Radio',
      label: '单选框',
      icon: 'i-ant-design:dot-chart-outlined',
      snippet: '<Radio checked>选项</Radio>',
      imports: ['import { Radio } from "antd"'],
      attrs: [
        boolAttr('checked', '选中'),
        boolAttr('defaultChecked', '默认选中'),
        disabledAttr(),
        eventAttr('onChange', '变化事件'),
      ],
    },
    {
      tag: 'InputNumber',
      label: '数字输入',
      icon: 'i-ant-design:ordered-list-outlined',
      snippet: '<InputNumber min={0} max={100} defaultValue={1} />',
      imports: ['import { InputNumber } from "antd"'],
      attrs: [
        textAttr('min', '最小值', { defaultValue: '0' }),
        textAttr('max', '最大值', { defaultValue: '100' }),
        textAttr('defaultValue', '默认值', { defaultValue: '1' }),
        disabledAttr(),
        eventAttr('onChange', '变化事件'),
      ],
    },
  ];
}
