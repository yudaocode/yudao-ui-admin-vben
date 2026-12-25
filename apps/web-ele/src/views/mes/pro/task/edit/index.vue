<!-- 生产排产甘特图编辑页 -->
<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';

import { DocAlert, Page } from '@vben/common-ui';
import {
  MesProTaskStatusEnum,
  MesProWorkOrderStatusEnum,
  MesProWorkOrderTypeEnum,
} from '@vben/constants';

import { ElBadge, ElButton, ElMessage } from 'element-plus';

import { getGanttTaskList, getTask, updateTask } from '#/api/mes/pro/task';
import { getWorkOrder } from '#/api/mes/pro/work-order';

import { GanttChart } from '../components';

const submitting = ref(false); // 批量保存按钮加载态
const taskList = ref<any[]>([]); // 甘特图任务数据
const pendingChanges = ref(new Map<number, any>()); // 待保存的修改 Map<taskId, changeData>

const pendingCount = computed(() => pendingChanges.value.size); // 待保存数量
const ganttHeight = computed(() => window.innerHeight - 220); // 甘特图高度

/** 加载甘特图数据：只编辑已确认的自制工单 */
async function loadGanttData() {
  taskList.value = await getGanttTaskList({
    status: MesProWorkOrderStatusEnum.CONFIRMED,
    type: MesProWorkOrderTypeEnum.SELF,
  });
}

/** 任务编辑回调：缓存待保存的修改 */
function handleTaskUpdate(change: any) {
  pendingChanges.value.set(change.id, change);
}

/** 批量保存 */
async function handleSave() {
  if (pendingChanges.value.size === 0) {
    return;
  }
  submitting.value = true;
  try {
    const changes = [...pendingChanges.value.values()];

    // 保存前重新拉取任务和所属工单，避免编辑期间任务已结束或工单不再可排产
    const checkedChanges = await Promise.all(
      changes.map(async (change) => {
        const task = await getTask(change.id);
        const workOrder = task?.workOrderId
          ? await getWorkOrder(task.workOrderId)
          : undefined;
        return {
          change,
          task,
          workOrder,
        };
      }),
    );
    const updates = checkedChanges.filter(
      ({ task, workOrder }) =>
        task?.id &&
        task.status !== MesProTaskStatusEnum.FINISHED &&
        task.status !== MesProTaskStatusEnum.CANCELED &&
        workOrder?.status === MesProWorkOrderStatusEnum.CONFIRMED &&
        workOrder.type === MesProWorkOrderTypeEnum.SELF,
    );
    if (updates.length === 0) {
      ElMessage.warning('任务已结束或所属工单不可排产，不能调整');
      pendingChanges.value = new Map();
      await loadGanttData();
      return;
    }

    // 只提交仍可排产的任务
    await Promise.all(
      updates.map(({ change }) =>
        updateTask({
          duration: change.duration,
          endTime: change.endTime,
          id: change.id,
          startTime: change.startTime,
        }),
      ),
    );
    const skippedCount = changes.length - updates.length;
    ElMessage.success(
      skippedCount
        ? `已保存 ${updates.length} 条，跳过 ${skippedCount} 条不可排产任务`
        : `已保存 ${updates.length} 条修改`,
    );
    pendingChanges.value = new Map();
    await loadGanttData();
  } finally {
    submitting.value = false;
  }
}

/** 刷新 */
async function handleRefresh() {
  pendingChanges.value = new Map();
  await loadGanttData();
}

/** 初始化 */
onMounted(loadGanttData);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【生产】生产排产、工序流转卡"
        url="https://doc.iocoder.cn/mes/pro/schedule-card/"
      />
    </template>

    <div class="mb-3 flex items-center justify-between">
      <span class="text-sm text-gray-500">
        可直接拖拽/拉伸任务条，或双击编辑开始时间和时长，修改后点击「批量保存」
      </span>
      <div class="flex items-center gap-3">
        <ElBadge :value="pendingCount" :hidden="pendingCount === 0">
          <ElButton
            type="primary"
            :disabled="pendingCount === 0"
            :loading="submitting"
            @click="handleSave"
          >
            批量保存
          </ElButton>
        </ElBadge>
        <ElButton @click="handleRefresh">刷新</ElButton>
      </div>
    </div>
    <GanttChart
      :height="ganttHeight"
      :readonly="false"
      :tasks="taskList"
      @task-update="handleTaskUpdate"
    />
  </Page>
</template>
