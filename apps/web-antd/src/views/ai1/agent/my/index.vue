<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiAgentApi } from '#/api/ai1/agent';

import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { Avatar, message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteAgentMy, getAgentMyPage } from '#/api/ai1/agent';
import { $t } from '#/locales';

import DraftForm from '../modules/draft-form.vue';
import Form from '../modules/form.vue';
import { useGridColumns, useGridFormSchema } from './data';

/** Agent 配置：个人可新建、编辑、删除、对话；公开 Agent 在独立的「Agent 市场」浏览 */
defineOptions({ name: 'AiAgentConfig' });

const router = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [DraftFormModal, draftFormModalApi] = useVbenModal({
  connectedComponent: DraftForm,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 创建 Agent */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 智能创建：生成草稿后再打开新增表单 */
function handleCreateDraft() {
  draftFormModalApi.open();
}

/** 草稿生成成功：打开新增表单回填，确认后再保存 */
function handleDraftSuccess(draft: AiAgentApi.AgentDraft) {
  formModalApi.setData({ draft }).open();
}

/** 编辑 Agent */
function handleEdit(row: AiAgentApi.Agent) {
  formModalApi.setData({ id: row.id }).open();
}

/** 删除 Agent：已有会话、消息和长期记忆会保留 */
async function handleDelete(row: AiAgentApi.Agent) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    await deleteAgentMy(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 开始对话 */
function handleChat(row: AiAgentApi.Agent) {
  router.push({ name: 'AiSession', query: { agentId: String(row.id) } });
}

/** 打开 Agent 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function handleMarket() {
  router.push({ name: 'AiAgentMarket' });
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
          return await getAgentMyPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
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
  } as VxeTableGridOptions<AiAgentApi.Agent>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
      <DocAlert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
    </template>

    <FormModal @success="handleRefresh" />
    <DraftFormModal @success="handleDraftSuccess" />
    <Grid table-title="Agent 列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['Agent']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              onClick: handleCreate,
            },
            {
              label: '智能创建',
              type: 'primary',
              icon: 'lucide:wand-sparkles',
              onClick: handleCreateDraft,
            },
            {
              label: 'Agent 市场',
              type: 'default',
              icon: 'lucide:store',
              onClick: handleMarket,
            },
          ]"
        />
      </template>
      <template #avatar="{ row }">
        <Avatar :size="28" :src="row.avatar || undefined">
          <template #icon>
            <IconifyIcon
              icon="lucide:cpu"
              class="inline-block align-[-0.125em]"
            />
          </template>
        </Avatar>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '开始对话',
              type: 'link',
              icon: 'lucide:message-circle',
              disabled: row.status !== CommonStatusEnum.ENABLE,
              onClick: handleChat.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              popConfirm: {
                title: '确定删除此 Agent？已有会话、消息和长期记忆会保留。',
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
