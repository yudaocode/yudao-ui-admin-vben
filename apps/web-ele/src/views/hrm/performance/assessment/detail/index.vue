<!-- 员工考核详情页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  HrmPerformanceAssessmentQuotaRespVO,
  HrmPerformanceAssessmentRespVO,
  HrmPerformanceAssessmentStageRespVO,
  HrmPerformanceProcessRecordRespVO,
} from '#/api/hrm/performance/assessment';

import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import {
  DICT_TYPE,
  HrmPerformanceAssessmentStageStatus,
  HrmPerformancePlanStatus,
} from '@vben/constants';
import { getDictLabel, useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import {
  ElAvatar,
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElEmpty,
  ElStep,
  ElSteps,
  ElTabPane,
  ElTabs,
  ElTag,
} from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getPerformanceAssessment,
  getPerformanceAssessmentArchive,
  getPerformanceAssessmentArchiveProcessRecordList,
  getPerformanceAssessmentProcessRecordList,
} from '#/api/hrm/performance/assessment';
import { DictTag } from '#/components/dict-tag';
import {
  formatHrmPerformanceCycleType,
  formatHrmPerformanceDateRange,
} from '#/views/hrm/utils';

import { ProcessRecordTimeline } from '../components';
import { useScoreGridColumns } from '../data';

defineOptions({ name: 'HrmPerformanceAssessmentDetail' });

const route = useRoute();
const router = useRouter();
const { closeCurrentTab } = useTabs();

const assessmentId = parseId(route.params.id);
const employeeId = parseId(route.query.employeeId);
const planId = parseId(route.query.planId);
const archived = route.query.archived === 'true';

const loading = ref(false);
const recordLoading = ref(false);
const detail = ref<Partial<HrmPerformanceAssessmentRespVO>>({});
const processRecordList = ref<HrmPerformanceProcessRecordRespVO[]>([]);
const activeTab = ref('score');

const stageList = computed(() =>
  [...(detail.value.stages || [])].toSorted(
    (first, second) => (first.sort || 0) - (second.sort || 0),
  ),
);

const activeStage = computed(() => {
  if (detail.value.status === HrmPerformancePlanStatus.ARCHIVED) {
    return stageList.value.length;
  }
  const index = stageList.value.findIndex(
    (stage) => stage.status !== HrmPerformanceAssessmentStageStatus.PROCESSED,
  );
  return index === -1 ? stageList.value.length : index;
});

const scoreRows = computed(() =>
  (detail.value.quotas || []).flatMap((quota) => buildQuotaScoreRows(quota)),
);

const hasAssessmentComment = computed(
  () =>
    !!detail.value.selfComment ||
    !!detail.value.reviewerComment ||
    !!detail.value.resultComment,
);

const [ScoreGrid, scoreGridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useScoreGridColumns(),
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'key', isHover: true },
    spanMethod: getScoreSpanMethod,
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<any>,
});

/** 关闭当前页并返回来源页 */
function close() {
  closeCurrentTab();
  if (planId) {
    router.push({
      name: 'HrmPerformancePlanDetail',
      params: { id: planId },
      query: { tab: 'employees' },
    });
    return;
  }
  if (employeeId) {
    router.push({
      name: 'HrmPerformanceAssessmentEmployee',
      params: { employeeId },
    });
    return;
  }
  router.push({ name: 'HrmPerformanceAssessment' });
}

/** 加载考核详情 */
async function getDetail() {
  if (!assessmentId) {
    return;
  }
  loading.value = true;
  recordLoading.value = true;
  scoreGridApi.setLoading(true);
  try {
    const [assessment, records] = archived
      ? await Promise.all([
          getPerformanceAssessmentArchive(assessmentId),
          getPerformanceAssessmentArchiveProcessRecordList(assessmentId),
        ])
      : await Promise.all([
          getPerformanceAssessment(assessmentId),
          getPerformanceAssessmentProcessRecordList(assessmentId),
        ]);
    detail.value = assessment;
    processRecordList.value = records;
  } finally {
    loading.value = false;
    recordLoading.value = false;
    scoreGridApi.setLoading(false);
  }
}

/** 构建指标的评分行 */
function buildQuotaScoreRows(quota: HrmPerformanceAssessmentQuotaRespVO) {
  const scoreStages = (detail.value.reviewStages || []).filter((stage) =>
    stage.quotaScoreList?.some((score) => score.assessmentQuotaId === quota.id),
  );
  if (scoreStages.length === 0) {
    return [buildScoreRow(quota)];
  }
  return scoreStages.map((stage) => {
    const quotaScore = stage.quotaScoreList?.find(
      (score) => score.assessmentQuotaId === quota.id,
    );
    return buildScoreRow(quota, stage, quotaScore?.score, quotaScore?.comment);
  });
}

/** 构建评分行 */
function buildScoreRow(
  quota: HrmPerformanceAssessmentQuotaRespVO,
  stage?: HrmPerformanceAssessmentStageRespVO,
  score?: number,
  comment?: string,
) {
  return {
    key: `${quota.id || 0}-${stage?.id || 0}`,
    dimensionId: quota.dimensionId,
    quotaId: quota.id,
    dimensionName: quota.dimensionName,
    quotaName: quota.name,
    description: quota.description,
    standard: quota.standard,
    targetValue: quota.targetValue,
    actualValue: quota.actualValue,
    weight: quota.weight,
    raterName: stage?.handlerName,
    score: score ?? quota.finalScore,
    comment: comment || quota.comment,
  };
}

/** 合并评分表单元格 */
function getScoreSpanMethod({ columnIndex, rowIndex }: any) {
  const row = scoreRows.value[rowIndex]!;
  if (columnIndex === 0) {
    return getRowSpan(rowIndex, (item) => item.dimensionId === row.dimensionId);
  }
  if (columnIndex >= 1 && columnIndex <= 6) {
    return getRowSpan(rowIndex, (item) => item.quotaId === row.quotaId);
  }
  return {
    rowspan: 1,
    colspan: 1,
  };
}

/** 计算行合并数 */
function getRowSpan(rowIndex: number, matcher: (row: any) => boolean) {
  if (rowIndex > 0 && matcher(scoreRows.value[rowIndex - 1]!)) {
    return {
      rowspan: 0,
      colspan: 0,
    };
  }
  let rowSpan = 1;
  while (
    rowIndex + rowSpan < scoreRows.value.length &&
    matcher(scoreRows.value[rowIndex + rowSpan]!)
  ) {
    rowSpan += 1;
  }
  return {
    rowspan: rowSpan,
    colspan: 1,
  };
}

watch(
  scoreRows,
  async (rows) => {
    await nextTick();
    await scoreGridApi.grid.reloadData(rows);
  },
  { immediate: true },
);

/** 初始化 */
onMounted(getDetail);
</script>

<template>
  <Page auto-content-height>
    <div class="mb-5 flex items-center gap-3">
      <ElButton link @click="close">返回</ElButton>
      <span class="text-xl font-semibold">员工考核详情</span>
    </div>

    <div class="mb-6 flex items-center justify-between gap-6">
      <div class="flex min-w-0 items-center gap-3">
        <ElAvatar :size="48">{{ detail.employeeName?.slice(0, 1) }}</ElAvatar>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <span class="truncate text-xl font-semibold">
              {{ detail.name }}
            </span>
            <ElTag v-if="detail.status !== null && detail.status !== undefined">
              {{
                getDictLabel(
                  DICT_TYPE.HRM_PERFORMANCE_PLAN_STATUS,
                  detail.status,
                )
              }}
            </ElTag>
          </div>
          <div class="mt-1 text-gray-500">
            {{ detail.employeeName }}
            {{ detail.employeeName && detail.jobNumber ? '·' : '' }}
            {{ detail.jobNumber }}
          </div>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-8 text-center">
        <div>
          <div class="text-sm text-gray-500">绩效得分</div>
          <div class="mt-1 text-2xl font-semibold">
            {{ detail.score }}
          </div>
        </div>
        <div>
          <div class="text-sm text-gray-500">考核结果</div>
          <div class="mt-1 text-lg font-semibold">
            {{ detail.resultLevel }}
            <span
              v-if="
                detail.coefficient !== null && detail.coefficient !== undefined
              "
              class="text-sm font-normal"
            >
              （系数 {{ detail.coefficient }}）
            </span>
          </div>
        </div>
      </div>
    </div>

    <ElDescriptions border :column="4" class="mb-6">
      <ElDescriptionsItem label="考核周期">
        {{ formatHrmPerformanceCycleType(detail.cycleType) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="周期范围">
        {{ detail.cycle }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="部门">
        {{ detail.deptName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="职位">
        {{ detail.postName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="聘用形式">
        {{
          detail.employeeType !== null && detail.employeeType !== undefined
            ? getDictLabel(DICT_TYPE.HRM_EMPLOYEE_TYPE, detail.employeeType)
            : ''
        }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="当前阶段">
        {{
          detail.stageType !== null && detail.stageType !== undefined
            ? getDictLabel(
                DICT_TYPE.HRM_PERFORMANCE_STAGE_STATUS,
                detail.stageType,
              )
            : ''
        }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="当前处理人">
        {{ detail.currentHandlerName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="考核时间">
        {{ formatHrmPerformanceDateRange(detail.startTime, detail.endTime) }}
      </ElDescriptionsItem>
    </ElDescriptions>

    <div class="mb-6">
      <div class="mb-4 border-l-4 border-primary pl-3 text-base font-semibold">
        考核流程
      </div>
      <ElSteps v-if="stageList.length" :current="activeStage" class="mb-4">
        <ElStep
          v-for="stage in stageList"
          :key="stage.id"
          :title="stage.name ?? ''"
        >
          <template #description>
            <div class="mt-1">{{ stage.handlerName || '系统' }}</div>
            <DictTag
              class="mt-1"
              :type="DICT_TYPE.HRM_PERFORMANCE_ASSESSMENT_STAGE_STATUS"
              :value="stage.status ?? 0"
            />
          </template>
        </ElStep>
      </ElSteps>
      <ElEmpty v-else-if="!loading" description="暂无考核流程" />
    </div>

    <ElTabs v-model="activeTab">
      <ElTabPane label="考核评分" name="score">
        <div
          class="mb-3 border-l-4 border-primary pl-3 text-base font-semibold"
        >
          考核评分明细
        </div>
        <ScoreGrid class="w-full">
          <template #weight="{ row }">{{ row.weight ?? 0 }}%</template>
        </ScoreGrid>
        <template v-if="hasAssessmentComment">
          <div
            class="mb-3 mt-6 border-l-4 border-primary pl-3 text-base font-semibold"
          >
            考核评语
          </div>
          <ElDescriptions border :column="3">
            <ElDescriptionsItem label="自评说明">
              {{ detail.selfComment }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="评分说明">
              {{ detail.reviewerComment }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="结果说明">
              {{ detail.resultComment }}
            </ElDescriptionsItem>
          </ElDescriptions>
        </template>
      </ElTabPane>
      <ElTabPane label="考核记录" name="record">
        <ProcessRecordTimeline
          :loading="recordLoading"
          :records="processRecordList"
        />
      </ElTabPane>
    </ElTabs>
  </Page>
</template>
