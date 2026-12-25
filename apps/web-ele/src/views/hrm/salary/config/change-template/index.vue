<!-- 调薪模板列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmSalaryChangeTemplateRespVO } from '#/api/hrm/salary/config/change-template';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteSalaryChangeTemplate,
  getSalaryChangeTemplateList,
} from '#/api/hrm/salary/config/change-template';
import { $t } from '#/locales';
import { formatHrmYesNo } from '#/views/hrm/utils';

import { useGridColumns } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'HrmSalaryChangeTemplate' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑调薪模板 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除调薪模板 */
async function handleDelete(row: HrmSalaryChangeTemplateRespVO) {
  try {
    await confirm(`确认删除调薪模板"${row.name}"吗？`);
  } catch {
    return;
  }
  await deleteSalaryChangeTemplate(row.id!);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async () => {
          const list = await getSalaryChangeTemplateList();
          return {
            list,
            total: list.length,
          };
        },
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true },
  } as VxeTableGridOptions<HrmSalaryChangeTemplateRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【薪资】计薪设置、薪资档案"
        url="https://doc.iocoder.cn/hrm/salary/config/"
      />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:salary:change-template:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #defaultStatus="{ row }">
        <ElTag :color="row.defaultStatus ? 'success' : 'default'">
          {{ formatHrmYesNo(row.defaultStatus) }}
        </ElTag>
      </template>
      <template #options="{ row }">
        <ElSpace wrap>
          <ElTag
            v-for="item in row.options || []"
            :key="item.code"
            color="processing"
          >
            {{ item.name }}
          </ElTag>
        </ElSpace>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              link: true,
              auth: ['hrm:salary:change-template:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              auth: ['hrm:salary:change-template:delete'],
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
