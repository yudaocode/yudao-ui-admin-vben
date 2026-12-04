<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSandboxApi } from '#/api/ai1/sandbox';
import type { AiSessionApi } from '#/api/ai1/session';

import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { useAccess } from '@vben/access';
import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { parseId } from '@vben/utils';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSandboxConfigSimpleList } from '#/api/ai1/sandbox';
import { getSessionPage } from '#/api/ai1/session';

import { useGridColumns, useGridFormSchema } from './data';
import Detail from './modules/detail.vue';

/** AI 会话管理 */
defineOptions({ name: 'AiSessionManager' });

const route = useRoute(); // 路由
const { hasAccessByCodes } = useAccess();
const sandboxQueryable = hasAccessByCodes(['ai1:sandbox:query']); // 沙箱配置筛选：有沙箱查询权限时展示
const sandboxConfigList = ref<AiSandboxApi.SandboxConfig[]>([]); // 沙箱配置列表（含已停用），用于展示名称

/** 沙箱配置名称：已删除或无权查看时显示编号 */
function getSandboxConfigName(id: number) {
  return (
    sandboxConfigList.value.find((item) => item.id === id)?.name ||
    `配置#${id}`
  );
}

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: Detail,
  destroyOnClose: true,
});

/** 查看会话明细 */
function handleDetail(row: AiSessionApi.Session) {
  detailModalApi.setData(row).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(
      {
        agentId: parseId(route.query.agentId) || undefined, // 从 Agent 管理跳转时预选
        sandboxConfigId: parseId(route.query.sandboxConfigId) || undefined, // 从沙箱配置列表跳转时预填
        sandboxInstanceId: parseId(route.query.sandboxInstanceId) || undefined, // 从沙箱实例列表跳转时按实例缩小范围
      },
      sandboxQueryable,
    ),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getSessionPage({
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
  } as VxeTableGridOptions<AiSessionApi.Session>,
});

/** 页面缓存时，从沙箱配置、沙箱实例列表再次跳转：清空之前的条件，只按新的参数筛选 */
watch(
  () => [route.query.sandboxConfigId, route.query.sandboxInstanceId],
  async ([sandboxConfigId, sandboxInstanceId]) => {
    // 1. 离开本页，或跳转不带沙箱参数（如从菜单进入）时，保留当前条件
    if (
      route.name !== 'AiSessionManager' ||
      (!sandboxConfigId && !sandboxInstanceId)
    ) {
      return;
    }
    // 2. 清空之前的条件，按新的跳转参数筛选
    const { formApi } = gridApi;
    await formApi.reset();
    // reset 会恢复首次进入时的预填值，这里改按新的跳转参数
    await formApi.setFieldValue('agentId', undefined);
    await formApi.setFieldValue(
      'sandboxConfigId',
      parseId(sandboxConfigId) || undefined,
    );
    await formApi.setFieldValue(
      'sandboxInstanceId',
      parseId(sandboxInstanceId) || undefined,
    );
    // 按表单提交查询：同步最近一次提交的条件，避免沿用之前手动筛选的值
    await formApi.submit();
  },
);

/** 初始化 */
onMounted(async () => {
  if (sandboxQueryable) {
    sandboxConfigList.value = await getSandboxConfigSimpleList();
  }
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Agent 对话" url="https://doc.iocoder.cn/ai/session/" />
    </template>
    <DetailModal />
    <Grid table-title="会话列表">
      <template #sandbox="{ row }">
        <template v-if="row.sandboxConfigId">
          {{ getSandboxConfigName(row.sandboxConfigId) }}
          <span v-if="row.sandboxInstanceId" class="text-muted-foreground">
            · 实例#{{ row.sandboxInstanceId }}
          </span>
        </template>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '查看',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['ai1:session:query'],
              onClick: handleDetail.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
