<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { globalShareState } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { ElButton, ElForm, ElFormItem } from 'element-plus';

import { getSimpleUserList } from '#/api/system/user';

import CalendarPanel from './panel.vue';
import { useCalendar } from './use-calendar';

const {
  calendarDayMap,
  currentDate,
  fetchCalendar,
  holidaySet,
  loadHolidays,
  loading,
  watchMonth,
} = useCalendar();

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const userId = ref<number>();

/** 查询当前月份的排班日历，按选中人员过滤 */
function doFetch() {
  if (!userId.value) {
    return;
  }
  fetchCalendar({ queryType: 'USER', userId: userId.value });
}

/** 查询按钮 / 下拉选人后刷新日历 */
function onUserQuery() {
  doFetch();
}

/** 监听月份切换，重新加载当月排班 */
watchMonth(() => {
  if (userId.value) {
    doFetch();
  }
});

/** 初始化 */
onMounted(() => {
  // 人员列表由 ApiSelect 独立加载，假期接口无权限或异常时不阻断人员排班查询
  void loadHolidays();
});
</script>

<template>
  <div>
    <!-- 顶部：人员选择 -->
    <ElForm :inline="true" class="mb-2.5">
      <ElFormItem label="人员">
        <ApiSelect
          v-model="userId"
          :api="getSimpleUserList"
          label-field="nickname"
          value-field="id"
          clearable
          filterable
          placeholder="请输入人员姓名搜索"
          class="!w-[200px]"
          @change="onUserQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton type="primary" @click="onUserQuery">
          <IconifyIcon icon="lucide:search" class="mr-1" />
          查询
        </ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 日历 -->
    <CalendarPanel
      v-model:current-date="currentDate"
      :calendar-day-map="calendarDayMap"
      :holiday-set="holidaySet"
      :loading="loading"
    />
  </div>
</template>
