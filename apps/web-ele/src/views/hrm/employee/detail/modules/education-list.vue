<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmEmployeeEducationExperienceRespVO } from '#/api/hrm/employee/education-experience';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteEmployeeEducationExperience,
  getEmployeeEducationExperienceList,
} from '#/api/hrm/employee/education-experience';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

import { useEducationGridColumns } from '../data';
import Form from './education-form.vue';

defineOptions({ name: 'HrmEmployeeEducationList' });

const props = defineProps<{ employeeId: number }>();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 新增或编辑教育经历 */
function handleForm(row?: HrmEmployeeEducationExperienceRespVO) {
  formModalApi.setData({ employeeId: props.employeeId, row }).open();
}

/** 删除教育经历 */
async function handleDelete(row: HrmEmployeeEducationExperienceRespVO) {
  if (!row.id) {
    return;
  }
  await deleteEmployeeEducationExperience(row.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess'));
  await gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useEducationGridColumns(),
    minHeight: 200,
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: () => getEmployeeEducationExperienceList(props.employeeId),
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true },
  } as VxeTableGridOptions<HrmEmployeeEducationExperienceRespVO>,
});
</script>

<template>
  <div class="w-full">
    <Grid table-title="教育经历列表">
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
      <template #education="{ row }">
        <DictTag
          v-if="row.education != null"
          :type="DICT_TYPE.HRM_EMPLOYEE_EDUCATION"
          :value="row.education"
        />
      </template>
      <template #firstDegree="{ row }">
        <DictTag
          :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
          :value="row.firstDegree"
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
