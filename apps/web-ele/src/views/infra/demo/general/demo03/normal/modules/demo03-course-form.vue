<script lang="ts" setup>
import type { VxeTableInstance } from '#/adapter/vxe-table';
import type { Demo03Course } from '#/api/infra/demo/demo03/normal';

import { h, ref } from 'vue';

import { Plus } from '@vben/icons';

import { ElButton, ElInput, ElMessage } from 'element-plus';

import { VxeColumn, VxeTable } from '#/adapter/vxe-table';
import { getDemo03CourseListByStudentId } from '#/api/infra/demo/demo03/normal';
import { $t } from '#/locales';

const list = ref<Demo03Course[]>([]); // 列表的数据
const tableRef = ref<VxeTableInstance>();
/** 加载学生课程 */
async function load(studentId: number) {
  list.value = await getDemo03CourseListByStudentId(studentId);
}

/** 添加学生课程 */
const handleAdd = async () => {
  await tableRef.value?.insertAt({} as Demo03Course, -1);
};

/** 移除学生课程 */
const handleRemove = async (row: Demo03Course) => {
  await tableRef.value?.remove(row);
};

/** 获取当前课程，新增课程不提交表格生成的临时编号 */
function getData(): Demo03Course[] {
  const table = tableRef.value;
  if (!table) {
    return [];
  }
  const { fullData } = table.getTableData();
  const inserted = new Set(table.getInsertRecords());
  return fullData.map((row) =>
    inserted.has(row) ? { ...row, id: undefined } : { ...row },
  );
}

/** 校验课程子表 */
function validate(): boolean {
  for (const [index, row] of getData().entries()) {
    if (
      !row.name?.trim() ||
      row.score === null ||
      row.score === undefined ||
      String(row.score).trim() === ''
    ) {
      ElMessage.error(`第 ${index + 1} 行：课程名称和分数不能为空`);
      return false;
    }
  }
  return true;
}

defineExpose({ getData, load, validate });
</script>

<template>
  <VxeTable ref="tableRef" :data="list" show-overflow class="mx-4">
    <VxeColumn field="name" title="名字" align="center">
      <template #default="{ row }">
        <ElInput v-model="row.name" />
      </template>
    </VxeColumn>
    <VxeColumn field="score" title="分数" align="center">
      <template #default="{ row }">
        <ElInput v-model="row.score" />
      </template>
    </VxeColumn>
    <VxeColumn field="operation" title="操作" align="center">
      <template #default="{ row }">
        <ElButton
          size="small"
          type="danger"
          link
          @click="handleRemove(row)"
          v-access:code="['infra:demo03-student:delete']"
        >
          {{ $t('ui.actionTitle.delete') }}
        </ElButton>
      </template>
    </VxeColumn>
  </VxeTable>
  <div class="mt-4 flex justify-center">
    <ElButton
      :icon="h(Plus)"
      type="primary"
      plain
      @click="handleAdd"
      v-access:code="['infra:demo03-student:create']"
    >
      {{ $t('ui.actionTitle.create', ['学生课程']) }}
    </ElButton>
  </div>
</template>
