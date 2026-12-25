<!-- 社保方案列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmInsuranceSchemeRespVO } from '#/api/hrm/insurance/scheme';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteInsuranceScheme,
  getInsuranceSchemeList,
} from '#/api/hrm/insurance/scheme';
import { $t } from '#/locales';

import { useGridColumns } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'HrmInsuranceScheme' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑参保方案 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除参保方案 */
async function handleDelete(row: HrmInsuranceSchemeRespVO) {
  try {
    await confirm(`确认删除参保方案"${row.name}"吗？`);
  } catch {
    return;
  }
  await deleteInsuranceScheme(row.id!);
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
          const list = await getInsuranceSchemeList();
          return {
            list,
            total: list.length,
          };
        },
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true },
  } as VxeTableGridOptions<HrmInsuranceSchemeRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【社保】社保管理"
        url="https://doc.iocoder.cn/hrm/insurance/"
      />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新建参保方案',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:insurance:scheme:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              link: true,
              auth: ['hrm:insurance:scheme:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              auth: ['hrm:insurance:scheme:delete'],
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
