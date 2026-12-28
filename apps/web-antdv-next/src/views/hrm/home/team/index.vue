<!-- 团队工作台 -->
<script lang="ts" setup>
import type {
  HrmHomeCalendarItemRespVO,
  HrmTeamHomeStatisticsRespVO,
} from '#/api/hrm/home';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import { HrmHomeCalendarItemType } from '@vben/constants';

import { Col, Row, Spin } from 'antdv-next';

import {
  getTeamHomeCalendar,
  getTeamHomeStatisticsSummary,
} from '#/api/hrm/home';

import { HrmHomeCalendar } from '../components';
import HrmTeamOverview from './modules/team-overview.vue';
import HrmTeamSurvey from './modules/team-survey.vue';

defineOptions({ name: 'HrmTeamHome' });

const router = useRouter();
const loading = ref(false);
const summary = ref<HrmTeamHomeStatisticsRespVO>();
const calendarRef = ref<InstanceType<typeof HrmHomeCalendar>>();

/** 获得团队工作台统计 */
async function getSummary() {
  loading.value = true;
  try {
    summary.value = await getTeamHomeStatisticsSummary();
  } finally {
    loading.value = false;
  }
}

/** 团队日历中的员工事项支持跳转详情 */
function isCalendarItemClickable(item: HrmHomeCalendarItemRespVO) {
  return item.type !== HrmHomeCalendarItemType.NOTE && !!item.typeId;
}

/** 打开下属员工档案 */
function openCalendarItem(item: HrmHomeCalendarItemRespVO) {
  if (item.typeId) {
    router.push({ name: 'HrmEmployeeDetail', params: { id: item.typeId } });
  }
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
      <div class="mb-4 text-2xl leading-7">团队工作台</div>
      <Row :gutter="[16, 16]" align="top">
        <Col :lg="16" :md="24">
          <div class="flex flex-col gap-4">
            <HrmTeamOverview
              :leader-employee-id="summary?.leaderEmployeeId"
              :overview="summary?.teamOverview"
            />
            <HrmTeamSurvey :survey="summary?.teamSurvey" />
          </div>
        </Col>
        <Col :lg="8" :md="24">
          <div class="flex flex-col gap-4">
            <HrmHomeCalendar
              ref="calendarRef"
              :get-calendar-items="getTeamHomeCalendar"
              :is-item-clickable="isCalendarItemClickable"
              @item-click="openCalendarItem"
            />
          </div>
        </Col>
      </Row>
    </Spin>
  </Page>
</template>
