<!-- 大屏表格组件的分页（运行时 widgetTable.vue 给出页码、条数，翻页取数由它处理）：文字、按钮颜色跟随表体文字颜色 -->
<script lang="ts" setup>
import { computed } from 'vue';

import { Pagination } from 'ant-design-vue';

defineOptions({ name: 'AjTablePaginationView' });

const props = defineProps({
  color: { type: String, default: undefined },
  currentPage: { type: Number, required: true },
  pageSize: { type: Number, required: true },
  total: { type: Number, required: true },
});
const emit = defineEmits<{ currentChange: [page: number] }>();

/** 颜色写成变量，由下面的样式用到总数、页码、翻页按钮上；未配置时用组件库默认色 */
const pagerStyle = computed(() =>
  props.color ? { '--aj-pager-color': props.color } : {},
);
const showTotal = (total: number) => `共 ${total} 条`;
</script>

<template>
  <Pagination
    class="table-pagination"
    :style="pagerStyle"
    size="small"
    show-less-items
    :show-size-changer="false"
    :show-total="showTotal"
    :current="currentPage"
    :page-size="pageSize"
    :total="total"
    @change="(page: number) => emit('currentChange', page)"
  />
</template>

<style scoped lang="scss">
.table-pagination {
  color: var(--aj-pager-color, inherit);

  :deep(.ant-pagination-item),
  :deep(.ant-pagination-prev .ant-pagination-item-link),
  :deep(.ant-pagination-next .ant-pagination-item-link) {
    background: transparent;
  }

  :deep(.ant-pagination-item:not(.ant-pagination-item-active) a),
  :deep(.ant-pagination-item-link),
  :deep(.ant-pagination-item-ellipsis) {
    color: var(--aj-pager-color, inherit) !important;
  }
}
</style>
