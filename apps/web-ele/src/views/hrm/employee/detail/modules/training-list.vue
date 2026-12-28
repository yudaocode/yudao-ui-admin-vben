<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmEmployeeTrainingExperienceRespVO } from '#/api/hrm/employee/training-experience';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteEmployeeTrainingExperience,
  getEmployeeTrainingExperienceList,
} from '#/api/hrm/employee/training-experience';
import { $t } from '#/locales';

import { useTrainingGridColumns } from '../data';
import Form from './training-form.vue';

defineOptions({ name: 'HrmEmployeeTrainingList' });

const props = defineProps<{ employeeId: number }>();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 新增或编辑培训经历 */
function handleForm(row?: HrmEmployeeTrainingExperienceRespVO) {
  formModalApi.setData({ employeeId: props.employeeId, row }).open();
}

/** 删除培训经历 */
async function handleDelete(row: HrmEmployeeTrainingExperienceRespVO) {
  if (!row.id) {
    return;
  }
  await deleteEmployeeTrainingExperience(row.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess'));
  await gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useTrainingGridColumns(),
    minHeight: 200,
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: () => getEmployeeTrainingExperienceList(props.employeeId),
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true },
  } as VxeTableGridOptions<HrmEmployeeTrainingExperienceRespVO>,
});
</script>

<template>
  <div class="w-full">
    <Grid table-title="培训经历列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:employee:update'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:employee:update'],
              onClick: () => handleForm(row),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:employee:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm'),
                confirm: () => handleDelete(row),
              },
            },
          ]"
        />
      </template>
    </Grid>
    <FormModal @success="gridApi.query" />
  </div>
</template>
