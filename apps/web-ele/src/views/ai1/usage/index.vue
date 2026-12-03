<script lang="ts" setup>
import type { AiUsageApi } from '#/api/ai1/usage';

import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import { parseId } from '@vben/utils';

import { ElCard, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { $t } from '#/locales';

import { getDefaultUsageTimes, useUsageFormSchema } from './data';
import UsageDetailTable from './modules/detail-table.vue';
import UsageSummaryCard from './modules/summary-card.vue';
import UsageTrendChart from './modules/trend-chart.vue';

/** AI 用量分析 */
defineOptions({ name: 'AiUsage' });

const route = useRoute(); // 路由：支持 ?agentId= 预填

const searchParams = reactive<AiUsageApi.UsageQuery>({}); // 最近一次搜索的条件：子组件的切换与分页都基于它，避免带上未提交的表单值

const summaryRef = ref<InstanceType<typeof UsageSummaryCard>>(); // 汇总
const trendRef = ref<InstanceType<typeof UsageTrendChart>>(); // 趋势
const detailRef = ref<InstanceType<typeof UsageDetailTable>>(); // 明细
const loading = ref(false); // 搜索中
const queryDisabled = computed(
  () =>
    loading.value ||
    Boolean(summaryRef.value?.loading) ||
    Boolean(trendRef.value?.loading) ||
    Boolean(detailRef.value?.loading),
);

const [QueryForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  schema: useUsageFormSchema(),
  showCollapseButton: false,
  submitButtonOptions: {
    content: $t('common.query'),
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
  handleSubmit: async () => {
    await handleQuery();
  },
  handleReset: async () => {
    if (queryDisabled.value) {
      return;
    }
    await formApi.resetForm();
    await formApi.setValues({
      beginTime: getDefaultUsageTimes(),
      agentId: undefined,
      modelId: undefined,
      userId: undefined,
    });
    await handleQuery();
  },
});

watch(
  [queryDisabled, loading],
  ([disabled, submitting]) => {
    formApi.setState({
      commonConfig: { disabled },
      resetButtonOptions: { disabled },
      submitButtonOptions: { disabled, loading: submitting },
    });
  },
  { immediate: true },
);

/** 搜索按钮操作：以当前表单作为搜索条件，刷新汇总、趋势与明细 */
async function handleQuery() {
  if (queryDisabled.value) {
    return;
  }
  const values = (await formApi.getValues()) as AiUsageApi.UsageQuery;
  if (!values.beginTime?.length) {
    ElMessage.warning('请选择时间范围');
    return;
  }
  Object.assign(searchParams, {
    agentId: values.agentId,
    modelId: values.modelId,
    userId: values.userId,
    beginTime: [...values.beginTime],
  });
  loading.value = true;
  try {
    await Promise.all([
      summaryRef.value?.loadData(),
      trendRef.value?.loadData(),
      detailRef.value?.loadData(),
    ]);
  } finally {
    loading.value = false;
  }
}

/** 初始化：默认近 7 天；支持路由参数 agentId 预选 Agent */
onMounted(async () => {
  const agentId = parseId(route.query.agentId);
  await formApi.setValues({
    beginTime: getDefaultUsageTimes(),
    ...(agentId ? { agentId } : {}),
  });
  await handleQuery();
});
</script>

<template>
  <Page>
    <template #doc>
      <DocAlert
        title="AI 用量分析"
        url="https://doc.iocoder.cn/ai/model-config/#_5-2-用量分析"
      />
    </template>
    <div class="flex flex-col gap-4">
      <!-- 搜索工作栏 -->
      <ElCard shadow="never" :body-style="{ paddingBottom: '2px' }">
        <QueryForm />
      </ElCard>

      <!-- 汇总 -->
      <UsageSummaryCard ref="summaryRef" :query-params="searchParams" />

      <!-- 趋势 -->
      <UsageTrendChart ref="trendRef" :query-params="searchParams" />

      <!-- 明细 -->
      <UsageDetailTable ref="detailRef" :query-params="searchParams" />
    </div>
  </Page>
</template>
