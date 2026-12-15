<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSandboxInstanceRespVO } from '#/api/ai1/sandbox/instance';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { ElTag } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSandboxConfigSimpleList } from '#/api/ai1/sandbox';
import { getSandboxInstancePage } from '#/api/ai1/sandbox/instance';

import { useGridColumns, useGridFormSchema } from './data';

/** AI 沙箱实例：已回收的实例仍可查 */
defineOptions({ name: 'AiSandboxInstanceList' });

const props = defineProps<{
  sandboxConfigId?: number; // 预填的沙箱配置：从配置列表「查看容器」进入时带入
}>();

const router = useRouter();

const configNames = ref<Record<number, string>>({}); // 沙箱配置编号 → 名称，含已停用
let configLoading = false; // 配置名称加载中或已加载

/** 加载沙箱配置名称：不阻塞实例列表（先显示配置编号，到达后回显），失败时下次查询重试 */
function loadConfigNames() {
  if (configLoading) {
    return;
  }
  configLoading = true;
  getSandboxConfigSimpleList()
    .then((list) => {
      configNames.value = Object.fromEntries(
        list.map((item) => [item.id!, item.name]),
      );
    })
    .catch(() => {
      configLoading = false;
    });
}

/** 沙箱配置名称：已删除时显示编号 */
function getConfigName(id: number) {
  return configNames.value[id] || `配置#${id}`;
}

/** 查看会话：在会话管理中按配置与实例筛选 */
function handleOpenSession(row: AiSandboxInstanceRespVO) {
  router.push({
    name: 'AiSessionManager',
    query: {
      sandboxConfigId: String(row.sandboxConfigId),
      sandboxInstanceId: String(row.id),
    },
  });
}

const [Grid] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(props.sandboxConfigId),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          loadConfigNames();
          return await getSandboxInstancePage({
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
  } as VxeTableGridOptions<AiSandboxInstanceRespVO>,
});
</script>

<template>
  <div class="h-full">
    <Grid table-title="沙箱实例列表">
      <template #sandboxConfig="{ row }">
        {{ getConfigName(row.sandboxConfigId) }}
      </template>
      <template #shared="{ row }">
        <ElTag :type="row.shared ? 'warning' : 'info'">
          {{ row.shared ? '共享' : '独立' }}
        </ElTag>
      </template>
      <template #sessions="{ row }">
        <template v-if="row.sessions?.length">
          <div
            v-for="session in row.sessions"
            :key="session.id"
            class="truncate"
          >
            {{ session.title || `会话#${session.id}` }}
          </div>
        </template>
        <span v-else>-</span>
      </template>
      <template #workspacePath="{ row }">
        <span v-if="row.workspacePath">{{ row.workspacePath }}</span>
        <span v-else class="text-muted-foreground">已清理</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '查看会话',
              type: 'primary',
              link: true,
              auth: ['ai1:session:query'],
              disabled: !row.sessions?.length,
              onClick: handleOpenSession.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
