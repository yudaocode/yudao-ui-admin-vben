<!-- Hook 列表页：内置 Hook 的开启、停用，自定义 Hook 的增删改查 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiHookRespVO } from '#/api/ai/hook';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { AiScriptTypeEnum, CommonStatusEnum } from '@vben/constants';

import { ElAlert, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteHook, getHookPage, updateHookStatus } from '#/api/ai/hook';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

/** AI Hook 管理：开启、停用 Hook，维护自定义 Hook；Agent 表单选用已开启的 Hook */
defineOptions({ name: 'AiHook' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑 Hook */
function handleForm(row?: AiHookRespVO) {
  formModalApi.setData(row ? { id: row.id } : null).open();
}

/** 删除 Hook：仍被 Agent 选用时由后端拒绝 */
async function handleDelete(row: AiHookRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteHook(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再执行 */
async function handleStatusChange(
  newStatus: number,
  row: AiHookRespVO,
): Promise<boolean | undefined> {
  const enable = newStatus === CommonStatusEnum.ENABLE;
  try {
    await confirm(
      enable
        ? `确认要开启 Hook【${row.name}】吗？`
        : `确认要停用 Hook【${row.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再执行，重新开启即恢复。`,
    );
  } catch {
    return false;
  }
  await updateHookStatus(row.id!, newStatus);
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
          getHookPage({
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
  } as VxeTableGridOptions<AiHookRespVO>,
});
</script>

<template>
  <Page auto-content-height content-class="flex flex-col overflow-hidden">
    <template #doc>
      <DocAlert title="Agent Hook" url="https://doc.iocoder.cn/ai/hook/" />
    </template>
    <FormModal @success="handleRefresh" />
    <ElAlert
      class="mb-2 shrink-0"
      type="info"
      :closable="false"
      show-icon
      title="Hook 在 Agent 每条回复的模型执行前后、每次工具执行前后被调用。内置 Hook 是 Spring Bean，只能开启、停用；自定义 Hook 是与后端同进程执行的 Groovy 脚本，需要平台开启 groovy-enabled。"
    />
    <Grid class="min-h-0 flex-1" table-title="Hook 列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['Hook']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai1:hook:create'],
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
      <template #className="{ row }">
        <span
          v-if="row.type === AiScriptTypeEnum.BEAN"
          class="font-mono text-xs"
        >
          {{ row.className }}
        </span>
        <span v-else>Groovy 脚本</span>
      </template>
      <template #agentCount="{ row }">
        <span v-if="row.agentCount">被 {{ row.agentCount }} 个 Agent 使用</span>
        <span v-else class="text-muted-foreground">未使用</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          v-if="row.type === AiScriptTypeEnum.GROOVY"
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:hook:update'],
              onClick: handleForm.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:hook:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
        <span v-else class="text-muted-foreground">
          {{ row.type === AiScriptTypeEnum.BEAN ? '内置只读' : '-' }}
        </span>
      </template>
    </Grid>
  </Page>
</template>
