<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSandboxConfigRespVO } from '#/api/ai1/sandbox';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { message, Tag, Tooltip } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteSandboxConfig,
  getSandboxConfigPage,
  updateSandboxConfigStatus,
} from '#/api/ai1/sandbox';
import { getSimpleUserList } from '#/api/system/user';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

/** AI 沙箱配置：管理员登记执行后端（Docker、本机 Runner、远程 Runner），Agent 选择后在会话内执行命令、读写文件 */
defineOptions({ name: 'AiSandboxConfigList' });

const emit = defineEmits<{
  openInstance: [config: AiSandboxConfigRespVO]; // 查看容器：切到沙箱实例页签，按该配置筛选
}>();

const router = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const userMap = ref<Map<number, string>>(new Map()); // 用户编号 → 昵称

/** 用户昵称：用户已删除时显示编号 */
function getUserNickname(userId: number) {
  return userMap.value.get(userId) || `用户#${userId}`;
}

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 创建沙箱配置 */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 编辑沙箱配置 */
function handleEdit(row: AiSandboxConfigRespVO) {
  formModalApi.setData({ id: row.id }).open();
}

/** 查看容器：切到沙箱实例页签，按该配置筛选 */
function handleOpenInstance(row: AiSandboxConfigRespVO) {
  emit('openInstance', row);
}

/** 查看会话：在会话管理中预填沙箱配置 */
function handleOpenSession(row: AiSandboxConfigRespVO) {
  router.push({
    name: 'AiSessionManager',
    query: { sandboxConfigId: String(row.id) },
  });
}

/** 删除沙箱配置：仍被 Agent 绑定、或仍有未回收的容器时由后端拒绝 */
async function handleDelete(row: AiSandboxConfigRespVO) {
  await confirm(`确认要删除沙箱配置【${row.name}】吗？`);
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    await deleteSandboxConfig(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 开启、停用：停用后下拉不再显示，已绑定的 Agent 执行时不挂沙箱工具，执行结束的容器随即回收 */
async function handleStatusChange(
  newStatus: number,
  row: AiSandboxConfigRespVO,
): Promise<boolean | undefined> {
  const enable = newStatus === CommonStatusEnum.ENABLE;
  try {
    await confirm(
      enable
        ? `确认要开启沙箱配置【${row.name}】吗？`
        : `确认要停用沙箱配置【${row.name}】吗？停用后 Agent 下拉不再显示；已绑定的 Agent 执行时不挂沙箱工具，执行结束的容器随即回收，会话与文件保留，重新开启即恢复。`,
    );
  } catch {
    return false;
  }
  await updateSandboxConfigStatus(row.id!, newStatus);
  message.success($t('ui.actionMessage.operationSuccess'));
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
        query: async ({ page }, formValues) => {
          return await getSandboxConfigPage({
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
  } as VxeTableGridOptions<AiSandboxConfigRespVO>,
});

/** 初始化 */
onMounted(async () => {
  const users = await getSimpleUserList();
  userMap.value = new Map(users.map((user) => [user.id!, user.nickname]));
});
</script>

<template>
  <div class="h-full">
    <FormModal @success="handleRefresh" />
    <Grid table-title="沙箱配置列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['沙箱配置']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai1:sandbox:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #remoteHost="{ row }">
        <template v-if="row.backendConfig?.host">
          {{ row.backendConfig.username }}@{{ row.backendConfig.host }}:{{
            row.backendConfig.port
          }}
        </template>
      </template>
      <template #users="{ row }">
        <template v-if="row.userIds?.length">
          <Tag v-for="userId in row.userIds.slice(0, 2)" :key="userId">
            {{ getUserNickname(userId) }}
          </Tag>
          <Tooltip
            v-if="row.userIds.length > 2"
            :title="row.userIds.map(getUserNickname).join('、')"
          >
            <Tag>+{{ row.userIds.length - 2 }}</Tag>
          </Tooltip>
        </template>
        <span v-else class="text-warning">未授权任何用户</span>
      </template>
      <template #agents="{ row }">
        <template v-if="row.agentNames?.length">
          <Tag v-for="name in row.agentNames.slice(0, 2)" :key="name">
            {{ name }}
          </Tag>
          <Tooltip
            v-if="row.agentNames.length > 2"
            :title="row.agentNames.join('、')"
          >
            <Tag>+{{ row.agentNames.length - 2 }}</Tag>
          </Tooltip>
        </template>
      </template>
      <template #reuse="{ row }">
        <Tag :color="row.reuseEnabled ? 'warning' : 'default'">
          {{ row.reuseEnabled ? '复用' : '独立' }}
        </Tag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '查看容器',
              type: 'link',
              icon: ACTION_ICON.VIEW,
              auth: ['ai1:sandbox:query'],
              onClick: handleOpenInstance.bind(null, row),
            },
            {
              label: '查看会话',
              type: 'link',
              auth: ['ai1:session:query'],
              onClick: handleOpenSession.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:sandbox:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:sandbox:delete'],
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
