<!-- 客户限制配置列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmCustomerLimitConfigRespVO } from '#/api/crm/customer/limit-config';

import { ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { LimitConfType } from '@vben/constants';

import { ElLoading, ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteCustomerLimitConfig,
  getCustomerLimitConfigPage,
} from '#/api/crm/customer/limit-config';
import { $t } from '#/locales';

import { useGridColumns } from './data';
import Form from './modules/form.vue';

const configType = ref(LimitConfType.CUSTOMER_QUANTITY_LIMIT);

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增规则 */
function handleCreate(type: LimitConfType) {
  formModalApi.setData({ type }).open();
}

/** 编辑规则 */
function handleEdit(row: CrmCustomerLimitConfigRespVO, type: LimitConfType) {
  formModalApi.setData({ id: row.id, type }).open();
}

/** 删除规则 */
async function handleDelete(row: CrmCustomerLimitConfigRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.id]),
  });
  try {
    // 发起删除
    await deleteCustomerLimitConfig(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 切换限制类型 */
function handleChangeConfigType(key: number | string) {
  configType.value = key as LimitConfType;
  gridApi.setGridOptions({
    columns: useGridColumns(configType.value),
  });
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(configType.value),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getCustomerLimitConfigPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            type: configType.value,
            ...formValues,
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
  } as VxeTableGridOptions<CrmCustomerLimitConfigRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【客户】客户管理、公海客户"
        url="https://doc.iocoder.cn/crm/customer/"
      />
      <DocAlert
        title="【通用】数据权限"
        url="https://doc.iocoder.cn/crm/permission/"
      />
    </template>

    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-actions>
        <ElTabs
          class="w-full"
          @tab-change="handleChangeConfigType"
          v-model:model-value="configType"
        >
          <ElTabPane
            label="拥有客户数限制"
            :name="LimitConfType.CUSTOMER_QUANTITY_LIMIT"
          />
          <ElTabPane
            label="锁定客户数限制"
            :name="LimitConfType.CUSTOMER_LOCK_LIMIT"
          />
        </ElTabs>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['规则']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['crm:customer-limit-config:create'],
              onClick: handleCreate.bind(null, configType),
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['crm:customer-limit-config:update'],
              onClick: handleEdit.bind(null, row, configType),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['crm:customer-limit-config:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.id]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
