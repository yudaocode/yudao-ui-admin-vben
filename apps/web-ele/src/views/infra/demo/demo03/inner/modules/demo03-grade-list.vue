<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { Demo03Grade } from '#/api/infra/demo/demo03/inner';

import { onMounted } from 'vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getDemo03GradeByStudentId } from '#/api/infra/demo/demo03/inner';

import { useDemo03GradeGridColumns } from '../data';

const props = defineProps<{
  studentId: number; // 学生编号（主表的关联字段）
}>();

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useDemo03GradeGridColumns(),
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      enabled: false,
    },
    height: '600px',
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
  } as VxeTableGridOptions<Demo03Grade>,
});

/** 刷新子表 */
async function handleRefresh() {
  const data = await getDemo03GradeByStudentId(props.studentId);
  await gridApi.grid.loadData(data ? [data] : []);
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Grid table-title="学生班级列表" />
</template>
