<!-- 定时任务列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiAutomationRespVO } from '#/api/ai/automation';

import { ref } from 'vue';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteAutomation,
  executeAutomation,
  getAutomationPage,
  updateAutomationStatus,
} from '#/api/ai/automation';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';
import LogList from './modules/log-list.vue';

defineOptions({ name: 'AiAutomation' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [LogListModal, logListModalApi] = useVbenModal({
  connectedComponent: LogList,
  destroyOnClose: true,
});

const executingId = ref<number>(); // 正在提交「执行一次」的任务编号

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑定时任务 */
function handleForm(id?: number) {
  formModalApi.setData(id ? { id } : null).open();
}

/** 删除定时任务 */
async function handleDelete(row: AiAutomationRespVO) {
  try {
    await confirm(`是否确认删除任务【${row.name}】？执行日志会一起删除。`);
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteAutomation(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 启用、暂停定时任务 */
async function handleStatusChange(
  newStatus: number,
  row: AiAutomationRespVO,
): Promise<boolean | undefined> {
  const enable = newStatus === CommonStatusEnum.ENABLE;
  try {
    await confirm(
      enable
        ? `确认要启用任务【${row.name}】吗？启用后按 Cron 定时执行。`
        : `确认要暂停任务【${row.name}】吗？暂停后不再定时执行，仍可以手动执行一次。`,
    );
  } catch {
    return false;
  }
  await updateAutomationStatus(row.id, newStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
  return true;
}

/** 执行一次定时任务：异步执行，打开执行日志查看结果 */
async function handleExecute(row: AiAutomationRespVO) {
  if (executingId.value === row.id) {
    return;
  }
  try {
    await confirm(`确认要立即执行一次任务【${row.name}】吗？`);
  } catch {
    return;
  }
  executingId.value = row.id;
  try {
    await executeAutomation(row.id);
    ElMessage.success('已开始执行，可在执行日志中查看结果');
    handleLog(row);
    handleRefresh();
  } finally {
    executingId.value = undefined;
  }
}

/** 查看执行日志 */
function handleLog(row: AiAutomationRespVO) {
  logListModalApi.setData(row).open();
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
          getAutomationPage({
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
  } as VxeTableGridOptions<AiAutomationRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="AI 定时任务"
        url="https://doc.iocoder.cn/ai/automation/"
      />
    </template>
    <FormModal @success="handleRefresh" />
    <LogListModal />
    <Grid table-title="定时任务列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['定时任务']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai:automation:create'],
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
              auth: ['ai:automation:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai:automation:delete'],
              onClick: handleDelete.bind(null, row),
            },
          ]"
          :drop-down-actions="[
            {
              label: '执行一次',
              type: 'primary',
              link: true,
              auth: ['ai:automation:execute'],
              disabled: executingId === row.id,
              onClick: handleExecute.bind(null, row),
            },
            {
              label: '执行日志',
              type: 'primary',
              link: true,
              auth: ['ai:automation:query'],
              onClick: handleLog.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
