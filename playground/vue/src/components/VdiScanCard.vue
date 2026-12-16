<template>
  <div
    class="vdi-scan-card"
    :class="{ bordered, hoverable }"
    @change="$emit('change')"
  >
    <h3>{{ title }}</h3>
    <div class="vdi-scan-card-body"><slot /></div>
  </div>
</template>

<script setup>
/**
 * 该组件用于渲染客户信息卡片（componentScan 扫描样例）
 * @vdiImports import VdiScanCard from './VdiScanCard.vue';
 * @vdiIcon i-ant-design:credit-card-outlined
 * @vdiTag VdiScanCard
 * @vdiLabel 客户信息卡片
 * @vdiGroup 定制物料
 * @vdiParan text('title', '标题', { defaultValue: '标题' })
 * @vdiParan bool('bordered', '边框', 'true')
 * @vdiParan bool('hoverable', '悬浮效果')
 * @vdiParan text('size', '尺寸', { options: ['default', 'small'] })
 * @vdiParan event('@change', '值变化时触发')
 * @vdiSnippet \
 * <VdiScanCard title="客户信息"> \
 *      <p>客户... xxxxxxxxxxxxxxxxxx</p>
 * </VdiScanCard>
 */
defineProps({
  title: { type: String, default: undefined },
  bordered: { type: Boolean, default: false },
  hoverable: { type: Boolean, default: false },
  size: { type: String, default: undefined },
});
defineEmits(['change']);
</script>

<style scoped>
.vdi-scan-card {
  padding: 12px 16px;
  background: #fafafa;
}
.vdi-scan-card.bordered {
  border: 1px solid #e6e6e6;
}
.vdi-scan-card h3 {
  margin: 0 0 8px;
  font-size: 15px;
}
</style>
