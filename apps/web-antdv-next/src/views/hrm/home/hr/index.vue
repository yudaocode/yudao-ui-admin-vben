<!-- HR 工作台 -->
<script lang="ts" setup>
import type {
  HrmHomeCalendarItemRespVO,
  HrmHrHomeStatisticsRespVO,
} from '#/api/hrm/home';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import { HrmHomeCalendarItemType } from '@vben/constants';

import { Col, Row, Spin } from 'antdv-next';

import { getHrHomeCalendar, getHrHomeStatisticsSummary } from '#/api/hrm/home';

import { HrmHomeCalendar } from '../components';
import HrmHomeEmployeeSurvey from '../modules/employee-survey.vue';
import HrmHomeRecruitSurvey from '../modules/recruit-survey.vue';
import HrmHomeSalarySurvey from '../modules/salary-survey.vue';
import HrmHomeTodoSurvey from '../modules/todo-survey.vue';

defineOptions({ name: 'HrmHrHome' });

const router = useRouter();
const loading = ref(false);
const summary = ref<HrmHrHomeStatisticsRespVO>();
const calendarRef = ref<InstanceType<typeof HrmHomeCalendar>>();

/** 获得首页统计汇总 */
async function getSummary() {
  loading.value = true;
  try {
    summary.value = await getHrHomeStatisticsSummary();
  } finally {
    loading.value = false;
  }
}

/** 日历事项是否支持跳转详情 */
function isCalendarItemClickable(item: HrmHomeCalendarItemRespVO) {
  return item.type !== HrmHomeCalendarItemType.NOTE && !!item.typeId;
}

/** 打开日历事项详情 */
function openCalendarItem(item: HrmHomeCalendarItemRespVO) {
  if (!item.typeId) {
    return;
  }
  if (item.type === HrmHomeCalendarItemType.RECRUIT) {
    router.push({
      name: 'HrmRecruitCandidateDetail',
      params: { id: item.typeId },
    });
    return;
  }
  router.push({ name: 'HrmEmployeeDetail', params: { id: item.typeId } });
}

/** 初始化 */
onMounted(() => {
  getSummary();
  calendarRef.value?.refresh();
});
</script>

<template>
  <Page>
    <template #doc>
      <DocAlert
        title="【组织】工作台、组织架构"
        url="https://doc.iocoder.cn/hrm/organization/"
      />
    </template>
    <Spin :spinning="loading">
      <div class="mb-4 text-2xl leading-7">HR 工作台</div>
      <Row :gutter="[16, 16]" align="top">
        <Col :span="16">
          <div class="flex flex-col gap-4">
            <HrmHomeEmployeeSurvey :survey="summary?.employeeSurvey" />
            <HrmHomeRecruitSurvey :survey="summary?.recruitSurvey" />
            <HrmHomeSalarySurvey :survey="summary?.salarySurvey" />
          </div>
        </Col>
        <Col :span="8">
          <div class="flex flex-col gap-4">
            <HrmHomeTodoSurvey :survey="summary?.todoSurvey" />
            <HrmHomeCalendar
              ref="calendarRef"
              :get-calendar-items="getHrHomeCalendar"
              :is-item-clickable="isCalendarItemClickable"
              @item-click="openCalendarItem"
            />
          </div>
        </Col>
      </Row>
    </Spin>
  </Page>
</template>
