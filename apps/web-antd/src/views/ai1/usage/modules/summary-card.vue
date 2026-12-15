<script lang="ts" setup>
import type { AiUsageReqVO, AiUsageSummaryRespVO } from '#/api/ai1/usage';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { formatMsDuration } from '@vben/utils';

import { Alert, Spin, Tooltip } from 'ant-design-vue';

import { getUsageSummary } from '#/api/ai1/usage';
import {
  formatUsageCacheCoverage,
  formatUsageCount,
  formatUsageRate,
  formatUsageTokens,
} from '#/views/ai1/utils';

/** AI 用量分析：汇总 */
defineOptions({ name: 'AiUsageSummaryCard' });

const props = defineProps<{
  queryParams: AiUsageReqVO; // 搜索条件
}>();

const loading = ref(false);
const error = ref(false); // 是否加载失败
const summary = ref<AiUsageSummaryRespVO>();

const cards = computed<
  { description: string; label: string; tip: string; value: string }[]
>(() => {
  const s = summary.value;
  return [
    // 使用规模
    {
      label: '活跃 Agent',
      value: formatUsageCount(s?.activeAgentCount),
      tip: '产生对话请求的 Agent',
      description: '筛选内产生对话请求且 Agent 非空，按 Agent 去重',
    },
    {
      label: '活跃用户',
      value: formatUsageCount(s?.activeUserCount),
      tip: '产生模型请求的用户',
      description: '按请求用户编号去重',
    },
    {
      label: '会话数',
      value: formatUsageCount(s?.sessionCount),
      tip: '产生模型请求的会话',
      description: '按请求会话编号去重（非空）',
    },
    {
      label: '消息数',
      value: formatUsageCount(s?.messageCount),
      tip: '用户 + 助手消息',
      description: '用户与助手消息合计，与模型请求数不等价',
    },
    // 请求
    {
      label: '请求数',
      value: formatUsageCount(s?.requestCount),
      tip: `成功 ${formatUsageCount(s?.successCount)} · 失败 ${formatUsageCount(s?.failCount)} · 取消 ${formatUsageCount(s?.cancelCount)}`,
      description: '成功、失败、取消合计',
    },
    {
      label: '成功率',
      value: s?.requestCount
        ? formatUsageRate((s.successCount / s.requestCount) * 100)
        : '',
      tip: `成功 ${formatUsageCount(s?.successCount)} ÷ 请求 ${formatUsageCount(s?.requestCount)}`,
      description: '成功 ÷ 请求数（含失败、取消）',
    },
    {
      label: '成功平均响应',
      value: formatMsDuration(s?.avgDuration),
      tip: '仅统计成功请求耗时',
      description: '只取成功请求的平均耗时',
    },
    {
      label: '用量未知',
      value:
        s?.unknownUsageCount === undefined || s.unknownUsageCount === null
          ? ''
          : `${formatUsageCount(s.unknownUsageCount)} 条`,
      tip: '输入或输出 Token 缺失',
      description: '输入或输出 Token 缺失的请求，无完整总量；未知不等于 0',
    },
    // Token
    {
      label: '输入 Token',
      value: formatUsageTokens(s?.inputTokens),
      tip: '已返回输入 Token 的请求求和',
      description: '按请求的输入 Token 非空值求和，缺失不计为 0',
    },
    {
      label: '输出 Token',
      value: formatUsageTokens(s?.outputTokens),
      tip: '已返回输出 Token 的请求求和',
      description: '按请求的输出 Token 非空值求和，缺失不计为 0',
    },
    {
      label: '总 Token',
      value: formatUsageTokens(s?.totalTokens),
      tip: `完整样本 ${formatUsageCount(s?.knownUsageCount)} 条`,
      description:
        '仅累加总 Token 非空（输入、输出都已知）的请求，完整样本即这些请求的条数',
    },
    {
      label: '缓存命中率',
      value: formatUsageRate(s?.cacheHitRate),
      tip: formatUsageCacheCoverage(s) || '暂无覆盖样本',
      description:
        '缓存读 Token ÷ 完整输入 Token，分子分母取同一覆盖样本；显式 0 计入，缺失不计',
    },
  ];
}); // 指标卡：使用规模、请求、Token 各 4 张

/** 加载汇总 */
async function loadData() {
  if (loading.value) {
    return;
  }
  loading.value = true;
  error.value = false;
  try {
    summary.value = await getUsageSummary({ ...props.queryParams });
  } catch {
    error.value = true;
    summary.value = undefined;
  } finally {
    loading.value = false;
  }
}

defineExpose({ loadData, loading });
</script>

<template>
  <div>
    <Alert
      v-if="error"
      type="warning"
      show-icon
      class="mb-3"
      message="汇总暂不可用，请稍后重试"
    />
    <Spin :spinning="loading">
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <div
          v-for="card in cards"
          :key="card.label"
          class="rounded-lg border border-border bg-card p-4"
        >
          <div class="flex items-center text-[13px] text-muted-foreground">
            {{ card.label }}
            <Tooltip :title="card.description" placement="top">
              <IconifyIcon
                icon="lucide:info"
                class="ml-1 size-3.5 cursor-help"
              />
            </Tooltip>
          </div>
          <div class="mt-1.5 text-[22px] font-bold text-foreground">
            {{ card.value }}
          </div>
          <div class="mt-1 truncate text-xs text-muted-foreground">
            {{ card.tip }}
          </div>
        </div>
      </div>
    </Spin>
  </div>
</template>
