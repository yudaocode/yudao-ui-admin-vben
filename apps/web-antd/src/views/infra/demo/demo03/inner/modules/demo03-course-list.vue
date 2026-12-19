<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { Demo03Course } from '#/api/infra/demo/demo03/inner';

import { onMounted } from 'vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getDemo03CourseListByStudentId } from '#/api/infra/demo/demo03/inner';

import { useDemo03CourseGridColumns } from '../data';

const props = defineProps<{
  studentId: number; // 学生编号（主表的关联字段）
}>();

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useDemo03CourseGridColumns(),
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
  } as VxeTableGridOptions<Demo03Course>,
});

/** 刷新子表 */
async function handleRefresh() {
  await gridApi.grid.loadData(
    await getDemo03CourseListByStudentId(props.studentId),
  );
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Grid table-title="学生课程列表" />
</template>
