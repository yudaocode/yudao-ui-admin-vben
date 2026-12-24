<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { globalShareState } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Button, Form, FormItem } from 'ant-design-vue';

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
    <Form layout="inline" class="mb-2.5">
      <FormItem label="人员">
        <ApiSelect
          v-model="userId"
          :api="getSimpleUserList"
          label-field="nickname"
          value-field="id"
          allow-clear
          show-search
          placeholder="请输入人员姓名搜索"
          class="!w-[200px]"
          :filter-option="
            (input: string, option: any) =>
              (option?.label ?? '').includes(input)
          "
          @change="onUserQuery"
        />
      </FormItem>
      <FormItem>
        <Button type="primary" @click="onUserQuery">
          <template #icon>
            <IconifyIcon icon="lucide:search" />
          </template>
          查询
        </Button>
      </FormItem>
    </Form>

    <!-- 日历 -->
    <CalendarPanel
      v-model:current-date="currentDate"
      :calendar-day-map="calendarDayMap"
      :holiday-set="holidaySet"
      :loading="loading"
    />
  </div>
</template>
