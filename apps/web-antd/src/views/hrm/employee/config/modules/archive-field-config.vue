<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmEmployeeFieldConfigRespVO } from '#/api/hrm/employee/config';

import { onMounted, ref } from 'vue';

import { message, Switch } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getEmployeeArchiveFieldConfigList,
  saveEmployeeArchiveFieldConfig,
} from '#/api/hrm/employee/config';

import { useArchiveFieldGridColumns } from '../data';

defineOptions({ name: 'HrmEmployeeArchiveFieldConfig' });

const list = ref<HrmEmployeeFieldConfigRespVO[]>([]);

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useArchiveFieldGridColumns(),
    minHeight: 240,
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'name', isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<HrmEmployeeFieldConfigRespVO>,
});

/** 加载档案字段配置 */
async function getList() {
  gridApi.setLoading(true);
  try {
    list.value = await getEmployeeArchiveFieldConfigList();
    await gridApi.grid.reloadData(list.value);
  } finally {
    gridApi.setLoading(false);
  }
}

/** 切换字段显示 */
function handleVisibleChange(field: HrmEmployeeFieldConfigRespVO) {
  if (!field.visible) {
    field.editable = false;
  }
}

/** 切换字段可编辑 */
function handleEditableChange(field: HrmEmployeeFieldConfigRespVO) {
  if (field.editable) {
    field.visible = true;
  }
}

/** 保存档案字段配置 */
async function submitForm() {
  await saveEmployeeArchiveFieldConfig({
    fields: list.value.map(({ name, visible, editable }) => ({
      name,
      visible,
      editable,
    })),
  });
  message.success('保存成功');
  await getList();
}

/** 初始化 */
onMounted(getList);

defineExpose({ submitForm });
</script>

<template>
  <Grid class="w-full">
    <template #visible="{ row }">
      <Switch
        v-model:checked="row.visible"
        :disabled="row.visibleLocked"
        @change="handleVisibleChange(row)"
      />
    </template>
    <template #editable="{ row }">
      <Switch
        v-model:checked="row.editable"
        :disabled="!row.visible || row.editableLocked"
        @change="handleEditableChange(row)"
      />
    </template>
  </Grid>
</template>
