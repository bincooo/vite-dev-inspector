import type { ComponentItem } from '@vdi/shared';
import { boolAttr, eventAttr, sizeAttr, textAttr } from '../attrs';

export function display(): ComponentItem[] {
  return [
    {
      tag: 'el-card',
      label: '卡片',
      icon: 'i-ep:postcard',
      snippet: '<el-card>\n  卡片内容\n</el-card>',
      attrs: [
        textAttr('header', '标题'),
        textAttr('shadow', '阴影', {
          defaultValue: 'always',
          options: ['always', 'hover', 'never'],
        }),
        textAttr('body-style', '内容区样式'),
        textAttr('body-class', '内容区类名'),
      ],
    },
    {
      tag: 'el-avatar',
      label: '头像',
      icon: 'i-ep:user',
      snippet: '<el-avatar>头像</el-avatar>',
      attrs: [
        textAttr('src', '图片地址'),
        textAttr('size', '尺寸', {
          defaultValue: 'default',
          options: ['small', 'default', 'large'],
        }),
        textAttr('shape', '形状', {
          defaultValue: 'circle',
          options: ['circle', 'square'],
        }),
        textAttr('icon', '图标'),
        textAttr('fit', '填充方式', {
          options: ['fill', 'contain', 'cover', 'none', 'scale-down'],
        }),
        eventAttr('@error', '加载失败'),
      ],
    },
    {
      tag: 'el-image',
      label: '图片',
      icon: 'i-ep:picture',
      snippet: '<el-image src="/image.png" style="width: 120px" />',
      attrs: [
        textAttr('src', '图片地址'),
        textAttr('alt', '替代文本'),
        textAttr('fit', '填充方式', {
          defaultValue: 'fill',
          options: ['fill', 'contain', 'cover', 'none', 'scale-down'],
        }),
        boolAttr('lazy', '懒加载'),
        textAttr('preview-src-list', '预览列表'),
        textAttr('referrer-policy', 'referrer 策略'),
        eventAttr('@load', '加载事件'),
        eventAttr('@error', '加载失败'),
      ],
    },
    {
      tag: 'el-carousel',
      label: '走马灯',
      icon: 'i-ep:picture-outline',
      snippet:
        '<el-carousel height="160px">\n  <el-carousel-item>\n    <div>内容一</div>\n  </el-carousel-item>\n  <el-carousel-item>\n    <div>内容二</div>\n  </el-carousel-item>\n</el-carousel>',
      attrs: [
        textAttr('height', '高度'),
        textAttr('initial-index', '初始索引'),
        textAttr('trigger', '切换方式', {
          defaultValue: 'hover',
          options: ['hover', 'click'],
        }),
        boolAttr('autoplay', '自动播放'),
        textAttr('interval', '切换间隔'),
        textAttr('indicator-position', '指示器位置', {
          options: ['inside', 'outside', 'none'],
        }),
        textAttr('arrow', '切换箭头', {
          options: ['hover', 'always', 'never'],
        }),
        textAttr('type', '模式', { options: ['', 'card'] }),
        textAttr('direction', '方向', {
          defaultValue: 'horizontal',
          options: ['horizontal', 'vertical'],
        }),
        boolAttr('loop', '循环播放'),
        eventAttr('@change', '切换事件'),
      ],
    },
    {
      tag: 'el-carousel-item',
      label: '走马灯项',
      icon: 'i-ep:files',
      snippet: '<el-carousel-item>\n  内容\n</el-carousel-item>',
      attrs: [textAttr('name', '唯一标识'), textAttr('label', '指示器文案')],
    },
    {
      tag: 'el-collapse',
      label: '折叠面板',
      icon: 'i-ep:expand',
      snippet:
        '<el-collapse v-model="activeNames">\n  <el-collapse-item title="标题" name="1">内容</el-collapse-item>\n</el-collapse>',
      attrs: [
        textAttr('v-model', '激活项'),
        boolAttr('accordion', '手风琴模式'),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'el-collapse-item',
      label: '折叠项',
      icon: 'i-ep:arrow-down',
      snippet:
        '<el-collapse-item title="标题" name="1">内容</el-collapse-item>',
      attrs: [
        textAttr('title', '标题'),
        textAttr('name', '唯一标识'),
        boolAttr('disabled', '禁用'),
        textAttr('icon', '图标'),
      ],
    },
    {
      tag: 'el-descriptions',
      label: '描述列表',
      icon: 'i-ep:document',
      snippet:
        '<el-descriptions title="标题">\n  <el-descriptions-item label="标签">内容</el-descriptions-item>\n</el-descriptions>',
      attrs: [
        textAttr('title', '标题'),
        boolAttr('border', '带边框'),
        textAttr('column', '每行列数', { defaultValue: '3' }),
        textAttr('direction', '排列方向', {
          options: ['horizontal', 'vertical'],
        }),
        sizeAttr(),
        textAttr(':extra', '操作区'),
      ],
    },
    {
      tag: 'el-descriptions-item',
      label: '描述项',
      icon: 'i-ep:tickets',
      snippet: '<el-descriptions-item label="标签">内容</el-descriptions-item>',
      attrs: [
        textAttr('label', '标签'),
        textAttr('span', '占列数'),
        textAttr('width', '宽度'),
        textAttr('align', '内容对齐', {
          options: ['left', 'center', 'right'],
        }),
        textAttr('label-align', '标签对齐', {
          options: ['left', 'center', 'right'],
        }),
      ],
    },
    {
      tag: 'el-empty',
      label: '空状态',
      icon: 'i-ep:folder-delete',
      snippet: '<el-empty description="暂无数据" />',
      attrs: [
        textAttr('description', '描述', { defaultValue: '暂无数据' }),
        textAttr('image', '自定义图片'),
        textAttr('image-size', '图片尺寸'),
      ],
    },
    {
      tag: 'el-table',
      label: '表格',
      icon: 'i-ep:grid',
      snippet:
        '<el-table :data="rows" stripe>\n  <el-table-column prop="name" label="名称" />\n</el-table>',
      attrs: [
        textAttr(':data', '数据源'),
        boolAttr('stripe', '斑马纹'),
        boolAttr('border', '纵向边框'),
        textAttr('height', '固定高度'),
        textAttr('max-height', '最大高度'),
        sizeAttr(),
        boolAttr('show-header', '显示表头'),
        boolAttr('highlight-current-row', '高亮当前行'),
        textAttr('row-key', '行标识字段'),
        textAttr('empty-text', '空数据文案'),
        textAttr(':default-sort', '默认排序'),
        eventAttr('@row-click', '行点击'),
        eventAttr('@selection-change', '选中变化'),
      ],
    },
    {
      tag: 'el-table-column',
      label: '表格列',
      icon: 'i-ep:menu',
      snippet: '<el-table-column prop="name" label="名称" />',
      attrs: [
        textAttr('prop', '字段名'),
        textAttr('label', '列标题'),
        textAttr('width', '宽度'),
        textAttr('min-width', '最小宽度'),
        textAttr('fixed', '固定位置', { options: ['true', 'left', 'right'] }),
        textAttr('sortable', '可排序', {
          options: ['true', 'false', 'custom'],
        }),
        textAttr('align', '内容对齐', {
          options: ['left', 'center', 'right'],
        }),
        textAttr('header-align', '表头对齐', {
          options: ['left', 'center', 'right'],
        }),
        boolAttr('resizable', '可拖拽宽度'),
        boolAttr('show-overflow-tooltip', '超出提示'),
      ],
    },
    {
      tag: 'el-timeline',
      label: '时间线',
      icon: 'i-ep:timer',
      snippet:
        '<el-timeline>\n  <el-timeline-item timestamp="2024-01-01">内容</el-timeline-item>\n</el-timeline>',
      attrs: [boolAttr('reverse', '倒序')],
    },
    {
      tag: 'el-timeline-item',
      label: '时间线项',
      icon: 'i-ep:clock',
      snippet:
        '<el-timeline-item timestamp="2024-01-01">内容</el-timeline-item>',
      attrs: [
        textAttr('timestamp', '时间戳'),
        textAttr('placement', '文案位置', { options: ['top', 'bottom'] }),
        textAttr('type', '节点类型', {
          options: ['primary', 'success', 'warning', 'danger', 'info'],
        }),
        textAttr('color', '节点颜色'),
        boolAttr('hollow', '空心节点'),
        textAttr('size', '节点尺寸', {
          defaultValue: 'normal',
          options: ['normal', 'large'],
        }),
      ],
    },
    {
      tag: 'el-tree',
      label: '树',
      icon: 'i-ep:share',
      snippet: '<el-tree :data="treeData" :props="treeProps" />',
      attrs: [
        textAttr(':data', '数据源'),
        textAttr(':props', '字段映射'),
        textAttr('node-key', '节点标识字段'),
        boolAttr('show-checkbox', '显示复选框'),
        boolAttr('default-expand-all', '默认展开'),
        boolAttr('check-strictly', '父子不联动'),
        boolAttr('accordion', '手风琴模式'),
        textAttr(':filter-node-method', '过滤方法'),
        eventAttr('@node-click', '节点点击'),
        eventAttr('@check-change', '选中变化'),
      ],
    },
    {
      tag: 'el-tree-select',
      label: '树选择',
      icon: 'i-ep:arrow-down',
      snippet:
        '<el-tree-select v-model="value" :data="treeData" :props="treeProps" />',
      attrs: [
        textAttr('v-model', '选中值'),
        textAttr(':data', '数据源'),
        textAttr(':props', '字段映射'),
        textAttr('node-key', '节点标识字段'),
        boolAttr('show-checkbox', '显示复选框'),
        boolAttr('check-strictly', '父子不联动'),
        textAttr('placeholder', '占位文本'),
        boolAttr('clearable', '可清空'),
        boolAttr('filterable', '可搜索'),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'el-statistic',
      label: '统计数值',
      icon: 'i-ep:data-line',
      snippet: '<el-statistic title="累计用户" :value="1024" />',
      attrs: [
        textAttr('title', '标题'),
        textAttr('value', '数值'),
        textAttr('precision', '小数位'),
        textAttr('prefix', '前缀'),
        textAttr('suffix', '后缀'),
        textAttr(':value-style', '数值样式'),
      ],
    },
    {
      tag: 'el-calendar',
      label: '日历',
      icon: 'i-ep:calendar',
      snippet: '<el-calendar v-model="date" />',
      attrs: [textAttr('v-model', '当前日期'), textAttr('range', '自定义区间')],
    },
    {
      tag: 'el-watermark',
      label: '水印',
      icon: 'i-ep:brush',
      snippet: '<el-watermark content="Element Plus">\n  内容\n</el-watermark>',
      attrs: [
        textAttr('content', '水印文字'),
        textAttr(':font', '字体样式'),
        textAttr('image', '水印图片'),
        textAttr('opacity', '透明度'),
        textAttr('rotate', '旋转角度'),
        textAttr('gap', '间距'),
      ],
    },
    {
      tag: 'el-avatar-group',
      label: '头像组',
      icon: 'i-ep:user-filled',
      snippet:
        '<el-avatar-group>\n  <el-avatar>甲</el-avatar>\n  <el-avatar>乙</el-avatar>\n</el-avatar-group>',
      attrs: [
        sizeAttr(),
        textAttr('max-count', '最多显示'),
        textAttr('collapse-avatars', '折叠'),
        textAttr('effect', '主题', { options: ['light', 'dark'] }),
      ],
    },
    {
      tag: 'el-countdown',
      label: '倒计时',
      icon: 'i-ep:timer',
      snippet: '<el-countdown :value="Date.now() + 3600 * 1000" />',
      attrs: [
        textAttr('value', '目标时间'),
        textAttr('format', '格式', { defaultValue: 'HH:mm:ss' }),
        textAttr('prefix', '前缀'),
        textAttr('title', '标题'),
        eventAttr('@finish', '结束事件'),
      ],
    },
    {
      tag: 'el-table-v2',
      label: '虚拟表格',
      icon: 'i-ep:grid',
      snippet:
        '<el-table-v2 :columns="columns" :data="rows" :width="700" :height="400" />',
      attrs: [
        textAttr('columns', '列配置'),
        textAttr('data', '数据源'),
        textAttr('width', '宽度'),
        textAttr('height', '高度'),
        boolAttr('fixed', '固定表头'),
      ],
    },
    {
      tag: 'el-tree-v2',
      label: '虚拟树',
      icon: 'i-ep:share',
      snippet: '<el-tree-v2 :data="data" :props="props" :height="300" />',
      attrs: [
        textAttr('data', '数据源'),
        textAttr('props', '字段映射'),
        textAttr('height', '高度'),
        boolAttr('default-expand-all', '默认展开全部'),
      ],
    },
    {
      tag: 'el-image-viewer',
      label: '图片查看器',
      icon: 'i-ep:picture',
      snippet: '<el-image-viewer :url-list="["/demo.png"]" @close="closed" />',
      attrs: [
        textAttr('url-list', '图片地址'),
        textAttr('initial-index', '初始序号'),
        boolAttr('hide-on-click-modal', '点遮罩关闭'),
        eventAttr('@close', '关闭事件'),
      ],
    },
  ];
}
