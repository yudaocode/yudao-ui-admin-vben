<!-- 敏感词配置列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSensitiveWordConfigRespVO } from '#/api/ai/safety';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteSensitiveWordConfig,
  getSensitiveWordConfigPage,
  updateSensitiveWordConfigStatus,
} from '#/api/ai/safety';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

/** AI 内容安全：管理员维护敏感词配置，Agent 开启敏感词过滤后选用 */
defineOptions({ name: 'AiSafety' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑敏感词配置 */
function handleForm(row?: AiSensitiveWordConfigRespVO) {
  formModalApi.setData(row ? { id: row.id } : null).open();
}

/** 删除敏感词配置：仍被 Agent 选用时由后端拒绝 */
async function handleDelete(row: AiSensitiveWordConfigRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteSensitiveWordConfig(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤 */
async function handleStatusChange(
  newStatus: number,
  row: AiSensitiveWordConfigRespVO,
): Promise<boolean | undefined> {
  const enable = newStatus === CommonStatusEnum.ENABLE;
  try {
    await confirm(
      enable
        ? `确认要开启敏感词配置【${row.name}】吗？`
        : `确认要停用敏感词配置【${row.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤，重新开启即恢复。`,
    );
  } catch {
    return false;
  }
  await updateSensitiveWordConfigStatus(row.id!, newStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
  return true;
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(handleStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getSensitiveWordConfigPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          }),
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
  } as VxeTableGridOptions<AiSensitiveWordConfigRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 内容安全" url="https://doc.iocoder.cn/ai/safety/" />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid table-title="敏感词配置列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['敏感词配置']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai1:sensitive-word-config:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #name="{ row }">
        <div class="truncate">{{ row.name }}</div>
        <div
          v-if="row.description"
          class="truncate text-xs text-muted-foreground"
        >
          {{ row.description }}
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:sensitive-word-config:update'],
              onClick: handleForm.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:sensitive-word-config:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
