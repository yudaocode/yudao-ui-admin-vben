<!-- 币别列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { FmsCurrencyRespVO } from '#/api/fms/config/currency';

import { computed, watch } from 'vue';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteCurrency, getCurrencyList } from '#/api/fms/config/currency';
import { $t } from '#/locales';
import { useFmsStore } from '#/views/fms/store/fms';

import { useGridColumns } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'FmsCurrency' });

const fmsStore = useFmsStore();

const accountSetId = computed(() => fmsStore.getAccountSetId);

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

watch(accountSetId, () => gridApi.query());

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑币别 */
function handleForm(row?: FmsCurrencyRespVO) {
  if (!accountSetId.value) {
    return;
  }
  formModalApi.setData({ ...row, accountSetId: accountSetId.value }).open();
}

/** 删除币别 */
async function handleDelete(row: FmsCurrencyRespVO) {
  if (!accountSetId.value) {
    return;
  }
  try {
    await confirm(`是否确认删除币别“${row.name}”？`);
  } catch {
    return;
  }
  await deleteCurrency(accountSetId.value, row.id!);
  ElMessage.success($t('ui.actionMessage.deleteSuccess'));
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
          if (!accountSetId.value) {
            return {
              list: [],
              total: 0,
            };
          }
          const list = await getCurrencyList(accountSetId.value);
          return {
            list,
            total: list.length,
          };
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
    },
  } as VxeTableGridOptions<FmsCurrencyRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【设置】币别、科目、辅助核算、初始余额"
        url="https://doc.iocoder.cn/fms/config/accounting/"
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
              auth: ['fms:config:currency:create'],
              ifShow: fmsStore.isAccountSetWritable,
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
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['fms:config:currency:update'],
              ifShow: fmsStore.isAccountSetWritable,
              onClick: () => handleForm(row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['fms:config:currency:delete'],
              ifShow: fmsStore.isAccountSetWritable && !row.standard,
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
