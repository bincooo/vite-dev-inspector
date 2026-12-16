<script setup>
import { ref } from 'vue';
import Glyph from './Glyph.vue';
import OrderDrawer from './OrderDrawer.vue';

const categories = ['全部', '基础', '表单', '展示', '反馈'];
const category = ref('全部');
const listView = ref(true);
const show = (group) => category.value === '全部' || category.value === group;

const text = ref('');
const pwd = ref('');
const selected = ref();
const checked = ref(true);
const radio = ref('a');
const lastClick = ref('');
const openD = ref(false);
const openM = ref(false);
const options = [
  { value: 'vue', label: 'Vue' },
  { value: 'antd', label: 'Ant Design Vue' },
  { value: 'inspector', label: 'Dev Inspector' },
];

function onClick(name) {
  lastClick.value = name;
}

// 保留指令、整对象绑定和事件示例，便于在属性面板检查不同写法。
const vAccess = (element, { arg, value }) => {
  element.dataset[arg] = value;
};
const gridOptions = { htmlType: 'button' };
const gridEvents = { click: () => onClick('primary') };
</script>

<template>
  <section id="components" class="antd-test" aria-labelledby="examples-title">
    <div class="examples-toolbar">
      <h2 id="examples-title" class="antd-test-title">
        组件示例
        <span>Ant Design Vue</span>
      </h2>
      <div class="example-filters" role="group" aria-label="筛选组件">
        <button
          v-for="name in categories"
          :key="name"
          type="button"
          :aria-pressed="category === name"
          @click="category = name"
        >
          {{ name }}
        </button>
      </div>
      <div class="view-controls" role="group" aria-label="切换布局">
        <button
          type="button"
          title="网格视图"
          aria-label="网格视图"
          :aria-pressed="!listView"
          @click="listView = false"
        >
          <Glyph name="grid" />
        </button>
        <button
          type="button"
          title="列表视图"
          aria-label="列表视图"
          :aria-pressed="listView"
          @click="listView = true"
        >
          <Glyph name="list" />
        </button>
      </div>
    </div>
    <div class="examples-grid" :class="{ 'list-view': listView }">
      <section v-show="show('基础')" class="example">
        <h3>
          <Glyph name="press" />
          按钮
          <span>Button</span>
        </h3>
        <div class="button-groups">
          <a-space wrap :size="10" class="sample-buttons">
            <a-button
              v-access:code="'primary'"
              v-bind="gridOptions"
              type="primary"
              v-on="gridEvents"
            >
              Primary
            </a-button>
            <a-button @click="onClick('default')">Default</a-button>
            <a-button type="dashed" @click="onClick('dashed')">Dashed</a-button>
            <a-button type="text" @click="onClick('text')">Text</a-button>
            <a-button type="link" disabled @click="onClick('link')">
              Link
            </a-button>
            <a-button danger @click="onClick('danger')">Danger</a-button>
          </a-space>
          <a-space wrap :size="10" class="sample-actions">
            <a-button @click="openM = true">
              <Glyph name="modal" />
              Open Modal
            </a-button>
            <a-button @click="openD = true">
              <Glyph name="drawer" />
              Open Drawer
            </a-button>
          </a-space>
        </div>
        <div class="example-foot event-line" aria-live="polite">
          <Glyph name="events" />
          <a-typography-text type="secondary">最后点击事件</a-typography-text>
          <output :class="{ 'has-event': lastClick }">
            {{ lastClick || '暂无' }}
          </output>
        </div>
      </section>

      <section v-show="show('表单')" class="example form-block">
        <h3>
          <Glyph name="form" />
          表单控件
          <span>Form</span>
        </h3>
        <div class="example-fields">
          <a-input v-model:value="text" placeholder="请输入文本" />
          <a-input-password v-model:value="pwd" placeholder="密码输入框" />
          <a-select
            v-model:value="selected"
            :options="options"
            placeholder="请选择选项"
          />
          <a-date-picker placeholder="请选择日期" />
        </div>
        <div class="example-foot choices">
          <a-switch v-model:checked="checked" aria-label="同步勾选" />
          <a-checkbox v-model:checked="checked">同步勾选</a-checkbox>
          <a-radio-group v-model:value="radio">
            <a-radio value="a">A</a-radio>
            <a-radio value="b">B</a-radio>
            <a-radio value="c">C</a-radio>
          </a-radio-group>
        </div>
      </section>

      <section v-show="show('基础')" class="example">
        <h3>
          <Glyph name="tag" />
          标签
          <span>Tag</span>
        </h3>
        <a-space wrap :size="10" class="sample-tags">
          <a-tag color="success">Success</a-tag>
          <a-tag color="processing">Processing</a-tag>
          <a-tag color="error">Error</a-tag>
          <a-tag color="warning">Warning</a-tag>
          <a-tag color="default">Default</a-tag>
        </a-space>
      </section>

      <section v-show="show('反馈')" class="example alerts-block">
        <h3>
          <Glyph name="bell" />
          提示信息
          <span>Alert</span>
        </h3>
        <div class="sample-alerts">
          <a-alert title="操作成功" type="success" show-icon />
          <a-alert title="提示信息" type="info" show-icon />
          <a-alert title="请注意" type="warning" show-icon />
          <a-alert title="发生错误" type="error" show-icon />
        </div>
      </section>

      <a-card v-show="show('展示')" class="example-card">
        <template #title>
          <h3>
            <Glyph name="card" />
            卡片
            <span>Card</span>
          </h3>
        </template>
        <template #extra>
          <a
            href="https://bincooo.github.io/vite-dev-inspector"
            target="_blank"
            rel="noopener noreferrer"
          >
            查看文档
            <Glyph name="external" />
          </a>
        </template>
        <p>
          开启审查模式后，可以选择这张卡片，试着修改标题、添加属性或插入子组件。
        </p>
        <a-space>
          <a-button @click="onClick('cancel')">取消</a-button>
          <a-button type="primary" @click="onClick('confirm')">确认</a-button>
        </a-space>
      </a-card>
      <section v-if="show('展示')" class="example carousel-block">
        <h3>
          <Glyph name="carousel" />
          轮播图
          <span>Carousel</span>
        </h3>
        <a-carousel autoplay>
          <div v-for="n in 4" :key="n">
            <div class="slide" :class="`slide-${n}`">0{{ n }}</div>
          </div>
        </a-carousel>
      </section>
    </div>
    <a-modal
      v-model:open="openM"
      ok-text="确认"
      cancel-text="取消"
      @ok="openM = false"
    >
      <template #title>对话框示例</template>
      <p>在审查模式下，弹窗内的元素也可以单独选中和编辑。</p>
    </a-modal>
    <OrderDrawer v-model:open="openD" />
  </section>
</template>
