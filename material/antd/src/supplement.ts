// React antd 目录补充：公共属性与事件使用统一构造器，避免重复配置。
import type { ComponentAttr, ComponentItem } from '@vdi/shared';
import { boolAttr, eventAttr as event, textAttr as prop } from './attrs';

function bool(name: string, label: string, value?: string): ComponentAttr {
  const attr = boolAttr(name, label, value);
  if (value === undefined) delete attr.defaultValue;
  return attr;
}

export const supplement: { group: string; item: ComponentItem }[] = [
  {
    group: '通用',
    item: {
      tag: 'Button',
      label: '按钮',
      icon: 'i-vaadin:button',
      snippet: '',
      imports: [],
      attrs: [
        prop('type', '类型', {
          defaultValue: 'primary',
          options: ['primary', 'default', 'dashed', 'link', 'text'],
        }),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('loading', '加载中'),
        bool('disabled', '禁用'),
        bool('danger', '危险按钮'),
        bool('ghost', '幽灵属性'),
        bool('block', '宽度撑满'),
        prop('href', '链接地址'),
        event('onClick', '点击事件'),
        event('onFocus', '聚焦事件'),
        event('onBlur', '失焦事件'),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'Tag',
      label: '标签',
      icon: 'i-ant-design:tag-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('color', '颜色', {
          defaultValue: 'blue',
          options: ['blue', 'green', 'red', 'orange', 'purple', 'cyan', 'gold'],
        }),
        bool('closable', '可关闭'),
        bool('bordered', '边框'),
        event('onClick', '点击事件'),
        event('onClose', '关闭事件'),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'Typography.Text',
      label: '文本',
      icon: 'i-ant-design:font-colors-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
        bool('strong', '加粗'),
        bool('italic', '斜体'),
        bool('underline', '下划线'),
        bool('delete', '删除线'),
        bool('copyable', '可复制'),
        bool('mark', '标记'),
        event('onCopy', '复制事件'),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'Typography.Title',
      label: '标题',
      icon: 'i-ant-design:format-painter-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('level', '层级', {
          defaultValue: '1',
          options: ['1', '2', '3', '4', '5'],
        }),
        prop('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
        bool('copyable', '可复制'),
        bool('ellipsis', '省略'),
        event('onCopy', '复制事件'),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'Typography.Paragraph',
      label: '段落',
      icon: 'i-ant-design:align-left-outlined',
      snippet: '<Typography.Paragraph>段落内容</Typography.Paragraph>',
      imports: ['import { Typography } from "antd"'],
      attrs: [
        prop('type', '类型', {
          options: ['secondary', 'success', 'warning', 'danger'],
        }),
        bool('copyable', '可复制'),
        bool('editable', '可编辑'),
        bool('ellipsis', '省略'),
        event('onCopy', '复制事件'),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'Flex',
      label: '弹性布局',
      icon: 'i-ant-design:appstore-outlined',
      snippet: '<Flex gap="small"><span>内容</span></Flex>',
      imports: ['import { Flex } from "antd"'],
      attrs: [
        prop('gap', '间距', { options: ['small', 'middle', 'large'] }),
        prop('vertical', '垂直方向', { options: ['true', 'false'] }),
        prop('justify', '主轴对齐', {
          options: ['start', 'center', 'end', 'space-between', 'space-around'],
        }),
        prop('align', '交叉轴对齐', {
          options: ['start', 'center', 'end', 'stretch'],
        }),
        bool('wrap', '换行'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Divider',
      label: '分割线',
      icon: 'i-pixel:divider',
      snippet: '',
      imports: [],
      attrs: [
        prop('type', '类型', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        bool('dashed', '虚线'),
        prop('orientation', '文字方向', {
          options: ['left', 'center', 'right'],
        }),
        prop('size', '间距大小，仅对水平布局有效', {
          options: ['small', 'middle', 'large'],
        }),
        bool('plain', '普通文字'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Space',
      label: '间距',
      icon: 'i-ant-design:column-height-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('direction', '方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        prop('size', '间距', { options: ['small', 'middle', 'large'] }),
        bool('wrap', '换行'),
        prop('align', '对齐', {
          options: ['start', 'center', 'end', 'baseline'],
        }),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Layout',
      label: '布局',
      icon: 'i-ant-design:layout-outlined',
      snippet:
        '<Layout><Layout.Sider>侧边栏</Layout.Sider><Layout.Content>内容</Layout.Content></Layout>',
      imports: ['import { Layout } from "antd"'],
      attrs: [bool('hasSider', '包含侧边栏')],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Layout.Sider',
      label: '侧边栏',
      icon: 'i-ant-design:menu-fold-outlined',
      snippet: '<Layout.Sider collapsible>侧边栏</Layout.Sider>',
      imports: ['import { Layout } from "antd"'],
      attrs: [
        bool('collapsed', '折叠'),
        bool('collapsible', '可折叠'),
        bool('reverseArrow', '反向箭头'),
        prop('width', '宽度'),
        prop('theme', '主题', { options: ['light', 'dark'] }),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Row',
      label: '行',
      icon: 'i-ant-design:table-outlined',
      snippet:
        '<Row gutter={8}><Col span={12}>列一</Col><Col span={12}>列二</Col></Row>',
      imports: ['import { Row, Col } from "antd"'],
      attrs: [
        prop('gutter', '间距'),
        prop('justify', '水平对齐', {
          options: ['start', 'center', 'end', 'space-between', 'space-around'],
        }),
        prop('align', '垂直对齐', { options: ['top', 'middle', 'bottom'] }),
        bool('wrap', '换行'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Col',
      label: '列',
      icon: 'i-ant-design:border-outer-outlined',
      snippet: '<Col span={12}>内容</Col>',
      imports: ['import { Col } from "antd"'],
      attrs: [
        prop('span', '跨度'),
        prop('offset', '偏移'),
        prop('push', '右移'),
        prop('pull', '左移'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Affix',
      label: '固钉',
      icon: 'i-ant-design:vertical-align-top-outlined',
      snippet: '<Affix offsetTop={10}><Button>固定</Button></Affix>',
      imports: ['import { Affix, Button } from "antd"'],
      attrs: [
        prop('offsetTop', '顶部偏移'),
        prop('offsetBottom', '底部偏移'),
        event('onChange', '固定状态变化'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Space.Compact',
      label: '紧凑布局',
      icon: 'i-ant-design:compress-outlined',
      snippet: '<Space.Compact><Button>按钮</Button></Space.Compact>',
      imports: ['import { Space, Button } from "antd"'],
      attrs: [
        prop('direction', '方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        bool('block', '宽度撑满'),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
      ],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Breadcrumb',
      label: '面包屑',
      icon: 'i-mdi:breadcrumb',
      snippet: '<Breadcrumb items={[{ title: "首页" }, { title: "详情" }]} />',
      imports: ['import { Breadcrumb } from "antd"'],
      attrs: [prop('separator', '分隔符')],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Dropdown',
      label: '下拉菜单',
      icon: 'i-ant-design:caret-down-outlined',
      snippet:
        '<Dropdown menu={{ items: [{ key: "1", label: "菜单项" }] }}><Button>菜单</Button></Dropdown>',
      imports: ['import { Dropdown, Button } from "antd"'],
      attrs: [
        prop('trigger', '触发方式', {
          defaultValue: "['hover']",
          setter: ['CodeSetter'],
        }),
        prop('placement', '弹出位置', {
          options: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'],
        }),
        event('onOpenChange', '显示状态变化'),
      ],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Menu',
      label: '菜单',
      icon: 'i-ant-design:menu-outlined',
      snippet:
        '<Menu mode="horizontal" items={[{ key: "1", label: "菜单项" }]} />',
      imports: ['import { Menu } from "antd"'],
      attrs: [
        prop('mode', '模式', { options: ['vertical', 'horizontal', 'inline'] }),
        prop('theme', '主题', { options: ['light', 'dark'] }),
        bool('selectable', '可选中'),
        event('onClick', '点击事件'),
        event('onOpenChange', '展开变化'),
      ],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Pagination',
      label: '分页',
      icon: 'i-ant-design:right-outlined',
      snippet: '<Pagination total={50} />',
      imports: ['import { Pagination } from "antd"'],
      attrs: [
        prop('current', '当前页'),
        prop('pageSize', '每页条数'),
        prop('total', '总条数'),
        bool('showSizeChanger', '显示条数切换'),
        bool('showQuickJumper', '显示快速跳转'),
        event('onChange', '页码变化'),
        event('onShowSizeChange', '条数变化'),
      ],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Steps',
      label: '步骤条',
      icon: 'i-ant-design:ordered-list-outlined',
      snippet:
        '<Steps current={0} items={[{ title: "第一步" }, { title: "第二步" }]} />',
      imports: ['import { Steps } from "antd"'],
      attrs: [
        prop('current', '当前步骤'),
        prop('direction', '方向', { options: ['horizontal', 'vertical'] }),
        prop('status', '状态', {
          options: ['wait', 'process', 'finish', 'error'],
        }),
        event('onChange', '步骤变化'),
      ],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Tabs',
      label: '标签页',
      icon: 'i-mdi:tab',
      snippet: '',
      imports: [],
      attrs: [
        prop('activeKey', '当前激活'),
        prop('type', '类型', { options: ['line', 'card', 'editable-card'] }),
        prop('tabPosition', '页签位置', {
          options: ['top', 'right', 'bottom', 'left'],
        }),
        event('onChange', '切换事件'),
        event('onEdit', '编辑事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Input',
      label: '输入框',
      icon: 'i-vaadin:input',
      snippet: '',
      imports: [],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请输入' }),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        prop('maxLength', '最大长度'),
        prop('addonBefore', '前缀标签'),
        prop('addonAfter', '后缀标签'),
        prop('value', '绑定值'),
        event('onChange', '变化事件'),
        event('onPressEnter', '回车事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Input.Password',
      label: '密码框',
      icon: 'i-ant-design:lock-outlined',
      snippet: '<Input.Password placeholder="请输入密码" />',
      imports: ['import { Input } from "antd"'],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请输入密码' }),
        bool('visibilityToggle', '显示切换按钮', 'true'),
        bool('disabled', '禁用'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Select',
      label: '选择器',
      icon: 'i-ant-design:select-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请选择' }),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        prop('mode', '模式', { options: ['multiple', 'tags'] }),
        bool('showSearch', '可搜索'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
        event('onSelect', '选中事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'DatePicker',
      label: '日期',
      icon: 'i-ant-design:calendar-outlined',
      snippet: '<DatePicker />',
      imports: ['import { DatePicker } from "antd"'],
      attrs: [
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除', 'true'),
        prop('format', '格式'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
        event('onOk', '确定事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Switch',
      label: '开关',
      icon: 'i-ant-design:switcher-outlined',
      snippet: '',
      imports: [],
      attrs: [
        bool('disabled', '禁用'),
        bool('loading', '加载中'),
        prop('checked', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Checkbox',
      label: '复选',
      icon: 'i-ant-design:check-square-outlined',
      snippet: '',
      imports: [],
      attrs: [
        bool('disabled', '禁用'),
        prop('checked', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Radio',
      label: '单选',
      icon: 'i-ci:radio-fill',
      snippet: '',
      imports: [],
      attrs: [
        prop('value', '值', { defaultValue: 'a' }),
        bool('disabled', '禁用'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Radio.Group',
      label: '单选组',
      icon: 'i-ant-design:radio-button-checked',
      snippet:
        '<Radio.Group options={[{ label: "选项 A", value: "a" }, { label: "选项 B", value: "b" }]} />',
      imports: ['import { Radio } from "antd"'],
      attrs: [
        prop('value', '双向绑定'),
        bool('disabled', '禁用'),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        prop('optionType', '选项类型', { options: ['default', 'button'] }),
        prop('buttonStyle', '按钮样式', { options: ['outline', 'solid'] }),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Checkbox.Group',
      label: '复选组',
      icon: 'i-ant-design:check-circle-outlined',
      snippet:
        '<Checkbox.Group options={[{ label: "选项 A", value: "a" }, { label: "选项 B", value: "b" }]} />',
      imports: ['import { Checkbox } from "antd"'],
      attrs: [
        prop('value', '双向绑定'),
        bool('disabled', '禁用'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'AutoComplete',
      label: '自动完成',
      icon: 'i-ant-design:enter-outlined',
      snippet:
        '<AutoComplete placeholder="请输入" options={[{ value: "选项" }]} />',
      imports: ['import { AutoComplete } from "antd"'],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请输入' }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
        event('onSelect', '选中事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Cascader',
      label: '级联选择',
      icon: 'i-ant-design:bars-outlined',
      snippet: '<Cascader placeholder="请选择" options={[]} />',
      imports: ['import { Cascader } from "antd"'],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请选择' }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        bool('changeOnSelect', '选择即改变'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'ColorPicker',
      label: '颜色选择器',
      icon: 'i-ant-design:bg-colors-outlined',
      snippet: '<ColorPicker />',
      imports: ['import { ColorPicker } from "antd"'],
      attrs: [
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'DatePicker.RangePicker',
      label: '日期范围',
      icon: 'i-ant-design:calendar-two-tone-outlined',
      snippet: '<DatePicker.RangePicker />',
      imports: ['import { DatePicker } from "antd"'],
      attrs: [
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        prop('format', '格式'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Input.TextArea',
      label: '文本域',
      icon: 'i-ant-design:align-left-outlined',
      snippet: '<Input.TextArea placeholder="请输入" rows={4} />',
      imports: ['import { Input } from "antd"'],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请输入' }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        prop('maxLength', '最大长度'),
        bool('showCount', '显示字数'),
        prop('autoSize', '自适应高度'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Input.Search',
      label: '搜索框',
      icon: 'i-ant-design:search-outlined',
      snippet: '<Input.Search placeholder="搜索" enterButton />',
      imports: ['import { Input } from "antd"'],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '搜索' }),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('disabled', '禁用'),
        bool('enterButton', '搜索按钮'),
        prop('value', '双向绑定'),
        event('onSearch', '搜索事件'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'InputNumber',
      label: '数字输入',
      icon: 'i-ant-design:field-number-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请输入' }),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('disabled', '禁用'),
        prop('min', '最小值'),
        prop('max', '最大值'),
        prop('step', '步长'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Mentions',
      label: '提及',
      icon: 'i-ant-design:at-outlined',
      snippet: '<Mentions placeholder="请输入 @" options={[]} />',
      imports: ['import { Mentions } from "antd"'],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请输入 @' }),
        bool('disabled', '禁用'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
        event('onSelect', '选中事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Rate',
      label: '评分',
      icon: 'i-ant-design:star-outlined',
      snippet: '<Rate />',
      imports: ['import { Rate } from "antd"'],
      attrs: [
        prop('count', '星星总数'),
        bool('allowHalf', '允许半选'),
        bool('disabled', '禁用'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Slider',
      label: '滑动输入',
      icon: 'i-ant-design:sliders-outlined',
      snippet: '<Slider />',
      imports: ['import { Slider } from "antd"'],
      attrs: [
        prop('min', '最小值'),
        prop('max', '最大值'),
        prop('step', '步长'),
        bool('disabled', '禁用'),
        bool('range', '双滑块'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'TimePicker',
      label: '时间',
      icon: 'i-ant-design:clock-circle-outlined',
      snippet: '<TimePicker />',
      imports: ['import { TimePicker } from "antd"'],
      attrs: [
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除', 'true'),
        prop('format', '格式'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Transfer',
      label: '穿梭框',
      icon: 'i-ant-design:swap-outlined',
      snippet: '<Transfer dataSource={[]} targetKeys={[]} />',
      imports: ['import { Transfer } from "antd"'],
      attrs: [
        bool('disabled', '禁用'),
        bool('showSearch', '可搜索'),
        prop('targetKeys', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'TreeSelect',
      label: '树选择',
      icon: 'i-ant-design:tree-structure-outlined',
      snippet: '<TreeSelect placeholder="请选择" treeData={[]} />',
      imports: ['import { TreeSelect } from "antd"'],
      attrs: [
        prop('placeholder', '占位文本', { defaultValue: '请选择' }),
        bool('disabled', '禁用'),
        bool('allowClear', '允许清除'),
        bool('showSearch', '可搜索'),
        bool('treeCheckable', '可勾选'),
        prop('value', '双向绑定'),
        event('onChange', '变化事件'),
        event('onSelect', '选中事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Upload',
      label: '上传',
      icon: 'i-ant-design:upload-outlined',
      snippet: '<Upload><Button>上传</Button></Upload>',
      imports: ['import { Upload, Button } from "antd"'],
      attrs: [
        prop('action', '上传地址'),
        bool('multiple', '多选'),
        bool('disabled', '禁用'),
        prop('accept', '接受文件类型'),
        prop('listType', '列表样式', {
          options: ['text', 'picture', 'picture-card'],
        }),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Form',
      label: '表单',
      icon: 'i-ant-design:form-outlined',
      snippet:
        '<Form layout="horizontal"><Form.Item label="标签" name="field"><Input /></Form.Item></Form>',
      imports: ['import { Form, Input } from "antd"'],
      attrs: [
        prop('layout', '布局', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical', 'inline'],
        }),
        prop('labelCol', '标签布局'),
        prop('wrapperCol', '控件布局'),
        event('onFinish', '提交成功'),
        event('onFinishFailed', '提交失败'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Form.Item',
      label: '表单项',
      icon: 'i-ant-design:border-inner-outlined',
      snippet: '<Form.Item label="标签" name="field"><Input /></Form.Item>',
      imports: ['import { Form, Input } from "antd"'],
      attrs: [
        prop('label', '标签'),
        prop('name', '字段名'),
        prop('rules', '校验规则'),
        bool('required', '必填'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Alert',
      label: '提示',
      icon: 'i-ant-design:alert-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('title', '主要内容', { defaultValue: '提示信息' }),
        prop('description', '辅助内容'),
        prop('type', '类型', {
          defaultValue: 'info',
          options: ['success', 'info', 'warning', 'error'],
        }),
        bool('showIcon', '显示图标', 'true'),
        bool('closable', '可关闭'),
        bool('banner', '边框模式'),
        event('onClose', '关闭事件'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Drawer',
      label: '抽屉',
      icon: 'i-ant-design:menu-unfold-outlined',
      snippet: '<Drawer open={false} title="标题">内容</Drawer>',
      imports: ['import { Drawer } from "antd"'],
      attrs: [
        bool('open', '是否打开'),
        prop('placement', '位置', {
          defaultValue: 'right',
          options: ['top', 'right', 'bottom', 'left'],
        }),
        prop('width', '宽度'),
        bool('mask', '显示遮罩'),
        bool('maskClosable', '点击遮罩关闭', 'true'),
        event('onClose', '关闭事件'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Modal',
      label: '对话框',
      icon: 'i-ant-design:container-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('open', '是否打开'),
        prop('title', '标题'),
        bool('centered', '垂直居中'),
        bool('maskClosable', '点击遮罩关闭', 'true'),
        prop('width', '宽度'),
        event('onOk', '确定事件'),
        event('onCancel', '取消事件'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Popconfirm',
      label: '气泡确认',
      icon: 'i-ant-design:question-circle-outlined',
      snippet:
        '<Popconfirm title="确认删除？"><Button>删除</Button></Popconfirm>',
      imports: ['import { Popconfirm, Button } from "antd"'],
      attrs: [
        prop('title', '标题'),
        prop('okText', '确认按钮文字'),
        prop('cancelText', '取消按钮文字'),
        bool('disabled', '禁用'),
        event('onConfirm', '确认事件'),
        event('onCancel', '取消事件'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Progress',
      label: '进度条',
      icon: 'i-ant-design:progress-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('percent', '百分比'),
        prop('type', '类型', { options: ['line', 'circle', 'dashboard'] }),
        prop('status', '状态', {
          options: ['success', 'exception', 'normal', 'active'],
        }),
        bool('showInfo', '显示信息', 'true'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Result',
      label: '结果',
      icon: 'i-ant-design:check-circle-outlined',
      snippet: '<Result status="success" title="成功" />',
      imports: ['import { Result } from "antd"'],
      attrs: [
        prop('status', '状态', {
          defaultValue: 'info',
          options: ['success', 'error', 'info', 'warning', '404', '403', '500'],
        }),
        prop('title', '标题'),
        prop('subTitle', '副标题'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Skeleton',
      label: '骨架屏',
      icon: 'i-ant-design:loading-outlined',
      snippet: '<Skeleton active />',
      imports: ['import { Skeleton } from "antd"'],
      attrs: [
        bool('active', '动画效果'),
        bool('loading', '加载中'),
        bool('avatar', '显示头像'),
        bool('paragraph', '显示段落', 'true'),
        bool('title', '显示标题', 'true'),
      ],
    },
  },
  {
    group: '反馈',
    item: {
      tag: 'Spin',
      label: '加载中',
      icon: 'i-ant-design:loading-3-quarters-outlined',
      snippet: '',
      imports: [],
      attrs: [
        bool('spinning', '旋转中', 'true'),
        prop('size', '尺寸', { options: ['small', 'default', 'large'] }),
        prop('tip', '提示文字'),
        prop('delay', '延迟时间'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Card',
      label: '卡片',
      icon: 'i-ant-design:credit-card-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('title', '标题', { defaultValue: '标题' }),
        bool('bordered', '边框', 'true'),
        bool('hoverable', '悬浮效果'),
        prop('size', '尺寸', { options: ['default', 'small'] }),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Avatar',
      label: '头像',
      icon: 'i-ant-design:user-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('size', '尺寸', { options: ['large', 'default', 'small'] }),
        prop('shape', '形状', { options: ['circle', 'square'] }),
        prop('src', '图片地址'),
        prop('icon', '图标'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Badge',
      label: '徽标',
      icon: 'i-ant-design:badge-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('count', '数量'),
        bool('dot', '圆点'),
        prop('status', '状态', {
          options: ['success', 'processing', 'default', 'error', 'warning'],
        }),
        prop('color', '颜色'),
        prop('overflowCount', '溢出计数'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Calendar',
      label: '日历',
      icon: 'i-ant-design:calendar-outlined',
      snippet: '<Calendar />',
      imports: ['import { Calendar } from "antd"'],
      attrs: [
        prop('value', '当前日期'),
        prop('mode', '模式', { options: ['month', 'year'] }),
        event('onChange', '日期变化'),
        event('onSelect', '选择日期'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Carousel',
      label: '走马灯',
      icon: 'i-ant-design:picture-outlined',
      snippet:
        '<Carousel autoplay><div>内容一</div><div>内容二</div></Carousel>',
      imports: ['import { Carousel } from "antd"'],
      attrs: [
        bool('autoplay', '自动切换'),
        bool('dots', '显示指示点', 'true'),
        prop('effect', '效果', { options: ['scrollx', 'fade'] }),
        event('beforeChange', '切换事件'),
        event('afterChange', '切换后事件'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Collapse',
      label: '折叠面板',
      icon: 'i-ant-design:folder-open-outlined',
      snippet:
        '<Collapse items={[{ key: "1", label: "标题", children: "内容" }]} />',
      imports: ['import { Collapse } from "antd"'],
      attrs: [
        bool('accordion', '手风琴'),
        bool('bordered', '边框', 'true'),
        bool('ghost', '透明'),
        prop('activeKey', '双向绑定'),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Descriptions',
      label: '描述列表',
      icon: 'i-ant-design:profile-outlined',
      snippet:
        '<Descriptions title="标题" items={[{ key: "1", label: "名称", children: "内容" }]} />',
      imports: ['import { Descriptions } from "antd"'],
      attrs: [
        prop('title', '标题'),
        bool('bordered', '边框'),
        prop('column', '列数'),
        prop('size', '尺寸', { options: ['default', 'middle', 'small'] }),
        prop('layout', '布局', { options: ['horizontal', 'vertical'] }),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Empty',
      label: '空状态',
      icon: 'i-ant-design:inbox-outlined',
      snippet: '<Empty description="暂无数据" />',
      imports: ['import { Empty } from "antd"'],
      attrs: [prop('description', '描述文字'), prop('image', '图片地址')],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Image',
      label: '图片',
      icon: 'i-ant-design:file-image-outlined',
      snippet: '<Image src="https://example.com/image.png" />',
      imports: ['import { Image } from "antd"'],
      attrs: [
        prop('src', '图片地址'),
        prop('width', '宽度'),
        prop('height', '高度'),
        bool('preview', '预览', 'true'),
        prop('fallback', '失败占位图'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Popover',
      label: '气泡卡片',
      icon: 'i-ant-design:message-outlined',
      snippet:
        '<Popover title="标题" content="内容"><Button>触发</Button></Popover>',
      imports: ['import { Popover, Button } from "antd"'],
      attrs: [
        prop('title', '标题'),
        prop('trigger', '触发方式', { options: ['click', 'hover', 'focus'] }),
        prop('placement', '弹出位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        event('onOpenChange', '显示状态变化'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Segmented',
      label: '分段控制器',
      icon: 'i-ant-design:control-outlined',
      snippet: '<Segmented options={["日", "周", "月"]} />',
      imports: ['import { Segmented } from "antd"'],
      attrs: [
        prop('value', '双向绑定'),
        bool('disabled', '禁用'),
        bool('block', '宽度撑满'),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        event('onChange', '变化事件'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Statistic',
      label: '统计数值',
      icon: 'i-ant-design:number-outlined',
      snippet: '<Statistic title="标题" value={1000} />',
      imports: ['import { Statistic } from "antd"'],
      attrs: [
        prop('title', '标题'),
        prop('value', '数值'),
        prop('precision', '小数位数'),
        prop('suffix', '后缀'),
        prop('prefix', '前缀'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Table',
      label: '表格',
      icon: 'i-ant-design:table-outlined',
      snippet: '<Table columns={[]} dataSource={[]} rowKey="id" />',
      imports: ['import { Table } from "antd"'],
      attrs: [
        prop('columns', '列配置'),
        prop('dataSource', '数据源'),
        prop('rowKey', '行 key'),
        bool('bordered', '边框'),
        prop('size', '尺寸', { options: ['default', 'middle', 'small'] }),
        event('onChange', '分页/排序变化'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Timeline',
      label: '时间线',
      icon: 'i-ant-design:history-outlined',
      snippet: '<Timeline items={[{ children: "步骤" }]} />',
      imports: ['import { Timeline } from "antd"'],
      attrs: [
        prop('mode', '模式', { options: ['left', 'alternate', 'right'] }),
        bool('pending', '最后一项'),
        bool('reverse', '倒序'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Tooltip',
      label: '文字提示',
      icon: 'i-ant-design:info-circle-outlined',
      snippet: '',
      imports: [],
      attrs: [
        prop('title', '提示文字'),
        prop('trigger', '触发方式', { options: ['click', 'hover', 'focus'] }),
        prop('placement', '弹出位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        prop('color', '颜色'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Tree',
      label: '树形',
      icon: 'i-ant-design:tree-outlined',
      snippet: '<Tree treeData={[]} />',
      imports: ['import { Tree } from "antd"'],
      attrs: [
        prop('treeData', '树数据'),
        bool('checkable', '可勾选'),
        bool('selectable', '可选中'),
        bool('defaultExpandAll', '默认展开全部'),
        event('onSelect', '选中事件'),
        event('onCheck', '勾选事件'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'QRCode',
      label: '二维码',
      icon: 'i-ant-design:qrcode-outlined',
      snippet: '<QRCode value="https://example.com" />',
      imports: ['import { QRCode } from "antd"'],
      attrs: [
        prop('value', '二维码内容'),
        prop('size', '尺寸'),
        prop('color', '前景色'),
        prop('bgColor', '背景色'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Watermark',
      label: '水印',
      icon: 'i-ant-design:watermark-outlined',
      snippet:
        '<Watermark content="水印"><div style={{ height: 200 }}>内容</div></Watermark>',
      imports: ['import { Watermark } from "antd"'],
      attrs: [
        prop('content', '水印内容'),
        prop('gap', '间距'),
        prop('offset', '偏移'),
        prop('rotate', '旋转角度'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Splitter',
      label: '分隔面板',
      icon: 'i-ant-design:columns-outlined',
      snippet:
        '<Splitter style={{ height: 200 }}>\n  <Splitter.Panel>左</Splitter.Panel>\n  <Splitter.Panel>右</Splitter.Panel>\n</Splitter>',
      imports: ['import { Splitter } from "antd"'],
      attrs: [
        prop('layout', '排列方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        prop('style', '样式'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Splitter.Panel',
      label: '分隔面板·子项',
      icon: 'i-ant-design:border-horizontal-outlined',
      snippet:
        '<Splitter.Panel defaultSize="40%" min="20%">面板</Splitter.Panel>',
      imports: ['import { Splitter } from "antd"'],
      attrs: [
        prop('defaultSize', '默认尺寸'),
        prop('min', '最小尺寸'),
        prop('max', '最大尺寸'),
        bool('resizable', '可拖拽'),
      ],
    },
  },
  {
    group: '布局',
    item: {
      tag: 'Masonry',
      label: '瀑布流',
      icon: 'i-ant-design:appstore-outlined',
      snippet:
        '<Masonry columns={3} gutter={16} items={[{ key: 1, data: { title: "A" } }]} itemRender={(item) => <div>{item.data.title}</div>} />',
      imports: ['import { Masonry } from "antd"'],
      attrs: [
        prop('columns', '列数', { defaultValue: '3' }),
        prop('gutter', '间距', { defaultValue: '16' }),
        prop('items', '数据源'),
        prop('itemRender', '自定义渲染'),
      ],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Anchor',
      label: '锚点',
      icon: 'i-ant-design:link-outlined',
      snippet:
        '<Anchor items={[{ key: "basic", href: "#basic", title: "基础" }]} />',
      imports: ['import { Anchor } from "antd"'],
      attrs: [
        prop('items', '锚点数据'),
        prop('offsetTop', '偏移量'),
        prop('direction', '方向', {
          defaultValue: 'vertical',
          options: ['vertical', 'horizontal'],
        }),
        prop('targetOffset', '目标偏移'),
        event('onChange', '切换事件'),
      ],
    },
  },
  {
    group: '导航',
    item: {
      tag: 'Tour',
      label: '漫游引导',
      icon: 'i-ant-design:compass-outlined',
      snippet:
        '<Tour open={false} steps={[{ title: "第一步", description: "说明" }]} />',
      imports: ['import { Tour } from "antd"'],
      attrs: [
        bool('open', '是否开启'),
        prop('steps', '步骤数据'),
        prop('placement', '位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        bool('mask', '遮罩'),
        event('onClose', '关闭事件'),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'FloatButton',
      label: '悬浮按钮',
      icon: 'i-ant-design:plus-circle-outlined',
      snippet: '<FloatButton type="primary" />',
      imports: ['import { FloatButton } from "antd"'],
      attrs: [
        prop('type', '类型', {
          defaultValue: 'default',
          options: ['default', 'primary'],
        }),
        prop('shape', '形状', { options: ['circle', 'square'] }),
        prop('icon', '图标'),
        prop('description', '描述文字'),
        prop('tooltip', '提示文字'),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'FloatButton.BackTop',
      label: '回到顶部',
      icon: 'i-ant-design:vertical-align-top-outlined',
      snippet: '<FloatButton.BackTop visibilityHeight={200} />',
      imports: ['import { FloatButton } from "antd"'],
      attrs: [
        prop('visibilityHeight', '触发高度', { defaultValue: '200' }),
        prop('target', '滚动容器'),
        bool('duration', '动画时长'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Listy',
      label: '虚拟列表',
      icon: 'i-ant-design:unordered-list-outlined',
      snippet:
        '<Listy height={300} items={[{ key: "a", label: "A" }]} rowKey="key" itemRender={(item) => <span>{item.label}</span>} />',
      imports: ['import { Listy } from "antd"'],
      attrs: [
        prop('items', '数据源'),
        prop('rowKey', '行键'),
        prop('itemRender', '自定义渲染'),
        prop('height', '高度'),
        bool('virtual', '虚拟滚动'),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'BorderBeam',
      label: '流光边框',
      icon: 'i-ant-design:thunderbolt-outlined',
      snippet: '<BorderBeam>内容</BorderBeam>',
      imports: ['import { BorderBeam } from "antd"'],
      attrs: [
        prop('color', '流光颜色'),
        prop('count', '光带数量'),
        prop('duration', '周期'),
        prop('lineWidth', '线宽'),
        prop('outset', '外扩距离'),
        prop('size', '光带宽度'),
      ],
    },
  },
  {
    group: '表单',
    item: {
      tag: 'Input.OTP',
      label: '验证码输入',
      icon: 'i-ant-design:safety-outlined',
      snippet: '<Input.OTP length={6} />',
      imports: ['import { Input } from "antd"'],
      attrs: [
        prop('length', '位数', { defaultValue: '6' }),
        bool('mask', '掩码显示'),
        prop('size', '尺寸', { options: ['large', 'middle', 'small'] }),
        prop('variant', '形态', {
          options: ['outlined', 'borderless', 'filled'],
        }),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Tag.CheckableTag',
      label: '可选标签',
      icon: 'i-ant-design:tags-outlined',
      snippet: '<Tag.CheckableTag checked={false}>标签</Tag.CheckableTag>',
      imports: ['import { Tag } from "antd"'],
      attrs: [bool('checked', '选中状态'), event('onChange', '变化事件')],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Badge.Ribbon',
      label: '缎带徽标',
      icon: 'i-ant-design:book-outlined',
      snippet: '<Badge.Ribbon text="推荐"><div>内容</div></Badge.Ribbon>',
      imports: ['import { Badge } from "antd"'],
      attrs: [
        prop('text', '文字'),
        prop('color', '颜色'),
        prop('placement', '位置', {
          defaultValue: 'end',
          options: ['start', 'end'],
        }),
      ],
    },
  },
  {
    group: '数据展示',
    item: {
      tag: 'Avatar.Group',
      label: '头像组',
      icon: 'i-ant-design:team-outlined',
      snippet:
        '<Avatar.Group>\n  <Avatar>甲</Avatar>\n  <Avatar>乙</Avatar>\n</Avatar.Group>',
      imports: ['import { Avatar } from "antd"'],
      attrs: [
        prop('max', '最多显示'),
        prop('size', '尺寸'),
        prop('shape', '形状', { options: ['circle', 'square'] }),
      ],
    },
  },
  {
    group: '通用',
    item: {
      tag: 'FloatButton.Group',
      label: '悬浮按钮组',
      icon: 'i-ant-design:appstore-add-outlined',
      snippet:
        '<FloatButton.Group shape="circle">\n  <FloatButton />\n</FloatButton.Group>',
      imports: ['import { FloatButton } from "antd"'],
      attrs: [
        prop('shape', '形状', { options: ['circle', 'square'] }),
        prop('trigger', '展开方式', { options: ['hover', 'click'] }),
        bool('open', '是否展开'),
        prop('placement', '位置', {
          options: ['top', 'left', 'right', 'bottom'],
        }),
        event('onOpenChange', '展开事件'),
      ],
    },
  },
];
