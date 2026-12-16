<template>
  <a-drawer
    v-model:open="open"
    title="销售订单"
    :size="width"
    :resizable="{ onResize }"
  >
    <a-form layout="vertical">
      <a-row :gutter="16">
        <a-col :xs="24" :sm="12">
          <a-form-item label="订单编号">
            <a-input
              v-model:value="order.orderNo"
              placeholder="请输入订单编号"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="12">
          <a-form-item label="客户名称">
            <a-input
              v-model:value="order.customerName"
              placeholder="请输入客户名称"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="12">
          <a-form-item label="下单日期">
            <a-date-picker
              v-model:value="order.orderDate"
              style="width: 100%"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :sm="12">
          <a-form-item label="订单状态">
            <a-select
              v-model:value="order.status"
              :options="orderStatusOptions"
              placeholder="请选择状态"
            />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="备注">
            <a-textarea
              v-model:value="order.remark"
              placeholder="请输入备注"
              :rows="4"
            />
          </a-form-item>
        </a-col>
      </a-row>

      <a-divider style="margin: 12px 0" plain>订单明细</a-divider>

      <a-table
        :scroll="{ x: 540 }"
        :columns="detailColumns"
        :data-source="order.items"
        :pagination="false"
        size="small"
        row-key="key"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <a-input v-model:value="record.name" placeholder="商品名称" />
          </template>
          <template v-else-if="column.key === 'price'">
            <a-input-number
              v-model:value="record.price"
              :min="0"
              :precision="2"
              style="width: 100%"
            />
          </template>
          <template v-else-if="column.key === 'qty'">
            <a-input-number
              v-model:value="record.qty"
              :min="0"
              :precision="0"
              style="width: 100%"
            />
          </template>
          <template v-else-if="column.key === 'amount'">
            {{ (Number(record.price) * Number(record.qty)).toFixed(2) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button
              danger
              type="link"
              size="small"
              @click="removeItem(record.key)"
            >
              删除
            </a-button>
          </template>
        </template>
      </a-table>

      <a-button type="dashed" block style="margin-top: 16px" @click="addItem">
        + 添加明细行
      </a-button>
    </a-form>

    <template #footer>
      <div class="order-drawer-footer">
        <a-space>
          <a-button @click="open = false">取消</a-button>
          <a-button type="primary" @click="open = false">保存订单</a-button>
        </a-space>
      </div>
    </template>
  </a-drawer>
</template>

<script setup>
import { reactive, ref } from 'vue';

const open = defineModel('open', { type: Boolean, default: false });
const width = ref(600);
function onResize(w) {
  width.value = Math.max(w, 420);
}

// ---- 销售订单表单 ----
const orderStatusOptions = [
  { value: 'pending', label: '待处理' },
  { value: 'confirmed', label: '已确认' },
  { value: 'shipped', label: '已发货' },
  { value: 'done', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
];

const detailColumns = [
  { title: '商品名称', dataIndex: 'name', key: 'name' },
  { title: '单价', dataIndex: 'price', key: 'price', width: 120 },
  { title: '数量', dataIndex: 'qty', key: 'qty', width: 92 },
  { title: '金额', dataIndex: 'amount', key: 'amount', width: 90 },
  { title: '操作', dataIndex: 'action', key: 'action', width: 62 },
];

const order = reactive({
  orderNo: '',
  customerName: '',
  orderDate: undefined,
  status: 'pending',
  remark: '',
  items: [{ key: 1, name: '示例商品', price: 0, qty: 1 }],
});

function addItem() {
  order.items.push({ key: Date.now(), name: '', price: 0, qty: 1 });
}

function removeItem(key) {
  const idx = order.items.findIndex((it) => it.key === key);
  if (idx > -1) order.items.splice(idx, 1);
}
</script>

<style scoped>
.order-drawer-footer {
  padding-block: 4px;
  text-align: right;
}
/* 给开发工具的固定入口留出空间。 */
body:has(> .__vdi-gear-btn) .order-drawer-footer {
  padding-right: 54px;
}
</style>
