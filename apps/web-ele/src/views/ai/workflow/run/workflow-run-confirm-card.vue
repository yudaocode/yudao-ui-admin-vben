<!-- AI 工作流：等待人工确认的卡片。展示确认提示与剩余时间，填写表单后提交并继续，或终止运行 -->
<script lang="ts" setup>
import type { WorkflowConfirmField } from '#/views/ai/workflow/utils';

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { useAccess } from '@vben/access';
import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElRadio,
  ElRadioGroup,
  ElSelect,
} from 'element-plus';

import { confirmWorkflowRun, getWorkflowRunNode } from '#/api/ai/workflow/run';

defineOptions({ name: 'AiWorkflowRunConfirmCard' });

const props = defineProps<{
  iterationIndex?: number; // 循环轮次；循环外为 -1
  label: string; // 节点名称
  nodeKey: string; // 等待确认的节点编号
  runId: number | string; // 运行编号，原样传递不转 Number
}>();

const emit = defineEmits<{
  stop: []; // 点击终止运行，由详情确认后停止
  submitted: []; // 提交成功，运行已继续
}>();

const { hasAccessByCodes } = useAccess();

const loading = ref(false);
const loaded = ref(false); // 节点输入已加载成功：之前不能提交，包括没有表单字段的确认
const loadFailed = ref(false); // 节点输入加载失败：展示重新加载
const submitting = ref(false);
/** 挂起时保存的输入：message 渲染后的提示、fields 表单字段、expireTime 截止时间（毫秒） */
const inputs = ref<Record<string, any>>();
const values = ref<Record<string, any>>({}); // 字段名 → 填写的值
const now = ref(Date.now()); // 当前时间，每 30 秒刷新，用于剩余时间
let timer: ReturnType<typeof setInterval> | undefined;
let unmounted = false; // 已卸载：在途请求返回后不再更新、不再通知

const fields = computed<WorkflowConfirmField[]>(
  () => inputs.value?.fields || [],
); // 表单字段：来自已加载的节点快照
const expireTime = computed<number | undefined>(() => inputs.value?.expireTime);
const expired = computed(
  () => !!expireTime.value && expireTime.value <= now.value,
);
const remainingText = computed(() => {
  if (!expireTime.value) {
    return '';
  }
  const minutes = Math.floor((expireTime.value - now.value) / 60_000);
  if (minutes < 0) {
    return '已超时，刷新后运行将失败';
  }
  const hours = Math.floor(minutes / 60);
  return `剩余 ${hours > 0 ? `${hours} 小时 ` : ''}${minutes % 60} 分钟`;
}); // 剩余时间：x 小时 y 分钟；已超时时提示

/** 表单字段的初始值：是否为空、数字为 null、其它为空串 */
function getInitialValue(type: string) {
  if (type === 'boolean') {
    return undefined;
  }
  return type === 'number' ? null : '';
}

/** 加载等待确认的节点输入，初始化表单值；先清空上一次的内容，加载成功前不能提交 */
async function load() {
  const { runId, nodeKey, iterationIndex } = props;
  /** 期间切换了等待确认的节点：丢弃旧结果 */
  const isCurrent = () =>
    !unmounted &&
    runId === props.runId &&
    nodeKey === props.nodeKey &&
    iterationIndex === props.iterationIndex;
  inputs.value = undefined;
  values.value = {};
  loaded.value = false;
  loadFailed.value = false;
  loading.value = true;
  try {
    const data = await getWorkflowRunNode(runId, nodeKey, iterationIndex);
    if (!isCurrent()) {
      return;
    }
    inputs.value = data.inputs || {};
    const initial: Record<string, any> = {};
    fields.value.forEach((field) => {
      initial[field.name] = getInitialValue(field.type);
    });
    values.value = initial;
    loaded.value = true;
  } catch {
    // 错误已由请求统一提示
    if (isCurrent()) {
      loadFailed.value = true;
    }
  } finally {
    if (isCurrent()) {
      loading.value = false;
    }
  }
}

/** 提交：必填项先在前端提示，类型、选项由后端按节点配置校验 */
async function handleSubmit() {
  if (!loaded.value) {
    return;
  }
  const missing = fields.value.find((field) => {
    const value = values.value[field.name];
    return (
      field.required && (value === undefined || value === null || value === '')
    );
  });
  if (missing) {
    ElMessage.warning(`${missing.label || missing.name}不能为空`);
    return;
  }
  submitting.value = true;
  try {
    await confirmWorkflowRun({
      runId: props.runId,
      nodeKey: props.nodeKey,
      iterationIndex: props.iterationIndex,
      values: values.value,
    });
    if (!unmounted) {
      ElMessage.success('已提交，运行继续');
      emit('submitted');
    }
  } finally {
    submitting.value = false;
  }
}

watch(() => [props.runId, props.nodeKey, props.iterationIndex], load, {
  immediate: true,
});

/** 初始化 */
onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 30_000);
});

/** 卸载 */
onBeforeUnmount(() => {
  unmounted = true;
  if (timer) {
    clearInterval(timer);
  }
});
</script>

<template>
  <div v-loading="loading">
    <div
      class="border-warning/50 bg-warning/10 mt-3 rounded-md border p-3"
      data-testid="workflow-run-confirm-card"
    >
      <div class="mb-2 flex items-center justify-between gap-2">
        <span class="text-sm font-semibold">
          <IconifyIcon
            icon="lucide:bell"
            class="text-warning mr-1 inline-block align-[-2px]"
          />
          等待确认：{{ label }}
          <span v-if="iterationIndex !== undefined && iterationIndex >= 0">
            （第 {{ iterationIndex + 1 }} 轮）
          </span>
        </span>
        <span
          v-if="remainingText"
          class="text-xs"
          :class="expired ? 'text-destructive' : 'text-warning'"
        >
          {{ remainingText }}
        </span>
      </div>
      <div
        v-if="loadFailed"
        class="bg-card mb-3 flex items-center gap-2 rounded px-2.5 py-2 text-[13px]"
      >
        <span class="text-destructive text-xs">
          确认内容加载失败，加载成功后才能提交
        </span>
        <ElButton
          type="primary"
          size="small"
          link
          data-testid="workflow-run-confirm-reload"
          @click="load"
        >
          重新加载
        </ElButton>
      </div>
      <div
        v-else
        class="bg-card mb-3 max-h-[200px] overflow-auto whitespace-pre-wrap break-all rounded px-2.5 py-2 text-[13px]"
      >
        {{ inputs?.message }}
      </div>
      <ElForm
        v-if="fields.length > 0"
        label-position="top"
        :disabled="submitting"
      >
        <ElFormItem
          v-for="field in fields"
          :key="field.name"
          :label="field.label || field.name"
          :required="field.required"
        >
          <ElInput
            type="textarea"
            v-if="field.type === 'textarea'"
            v-model="values[field.name]"
            :autosize="{ minRows: 2, maxRows: 8 }"
            :maxlength="10000"
          />
          <ElInputNumber
            controls-position="right"
            v-else-if="field.type === 'number'"
            v-model="values[field.name]"
            class="!w-full"
          />
          <ElRadioGroup
            v-else-if="field.type === 'boolean'"
            v-model="values[field.name]"
          >
            <ElRadio :value="true">是</ElRadio>
            <ElRadio :value="false">否</ElRadio>
          </ElRadioGroup>
          <ElSelect
            v-else-if="field.type === 'select'"
            v-model="values[field.name]"
            clearable
            :options="
              (field.options || []).map((item) => ({
                label: item,
                value: item,
              }))
            "
          />
          <ElInput v-else v-model="values[field.name]" :maxlength="10000" />
        </ElFormItem>
      </ElForm>
      <div class="flex gap-2">
        <ElButton
          v-if="hasAccessByCodes(['ai1:workflow:confirm'])"
          type="primary"
          :loading="submitting"
          :disabled="!loaded || expired"
          data-testid="workflow-run-confirm-submit"
          @click="handleSubmit"
        >
          提交并继续
        </ElButton>
        <ElButton
          type="danger"
          v-if="hasAccessByCodes(['ai1:workflow:test'])"
          :disabled="submitting"
          @click="emit('stop')"
        >
          终止运行
        </ElButton>
      </div>
    </div>
  </div>
</template>
