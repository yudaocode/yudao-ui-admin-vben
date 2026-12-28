<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesProAndonConfigRespVO } from '#/api/mes/pro/andon/config';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteAndonConfig,
  getAndonConfigList,
} from '#/api/mes/pro/andon/config';
import { $t } from '#/locales';

import { useGridColumns } from '../data';
import Form from './form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    autoResize: true,
    border: true,
    columns: useGridColumns(),
    minHeight: 320,
    pagerConfig: {
      enabled: false,
    },
    rowConfig: {
      isHover: true,
      keyField: 'id',
    },
    showOverflow: true,
    toolbarConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<MesProAndonConfigRespVO>,
});

/** 刷新列表 */
async function handleRefresh() {
  gridApi.setLoading(true);
  try {
    const data = (await getAndonConfigList()) || [];
    gridApi.setGridOptions({ data });
  } finally {
    gridApi.setLoading(false);
  }
}

/** 新增或编辑安灯配置 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除安灯配置 */
async function handleDelete(row: MesProAndonConfigRespVO) {
  // 发起删除
  await deleteAndonConfig(row.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', ['安灯配置']));
  // 刷新列表
  await handleRefresh();
}

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    await handleRefresh();
  },
});

/** 供父组件打开弹窗 */
defineExpose({ open: () => modalApi.open() });
</script>

<template>
  <Modal
    :show-cancel-button="false"
    :show-confirm-button="false"
    class="w-3/5"
    title="安灯设置"
  >
    <div class="mb-3 flex items-center justify-start">
      <TableAction
        :actions="[
          {
            label: $t('ui.actionTitle.create', ['安灯配置']),
            type: 'primary',
            auth: ['mes:pro-andon-config:create'],
            onClick: () => handleForm(),
          },
        ]"
      />
    </div>
    <Grid class="w-full" table-title="安灯配置">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              auth: ['mes:pro-andon-config:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              auth: ['mes:pro-andon-config:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', ['安灯配置']),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Modal>
</template>
