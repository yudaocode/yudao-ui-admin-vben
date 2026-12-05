<!-- 大屏表格组件的分页（运行时 widgetTable.vue 给出页码、条数，翻页取数由它处理）：文字、按钮颜色跟随表体文字颜色 -->
<script lang="ts" setup>
import { computed } from 'vue';

import { ElPagination } from 'element-plus';

defineOptions({ name: 'AjTablePaginationView' });

const props = defineProps({
  color: { type: String, default: undefined },
  currentPage: { type: Number, required: true },
  pageSize: { type: Number, required: true },
  total: { type: Number, required: true },
});
const emit = defineEmits<{ currentChange: [page: number] }>();

// 颜色变量定义在 .el-pagination 自身上，覆盖值要写在同一元素上
const pagerStyle = computed(() => ({
  '--el-pagination-bg-color': 'transparent',
  '--el-pagination-button-bg-color': 'transparent',
  '--el-pagination-button-disabled-bg-color': 'transparent',
  '--el-pagination-text-color': props.color,
  '--el-pagination-button-color': props.color,
  '--el-pagination-button-disabled-color': props.color,
}));
</script>

<template>
  <ElPagination
    :style="pagerStyle"
    size="small"
    layout="total, prev, pager, next"
    :current-page="currentPage"
    :page-size="pageSize"
    :pager-count="5"
    :total="total"
    @current-change="(page: number) => emit('currentChange', page)"
  />
</template>
