<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiAgentApi } from '#/api/ai1/agent';

import { computed, onMounted, ref, watch } from 'vue';

import { DocAlert, Page, useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { ElAvatar, ElEmpty, ElInput } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAgentSimpleList } from '#/api/ai1/agent';
import SessionMemoryDrawer from '#/views/ai1/session/components/memory-drawer.vue';

/** 我的记忆 */
defineOptions({ name: 'AiMemoryMy' });

const loading = ref(false); // 加载中
const keyword = ref(''); // Agent 筛选关键词
const agents = ref<AiAgentApi.Agent[]>([]); // 已开启记忆的可用 Agent

const [MemoryDrawer, memoryDrawerApi] = useVbenDrawer({
  connectedComponent: SessionMemoryDrawer,
});

const filteredAgents = computed(() => {
  const search = keyword.value.trim().toLowerCase();
  return agents.value.filter((agent) =>
    agent.name.toLowerCase().includes(search),
  );
});

/** 打开个人记忆编辑 */
function openMemory(agent: AiAgentApi.Agent) {
  if (!agent.id) {
    return;
  }
  memoryDrawerApi.setData({ agentId: agent.id }).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: [
      {
        field: 'name',
        title: 'Agent',
        minWidth: 180,
        align: 'left',
        slots: { default: 'agent' },
      },
      {
        field: 'description',
        title: '简介',
        minWidth: 240,
        align: 'left',
        showOverflow: 'tooltip',
      },
      {
        title: '操作',
        width: 110,
        fixed: 'right',
        slots: { default: 'actions' },
      },
    ],
    height: 'auto',
    keepSource: true,
    pagerConfig: {
      enabled: false,
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: false,
      search: false,
    },
  } as VxeTableGridOptions<AiAgentApi.Agent>,
});

watch(filteredAgents, (list) => {
  gridApi.grid?.reloadData(list);
});

/** 加载可用 Agent */
async function loadAgents() {
  loading.value = true;
  gridApi.setLoading(true);
  try {
    const agentList = await getAgentSimpleList();
    agents.value = agentList.filter((agent) => agent.memoryEnabled);
    await gridApi.grid?.reloadData(filteredAgents.value);
  } finally {
    loading.value = false;
    gridApi.setLoading(false);
  }
}

onMounted(() => {
  loadAgents();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Memory 记忆" url="https://doc.iocoder.cn/ai/memory/" />
    </template>
    <MemoryDrawer />
    <Grid table-title="我的记忆">
      <template #toolbar-tools>
        <ElInput
          v-model="keyword"
          clearable
          placeholder="搜索 Agent"
          class="!w-[240px]"
        >
          <template #prefix>
            <IconifyIcon
              icon="lucide:search"
              class="size-4 text-muted-foreground"
            />
          </template>
        </ElInput>
      </template>
      <template #agent="{ row }">
        <div class="flex items-center gap-2">
          <ElAvatar :size="28" :src="row.avatar || undefined" class="shrink-0">
            {{ row.name?.slice(0, 1) }}
          </ElAvatar>
          <span class="truncate">{{ row.name }}</span>
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑记忆',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              onClick: () => openMemory(row),
            },
          ]"
        />
      </template>
      <template #empty>
        <ElEmpty description="暂无可编辑记忆的 Agent" />
      </template>
    </Grid>
  </Page>
</template>
