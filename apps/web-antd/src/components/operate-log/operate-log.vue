<script setup lang="ts">
import type { OperateLogProps } from './typing';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel, getDictObj } from '@vben/hooks';
import { formatDateTime } from '@vben/utils';

import { Empty, Tag, Timeline } from 'ant-design-vue';

defineOptions({ name: 'OperateLog' });

withDefaults(defineProps<OperateLogProps>(), {
  loading: false,
  logList: () => [],
});

/** 获得 userType 颜色 */
function getUserTypeColor(userType: number) {
  const dict = getDictObj(DICT_TYPE.USER_TYPE, userType);
  switch (dict?.colorType) {
    case 'danger': {
      return '#F56C6C';
    }
    case 'info': {
      return '#909399';
    }
    case 'success': {
      return '#67C23A';
    }
    case 'warning': {
      return '#E6A23C';
    }
  }
  return '#409EFF';
}
</script>

<template>
  <div class="pt-5">
    <Timeline v-if="logList.length > 0">
      <Timeline.Item v-for="log in logList" :key="log.id">
        <template #dot>
          <span
            :style="{ backgroundColor: getUserTypeColor(log.userType) }"
            class="flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white"
          >
            {{ getDictLabel(DICT_TYPE.USER_TYPE, log.userType)[0] }}
          </span>
        </template>
        <!-- 窄屏（< sm）明细换到第二行占满宽度，其余宽度三列不换行 -->
        <div
          class="ml-2 flex flex-wrap items-start gap-x-2 gap-y-1 leading-[22px] sm:flex-nowrap"
        >
          <span class="w-[140px] shrink-0 text-[13px] text-gray-400">
            {{ formatDateTime(log.createTime) }}
          </span>
          <Tag
            :title="log.userName"
            color="success"
            class="!mr-0 max-w-[min(160px,calc(100%_-_148px))] shrink-0 truncate"
          >
            {{ log.userName }}
          </Tag>
          <span
            class="min-w-0 basis-full [overflow-wrap:anywhere] sm:flex-1 sm:basis-0"
          >
            {{ log.action }}
          </span>
        </div>
      </Timeline.Item>
    </Timeline>
    <Empty
      v-else-if="!loading"
      :image="Empty.PRESENTED_IMAGE_SIMPLE"
      description="暂无操作日志"
    />
  </div>
</template>
