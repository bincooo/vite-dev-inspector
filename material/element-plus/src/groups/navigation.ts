import type { ComponentItem } from '@vdi/shared';
import { boolAttr, disabledAttr, eventAttr, textAttr } from '../attrs';

export function navigation(): ComponentItem[] {
  return [
    {
      tag: 'el-menu',
      label: '菜单',
      icon: 'i-ep:menu',
      snippet:
        '<el-menu default-active="1">\n  <el-menu-item index="1">选项一</el-menu-item>\n  <el-menu-item index="2">选项二</el-menu-item>\n</el-menu>',
      attrs: [
        textAttr('mode', '模式', {
          defaultValue: 'vertical',
          options: ['horizontal', 'vertical'],
        }),
        textAttr('default-active', '默认激活项'),
        boolAttr('collapse', '折叠'),
        boolAttr('ellipsis', '水平溢出省略'),
        boolAttr('router', '启用路由'),
        textAttr('background-color', '背景色'),
        textAttr('text-color', '文字色'),
        textAttr('active-text-color', '激活文字色'),
        eventAttr('@select', '选中事件'),
        eventAttr('@open', '展开事件'),
        eventAttr('@close', '收起事件'),
      ],
    },
    {
      tag: 'el-menu-item',
      label: '菜单项',
      icon: 'i-ep:list',
      snippet: '<el-menu-item index="1">菜单项</el-menu-item>',
      attrs: [
        textAttr('index', '唯一标识'),
        textAttr('route', '路由地址'),
        disabledAttr(),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'el-sub-menu',
      label: '子菜单',
      icon: 'i-ep:folder',
      snippet:
        '<el-sub-menu index="1">\n  <template #title>子菜单</template>\n  <el-menu-item index="1-1">选项</el-menu-item>\n</el-sub-menu>',
      attrs: [
        textAttr('index', '唯一标识'),
        textAttr('popper-class', '弹出层类名'),
        eventAttr('@open', '展开事件'),
        eventAttr('@close', '收起事件'),
      ],
    },
    {
      tag: 'el-breadcrumb',
      label: '面包屑',
      icon: 'i-ep:sort',
      snippet:
        '<el-breadcrumb separator="/">\n  <el-breadcrumb-item :to="{ path: \'/\' }">首页</el-breadcrumb-item>\n  <el-breadcrumb-item>详情</el-breadcrumb-item>\n</el-breadcrumb>',
      attrs: [
        textAttr('separator', '分隔符', { defaultValue: '/' }),
        textAttr('separator-icon', '分隔图标'),
      ],
    },
    {
      tag: 'el-breadcrumb-item',
      label: '面包屑项',
      icon: 'i-ep:position',
      snippet: '<el-breadcrumb-item>当前页</el-breadcrumb-item>',
      attrs: [textAttr('to', '跳转目标'), boolAttr('replace', '替换历史')],
    },
    {
      tag: 'el-tabs',
      label: '标签页',
      icon: 'i-ep:files',
      snippet:
        '<el-tabs v-model="activeTab">\n  <el-tab-pane label="页签一" name="1">内容一</el-tab-pane>\n  <el-tab-pane label="页签二" name="2">内容二</el-tab-pane>\n</el-tabs>',
      attrs: [
        textAttr('v-model', '当前页签'),
        textAttr('type', '风格', { options: ['', 'card', 'border-card'] }),
        textAttr('tab-position', '页签位置', {
          defaultValue: 'top',
          options: ['top', 'right', 'bottom', 'left'],
        }),
        boolAttr('closable', '可关闭'),
        boolAttr('editable', '可增删'),
        boolAttr('stretch', '等分宽度'),
        eventAttr('@tab-click', '页签点击'),
        eventAttr('@tab-change', '页签切换'),
      ],
    },
    {
      tag: 'el-tab-pane',
      label: '页签项',
      icon: 'i-ep:document',
      snippet: '<el-tab-pane label="页签" name="tab">内容</el-tab-pane>',
      attrs: [
        textAttr('label', '标题'),
        textAttr('name', '唯一标识'),
        disabledAttr(),
        boolAttr('closable', '可关闭'),
        boolAttr('lazy', '懒加载'),
      ],
    },
    {
      tag: 'el-steps',
      label: '步骤条',
      icon: 'i-ep:guide',
      snippet:
        '<el-steps :active="1" align-center>\n  <el-step title="第一步" />\n  <el-step title="第二步" />\n</el-steps>',
      attrs: [
        textAttr('active', '当前步骤'),
        textAttr('process-status', '当前状态', {
          options: ['wait', 'process', 'finish', 'error', 'success'],
        }),
        textAttr('finish-status', '完成状态', {
          options: ['wait', 'process', 'finish', 'error', 'success'],
        }),
        textAttr('direction', '方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        boolAttr('simple', '简洁风格'),
        boolAttr('align-center', '居中对齐'),
      ],
    },
    {
      tag: 'el-step',
      label: '步骤',
      icon: 'i-ep:check',
      snippet: '<el-step title="步骤" description="描述" />',
      attrs: [
        textAttr('title', '标题'),
        textAttr('description', '描述'),
        textAttr('icon', '图标'),
        textAttr('status', '状态', {
          options: ['wait', 'process', 'finish', 'error', 'success'],
        }),
      ],
    },
    {
      tag: 'el-dropdown',
      label: '下拉菜单',
      icon: 'i-ep:arrow-down',
      snippet:
        '<el-dropdown>\n  <span>下拉菜单<el-icon><ArrowDown /></el-icon></span>\n  <template #dropdown>\n    <el-dropdown-menu>\n      <el-dropdown-item command="a">选项一</el-dropdown-item>\n    </el-dropdown-menu>\n  </template>\n</el-dropdown>',
      attrs: [
        textAttr('type', '类型', {
          options: ['primary', 'success', 'warning', 'danger', 'info'],
        }),
        textAttr('size', '尺寸', { options: ['large', 'default', 'small'] }),
        boolAttr('split-button', '按钮组模式'),
        textAttr('trigger', '触发方式', {
          defaultValue: 'hover',
          options: ['hover', 'click', 'contextmenu'],
        }),
        textAttr('placement', '弹出位置', {
          options: [
            'top',
            'bottom',
            'top-start',
            'top-end',
            'bottom-start',
            'bottom-end',
          ],
        }),
        eventAttr('@command', '命令事件'),
        eventAttr('@click', '点击事件'),
      ],
    },
    {
      tag: 'el-dropdown-menu',
      label: '下拉列表',
      icon: 'i-ep:list',
      snippet:
        '<el-dropdown-menu>\n  <el-dropdown-item command="a">选项一</el-dropdown-item>\n</el-dropdown-menu>',
    },
    {
      tag: 'el-dropdown-item',
      label: '下拉项',
      icon: 'i-ep:position',
      snippet: '<el-dropdown-item command="a">选项</el-dropdown-item>',
      attrs: [
        textAttr('command', '命令值'),
        disabledAttr(),
        boolAttr('divided', '分隔线'),
        textAttr('icon', '图标'),
      ],
    },
    {
      tag: 'el-pagination',
      label: '分页',
      icon: 'i-ep:more',
      snippet:
        '<el-pagination layout="prev, pager, next" :total="100" background />',
      attrs: [
        textAttr('layout', '布局', {
          defaultValue: 'prev, pager, next',
          options: [
            'prev, pager, next',
            'total, prev, pager, next',
            'total, sizes, prev, pager, next, jumper',
          ],
        }),
        textAttr('total', '总条数', { defaultValue: '100' }),
        textAttr('page-size', '每页条数'),
        textAttr('current-page', '当前页'),
        textAttr('pager-count', '页码数'),
        boolAttr('background', '按钮背景'),
        boolAttr('small', '紧凑'),
        boolAttr('hide-on-single-page', '单页隐藏'),
        eventAttr('@current-change', '页码变化'),
        eventAttr('@size-change', '条数变化'),
      ],
    },
    {
      tag: 'el-anchor',
      label: '锚点',
      icon: 'i-ep:link',
      snippet:
        '<el-anchor :offset="80">\n  <el-anchor-link href="#basic" title="基础" />\n</el-anchor>',
      attrs: [
        textAttr('container', '滚动容器'),
        textAttr('offset', '偏移量', { defaultValue: '0' }),
        textAttr('direction', '方向', {
          defaultValue: 'vertical',
          options: ['vertical', 'horizontal'],
        }),
        eventAttr('@change', '切换事件'),
      ],
    },
    {
      tag: 'el-anchor-link',
      label: '锚点项',
      icon: 'i-ep:paperclip',
      snippet: '<el-anchor-link href="#basic" title="基础" />',
      attrs: [
        textAttr('href', '目标锚点'),
        textAttr('title', '标题'),
        boolAttr('underline', '下划线'),
      ],
    },
    {
      tag: 'el-menu-item-group',
      label: '菜单分组',
      icon: 'i-ep:menu',
      snippet:
        '<el-menu-item-group title="分组">\n  <el-menu-item index="1">项</el-menu-item>\n</el-menu-item-group>',
      attrs: [textAttr('title', '分组名')],
    },
  ];
}
