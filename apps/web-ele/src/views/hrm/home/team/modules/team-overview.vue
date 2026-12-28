<script lang="ts" setup>
import type { HrmEmployeeSurveyTypeValue } from '@vben/constants';

import type { HrmTeamHomeStatisticsTeamOverview } from '#/api/hrm/home';

import { computed } from 'vue';
import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { HrmEmployeeStatusTab, HrmEmployeeSurveyType } from '@vben/constants';
import { formatDateWithPattern } from '@vben/utils';

import dayjs from 'dayjs';
import { ElCard } from 'element-plus';

defineOptions({ name: 'HrmTeamHomeOverview' });

const props = defineProps<{
  leaderEmployeeId?: number;
  overview?: HrmTeamHomeStatisticsTeamOverview;
}>();

const router = useRouter();
const { hasAccessByCodes } = useAccess();
const canOpenEmployeeList = computed(
  () => !!props.leaderEmployeeId && hasAccessByCodes(['hrm:employee:query']),
);
const currentMonthRange = `${formatDateWithPattern(dayjs().startOf('month'), 'YYYY.MM.DD')} 至 ${formatDateWithPattern(
  dayjs().endOf('month'),
  'YYYY.MM.DD',
)}`;

const overviewItems = computed(() => [
  {
    label: '团队人数',
    surveyType: undefined,
    value: props.overview?.employeeCount || 0,
  },
  {
    label: '本月入职',
    surveyType: HrmEmployeeSurveyType.ENTRY,
    value: props.overview?.entryThisMonthCount || 0,
  },
  {
    label: '本月离职',
    surveyType: HrmEmployeeSurveyType.LEAVE,
    value: props.overview?.leaveThisMonthCount || 0,
  },
  {
    label: '本月转正',
    surveyType: HrmEmployeeSurveyType.REGULAR,
    value: props.overview?.regularThisMonthCount || 0,
  },
]);

/** 打开当前直属团队对应的员工列表 */
function openEmployeeList(surveyType?: HrmEmployeeSurveyTypeValue) {
  if (!canOpenEmployeeList.value) {
    return;
  }
  router.push({
    name: 'HrmEmployee',
    query: {
      leaderEmployeeId: props.leaderEmployeeId,
      statusCategory:
        surveyType === undefined ? HrmEmployeeStatusTab.ACTIVE : undefined,
      surveyType,
    },
  });
}
</script>

<template>
  <ElCard :header="`我的团队（${currentMonthRange}）`">
    <div class="grid grid-cols-4 max-md:grid-cols-2">
      <button
        v-for="(item, index) in overviewItems"
        :key="item.label"
        :disabled="!canOpenEmployeeList"
        class="flex min-h-[88px] flex-col items-center justify-center border-0 bg-transparent"
        :class="[
          canOpenEmployeeList ? 'group cursor-pointer' : 'cursor-default',
          index < overviewItems.length - 1
            ? 'border-border border-r border-solid'
            : '',
          index === 0 ? 'border-border mr-6 border-r max-md:mr-0' : '',
        ]"
        type="button"
        @click="openEmployeeList(item.surveyType)"
      >
        <strong class="text-[24px] leading-8 group-hover:text-primary">
          {{ item.value }}
        </strong>
        <span
          class="text-muted-foreground mt-2 text-[13px] group-hover:text-primary"
        >
          {{ item.label }}
        </span>
      </button>
    </div>
  </ElCard>
</template>
