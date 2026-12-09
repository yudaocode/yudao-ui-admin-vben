<script lang="ts" setup>
import type { VxeTableInstance } from '#/adapter/vxe-table';
import type { Demo03Course } from '#/api/infra/demo/demo03/normal';

import { ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Button, Input, message } from 'ant-design-vue';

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
async function handleAdd() {
  await tableRef.value?.insertAt({} as Demo03Course, -1);
}

/** 移除学生课程 */
async function handleRemove(row: Demo03Course) {
  await tableRef.value?.remove(row);
}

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
      message.error(`第 ${index + 1} 行：课程名称和分数不能为空`);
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
        <Input v-model:value="row.name" />
      </template>
    </VxeColumn>
    <VxeColumn field="score" title="分数" align="center">
      <template #default="{ row }">
        <Input v-model:value="row.score" />
      </template>
    </VxeColumn>
    <VxeColumn field="operation" title="操作" align="center">
      <template #default="{ row }">
        <Button
          size="small"
          type="link"
          danger
          @click="handleRemove(row)"
          v-access:code="['infra:demo03-student:delete']"
        >
          {{ $t('ui.actionTitle.delete') }}
        </Button>
      </template>
    </VxeColumn>
  </VxeTable>
  <div class="mt-4 flex justify-center">
    <Button
      type="primary"
      ghost
      @click="handleAdd"
      v-access:code="['infra:demo03-student:create']"
    >
      <IconifyIcon icon="lucide:plus" />
      {{ $t('ui.actionTitle.create', ['学生课程']) }}
    </Button>
  </div>
</template>
