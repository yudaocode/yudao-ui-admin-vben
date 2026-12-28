<!-- AI 工作流：版本弹窗。左侧版本列表，右侧只读预览发布时的画布快照，可把版本恢复为草稿 -->
<script lang="ts" setup>
import type { WorkflowVersionListData } from './types';

import type {
  AiWorkflowResourceNames,
  AiWorkflowVersionRespVO,
} from '#/api/ai/workflow';
import type { WorkflowGraph } from '#/views/ai/workflow/utils';

import { ref } from 'vue';

import { useAccess } from '@vben/access';
import { confirm, useVbenModal } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import { ElButton, ElEmpty, ElMessage, ElTag } from 'element-plus';

import {
  getWorkflowVersionList,
  restoreWorkflowVersion,
} from '#/api/ai/workflow';
import {
  parseWorkflowRunGraph,
  pickWorkflowResourceNames,
} from '#/views/ai/workflow/utils';

import WorkflowRunGraphViewer from '../run/workflow-run-graph-viewer.vue';

defineOptions({ name: 'AiWorkflowVersionList' });

const emit = defineEmits<{
  restored: [version: AiWorkflowVersionRespVO]; // 已把版本恢复为草稿，参数为被恢复的版本（含图）
}>();

const { hasAccessByCodes } = useAccess();

const loading = ref(false); // 版本列表的加载中
const restoring = ref(false); // 恢复中
const onlineVersion = ref<null | number>(); // 线上版本号
const restorable = ref(false); // 是否可以恢复为草稿：只有所有者可以
const list = ref<AiWorkflowVersionRespVO[]>([]); // 版本列表，含图
const current = ref<AiWorkflowVersionRespVO>(); // 正在预览的版本
const graph = ref<WorkflowGraph>(); // 正在预览的画布快照
const resourceNames = ref<AiWorkflowResourceNames>(); // 正在预览的版本引用资源的名称
let pendingList: Promise<AiWorkflowVersionRespVO[]> | undefined; // 进行中的版本列表请求：重新打开弹窗时丢弃，未返回的列表不再回写

const [Modal, modalApi] = useVbenModal({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      pendingList = undefined;
      return;
    }
    const data = modalApi.getData() as WorkflowVersionListData;
    modalApi.setState({
      title: data.workflowName ? `版本：${data.workflowName}` : '版本',
    });
    onlineVersion.value = data.onlineVersion;
    restorable.value = !!data.restorable;
    list.value = [];
    current.value = undefined;
    graph.value = undefined;
    resourceNames.value = undefined;
    loading.value = true;
    const request = (pendingList = getWorkflowVersionList(data.workflowId));
    try {
      const result = await request;
      // 迟到的旧列表不回写：避免在当前工作流下预览、恢复其它工作流的版本
      if (request !== pendingList) {
        return;
      }
      list.value = result;
      if (result.length > 0) {
        handleSelect(result[0]!);
      }
    } finally {
      if (request === pendingList) {
        pendingList = undefined;
        loading.value = false;
      }
    }
  },
});

/** 预览版本：使用列表中发布时的画布快照 */
function handleSelect(version: AiWorkflowVersionRespVO) {
  if (version.id === current.value?.id) {
    return;
  }
  current.value = version;
  graph.value = parseWorkflowRunGraph(version.graph);
  resourceNames.value = pickWorkflowResourceNames(version);
}

/** 恢复为草稿：用版本的图覆盖草稿，线上版本不变 */
async function handleRestore() {
  const version = current.value;
  if (!version) {
    return;
  }
  try {
    await confirm(
      `确认把 v${version.version} 恢复为草稿吗？当前草稿会被覆盖，线上版本不变，重新发布后才生效。`,
    );
  } catch {
    return;
  }
  restoring.value = true;
  try {
    await restoreWorkflowVersion(version.id);
    ElMessage.success(`已把 v${version.version} 恢复为草稿`);
    await modalApi.close();
    emit('restored', version);
  } finally {
    restoring.value = false;
  }
}
</script>

<template>
  <Modal class="w-[1080px]">
    <div v-loading="loading">
      <div class="flex h-[560px] gap-3">
        <!-- 版本列表 -->
        <div class="w-[280px] shrink-0 overflow-y-auto">
          <div
            v-for="item in list"
            :key="item.id"
            class="mb-2 cursor-pointer rounded-md border p-2.5"
            :class="
              item.id === current?.id
                ? 'border-primary bg-primary/10'
                : 'border-border hover:border-primary/50'
            "
            @click="handleSelect(item)"
          >
            <div class="flex items-center gap-1.5">
              <span class="text-sm font-semibold">v{{ item.version }}</span>
              <ElTag v-if="item.version === onlineVersion" type="success">
                线上
              </ElTag>
              <span class="text-muted-foreground ml-auto text-xs">
                {{ formatDateTime(item.createTime) }}
              </span>
            </div>
            <div
              class="mt-1.5 break-all text-xs leading-[18px]"
              :class="{ 'line-clamp-3': item.id !== current?.id }"
            >
              {{ item.remark }}
            </div>
            <div class="text-muted-foreground mt-1 text-xs opacity-80">
              {{ item.creatorNickname || item.creator }}
            </div>
          </div>
          <ElEmpty
            v-if="!loading && list.length === 0"
            description="还没有发布过版本"
          />
        </div>
        <!-- 画布快照：只读 -->
        <div
          class="border-border flex min-w-0 flex-1 flex-col rounded-md border"
        >
          <div
            class="border-border flex h-11 shrink-0 items-center gap-2 border-b px-3"
          >
            <template v-if="current">
              <span class="text-sm font-semibold">
                v{{ current.version }} 画布快照
              </span>
              <ElTag type="info">只读</ElTag>
              <ElButton
                v-if="restorable && hasAccessByCodes(['ai:workflow:update'])"
                class="ml-auto"
                type="primary"
                plain
                size="small"
                :loading="restoring"
                @click="handleRestore"
              >
                恢复为草稿
              </ElButton>
            </template>
          </div>
          <div class="min-h-0 flex-1">
            <WorkflowRunGraphViewer
              v-if="graph"
              :key="current?.id"
              :graph="graph"
              :resource-names="resourceNames"
              :status-map="{}"
            />
          </div>
        </div>
      </div>
    </div>
  </Modal>
</template>
