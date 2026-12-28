<script setup lang="ts">
import type { ThemeConfig } from 'antdv-next';

import type { OperateLogProps } from './typing';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel, getDictObj } from '@vben/hooks';
import { formatDateTime } from '@vben/utils';

import { ConfigProvider, Empty, Tag, Timeline, TimelineItem } from 'antdv-next';

defineOptions({ name: 'OperateLog' });

withDefaults(defineProps<OperateLogProps>(), {
  loading: false,
  logList: () => [],
});

/**
 * 时间线节点放大到 20px，容纳用户类型圆点（默认 10px 会把圆点压扁），竖线随节点居中；只作用于本组件
 * Timeline 基于 Steps 且把最后一条设为当前项，当前项尺寸取 Steps 的 dotCurrentSize，需同步放大
 */
const timelineTheme: ThemeConfig = {
  components: { Steps: { dotCurrentSize: 20 }, Timeline: { dotSize: 20 } },
};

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
    <ConfigProvider v-if="logList.length > 0" :theme="timelineTheme">
      <Timeline>
        <TimelineItem v-for="log in logList" :key="log.id">
          <template #icon>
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
        </TimelineItem>
      </Timeline>
    </ConfigProvider>
    <Empty
      v-else-if="!loading"
      :image="Empty.PRESENTED_IMAGE_SIMPLE"
      description="暂无操作日志"
    />
  </div>
</template>
