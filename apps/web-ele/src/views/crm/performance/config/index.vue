<!-- 业绩目标列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmPerformanceConfigRespVO } from '#/api/crm/performance/config';

import { Page, useVbenModal } from '@vben/common-ui';
import { PerformanceConfigObjectTypeEnum } from '@vben/constants';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deletePerformanceConfig,
  getPerformanceConfigPage,
} from '#/api/crm/performance/config';
import { $t } from '#/locales';

import {
  getBizTypeLabel,
  getObjectTypeLabel,
  useGridColumns,
  useGridFormSchema,
} from './data';
import Form from './modules/form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑业绩目标 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除业绩目标 */
async function handleDelete(row: CrmPerformanceConfigRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', ['业绩目标']),
  });
  try {
    // 发起删除
    await deletePerformanceConfig(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', ['业绩目标']));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          let objectId: number | undefined;
          if (formValues.objectType === PerformanceConfigObjectTypeEnum.DEPT) {
            objectId = formValues.deptObjectId;
          }
          if (formValues.objectType === PerformanceConfigObjectTypeEnum.USER) {
            objectId = formValues.userObjectId;
          }
          return await getPerformanceConfigPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            deptObjectId: undefined,
            objectId,
            userObjectId: undefined,
            year: formValues.year ? Number(formValues.year) : undefined,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<CrmPerformanceConfigRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="业绩目标设置">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['业绩目标']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['crm:performance-config:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #objectType="{ row }">
        {{ getObjectTypeLabel(row.objectType) }}
      </template>
      <template #bizType="{ row }">
        {{ getBizTypeLabel(row.bizType) }}
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['crm:performance-config:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['crm:performance-config:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', ['业绩目标']),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Page>
</template>
