import type { ComponentItem } from '@vdi/shared';
import {
  boolAttr,
  disabledAttr,
  eventAttr,
  modelAttr,
  sizeAttr,
  textAttr,
} from '../attrs';

const slides = [1, 2, 3, 4]
  .map(
    (n) => `
              <div>
                <h3 style="color:#fff; text-align:center;background:#364d79;height:160px;margin:0;line-height:160px">
                  ${n}
                </h3>
              </div>`,
  )
  .join('');
const carouselSnippet = `
            <a-carousel autoplay>${slides}
            </a-carousel>
            `;

export function display(): ComponentItem[] {
  return [
    {
      tag: 'a-card',
      label: '卡片',
      icon: 'i-ant-design:credit-card-outlined',
      snippet: '<a-card title="标题"><p>内容</p></a-card>',
      attrs: [
        textAttr('title', '标题', { defaultValue: '标题' }),
        boolAttr('bordered', '边框', 'true'),
        boolAttr('hoverable', '悬浮效果'),
        textAttr('size', '尺寸', {
          options: ['default', 'small'],
        }),
      ],
    },
    {
      tag: 'a-avatar',
      label: '头像',
      icon: 'i-ant-design:user-outlined',
      snippet: '<a-avatar src="https://example.com/avatar.png" />',
      attrs: [
        textAttr('size', '尺寸', {
          options: ['large', 'default', 'small'],
        }),
        textAttr('shape', '形状', {
          options: ['circle', 'square'],
        }),
        textAttr('src', '图片地址'),
        textAttr('icon', '图标'),
      ],
    },
    {
      tag: 'a-badge',
      label: '徽标',
      icon: 'i-ant-design:badge-outlined',
      snippet: '<a-badge count="9"><a-button>消息</a-button></a-badge>',
      attrs: [
        textAttr('count', '数量'),
        boolAttr('dot', '圆点'),
        textAttr('status', '状态', {
          options: ['success', 'processing', 'default', 'error', 'warning'],
        }),
        textAttr('color', '颜色'),
        textAttr('overflow-count', '溢出计数'),
      ],
    },
    {
      tag: 'a-calendar',
      label: '日历',
      icon: 'i-ant-design:calendar-outlined',
      snippet: '<a-calendar />',
      attrs: [
        textAttr(':value', '当前日期'),
        textAttr('mode', '模式', {
          options: ['month', 'year'],
        }),
        eventAttr('@change', '日期变化'),
        eventAttr('@select', '选择日期'),
      ],
    },
    {
      tag: 'a-carousel',
      label: '走马灯',
      icon: 'i-ant-design:picture-outlined',
      snippet: carouselSnippet,
      attrs: [
        boolAttr('autoplay', '自动切换'),
        boolAttr('dots', '显示指示点', 'true'),
        textAttr('effect', '效果', {
          options: ['scrollx', 'fade'],
        }),
        eventAttr('@change', '切换事件'),
        eventAttr('@after-change', '切换后事件'),
      ],
    },
    {
      tag: 'a-collapse',
      label: '折叠面板',
      icon: 'i-ant-design:folder-open-outlined',
      snippet:
        '<a-collapse><a-collapse-panel key="1" header="标题">内容</a-collapse-panel></a-collapse>',
      attrs: [
        boolAttr('accordion', '手风琴'),
        boolAttr('bordered', '边框', 'true'),
        boolAttr('ghost', '透明'),
        modelAttr('v-model:active-key'),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'a-descriptions',
      label: '描述列表',
      icon: 'i-ant-design:profile-outlined',
      snippet: '<a-descriptions title="标题" :column="2" />',
      attrs: [
        textAttr('title', '标题'),
        boolAttr('bordered', '边框'),
        textAttr('column', '列数'),
        textAttr('size', '尺寸', {
          options: ['default', 'middle', 'small'],
        }),
        textAttr('layout', '布局', {
          options: ['horizontal', 'vertical'],
        }),
      ],
    },
    {
      tag: 'a-empty',
      label: '空状态',
      icon: 'i-ant-design:inbox-outlined',
      snippet: '<a-empty description="暂无数据" />',
      attrs: [
        textAttr('description', '描述文字'),
        textAttr('image', '图片地址'),
      ],
    },
    {
      tag: 'a-image',
      label: '图片',
      icon: 'i-ant-design:file-image-outlined',
      snippet: '<a-image src="https://example.com/image.png" />',
      attrs: [
        textAttr('src', '图片地址'),
        textAttr('width', '宽度'),
        textAttr('height', '高度'),
        boolAttr('preview', '预览', 'true'),
        textAttr('fallback', '失败占位图'),
      ],
    },
    {
      tag: 'a-popover',
      label: '气泡卡片',
      icon: 'i-ant-design:message-outlined',
      snippet:
        '<a-popover title="标题" content="内容"><a-button>触发</a-button></a-popover>',
      attrs: [
        textAttr('title', '标题'),
        textAttr('trigger', '触发方式', {
          options: ['click', 'hover', 'focus'],
        }),
        textAttr('placement', '弹出位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        eventAttr('@visible-change', '显示状态变化'),
      ],
    },
    {
      tag: 'a-segmented',
      label: '分段控制器',
      icon: 'i-ant-design:control-outlined',
      snippet: "<a-segmented :options=\"['日', '周', '月']\" />",
      attrs: [
        modelAttr('v-model:value'),
        disabledAttr(),
        boolAttr('block', '宽度撑满'),
        sizeAttr(),
        eventAttr('@change', '变化事件'),
      ],
    },
    {
      tag: 'a-statistic',
      label: '统计数值',
      icon: 'i-ant-design:number-outlined',
      snippet: '<a-statistic title="标题" :value="1000" />',
      attrs: [
        textAttr('title', '标题'),
        textAttr('value', '数值'),
        textAttr('precision', '小数位数'),
        textAttr('suffix', '后缀'),
        textAttr('prefix', '前缀'),
      ],
    },
    {
      tag: 'a-table',
      label: '表格',
      icon: 'i-ant-design:table-outlined',
      snippet: '<a-table :columns="[]" :data-source="[]" row-key="id" />',
      attrs: [
        textAttr(':columns', '列配置'),
        textAttr(':data-source', '数据源'),
        textAttr('row-key', '行 key'),
        boolAttr('bordered', '边框'),
        textAttr('size', '尺寸', {
          options: ['default', 'middle', 'small'],
        }),
        eventAttr('@change', '分页/排序变化'),
      ],
    },
    {
      tag: 'a-timeline',
      label: '时间线',
      icon: 'i-ant-design:history-outlined',
      snippet:
        '<a-timeline><a-timeline-item>步骤</a-timeline-item></a-timeline>',
      attrs: [
        textAttr('mode', '模式', {
          options: ['left', 'alternate', 'right'],
        }),
        boolAttr('pending', '最后一项'),
        boolAttr('reverse', '倒序'),
      ],
    },
    {
      tag: 'a-tooltip',
      label: '文字提示',
      icon: 'i-ant-design:info-circle-outlined',
      snippet: '<a-tooltip title="提示"><span>文字</span></a-tooltip>',
      attrs: [
        textAttr('title', '提示文字'),
        textAttr('trigger', '触发方式', {
          options: ['click', 'hover', 'focus'],
        }),
        textAttr('placement', '弹出位置', {
          options: ['top', 'bottom', 'left', 'right'],
        }),
        textAttr('color', '颜色'),
      ],
    },
    {
      tag: 'a-tree',
      label: '树形',
      icon: 'i-ant-design:tree-outlined',
      snippet: '<a-tree :tree-data="[]" />',
      attrs: [
        textAttr(':tree-data', '树数据'),
        boolAttr('checkable', '可勾选'),
        boolAttr('selectable', '可选中'),
        boolAttr('default-expand-all', '默认展开全部'),
        eventAttr('@select', '选中事件'),
        eventAttr('@check', '勾选事件'),
      ],
    },
    {
      tag: 'a-qrcode',
      label: '二维码',
      icon: 'i-ant-design:qrcode-outlined',
      snippet: '<a-qrcode value="https://example.com" />',
      attrs: [
        textAttr('value', '二维码内容'),
        textAttr('size', '尺寸'),
        textAttr('color', '前景色'),
        textAttr('background-color', '背景色'),
      ],
    },
    {
      tag: 'a-watermark',
      label: '水印',
      icon: 'i-ant-design:watermark-outlined',
      snippet:
        '<a-watermark content="水印"><div style="height:200px" /></a-watermark>',
      attrs: [
        textAttr('content', '水印内容'),
        textAttr('gap', '间距'),
        textAttr('offset', '偏移'),
        textAttr('rotate', '旋转角度'),
      ],
    },
    {
      tag: 'a-listy',
      label: '虚拟列表',
      icon: 'i-ant-design:unordered-list-outlined',
      snippet:
        '<a-listy :height="300" :items="items" :item-render="(item) => item.label" />',
      attrs: [
        textAttr('height', '高度'),
        textAttr('items', '数据源'),
        textAttr('item-render', '自定义渲染'),
        textAttr('row-key', '行键'),
        boolAttr('virtual', '虚拟滚动'),
      ],
    },
    {
      tag: 'a-avatar-group',
      label: '头像组',
      icon: 'i-ant-design:team-outlined',
      snippet: '<a-avatar-group>\n  <a-avatar>甲</a-avatar>\n</a-avatar-group>',
      attrs: [
        textAttr('max-count', '最多显示'),
        textAttr('max-style', '折叠样式'),
        sizeAttr(),
      ],
    },
    {
      tag: 'a-badge-ribbon',
      label: '缎带徽标',
      icon: 'i-ant-design:tags-outlined',
      snippet: '<a-badge-ribbon text="推荐"><div>内容</div></a-badge-ribbon>',
      attrs: [
        textAttr('text', '文字'),
        textAttr('color', '颜色'),
        textAttr('placement', '位置', {
          defaultValue: 'end',
          options: ['start', 'end'],
        }),
      ],
    },
  ];
}
