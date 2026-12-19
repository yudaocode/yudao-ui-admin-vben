<script setup lang="ts">
import type { OperateLogProps } from './typing';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel, getDictObj } from '@vben/hooks';
import { formatDateTime } from '@vben/utils';

import { ElEmpty, ElTag, ElTimeline, ElTimelineItem } from 'element-plus';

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
    <ElTimeline v-if="logList.length > 0">
      <ElTimelineItem v-for="log in logList" :key="log.id" class="!pb-3">
        <template #dot>
          <span
            :style="{ backgroundColor: getUserTypeColor(log.userType) }"
            class="-ml-[2px] -mt-[1px] flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white"
          >
            {{ getDictLabel(DICT_TYPE.USER_TYPE, log.userType)[0] }}
          </span>
        </template>
        <!-- 窄屏（< sm）明细换到第二行占满宽度，其余宽度三列不换行 -->
        <div
          class="ml-2 flex flex-wrap items-start gap-x-2 gap-y-1 leading-6 sm:flex-nowrap"
        >
          <span class="w-[140px] shrink-0 text-[13px] text-gray-400">
            {{ formatDateTime(log.createTime) }}
          </span>
          <ElTag
            :title="log.userName"
            type="success"
            class="operate-log-user !mr-0 max-w-[min(160px,calc(100%_-_148px))] shrink-0"
          >
            {{ log.userName }}
          </ElTag>
          <span
            class="min-w-0 basis-full [overflow-wrap:anywhere] sm:flex-1 sm:basis-0"
          >
            {{ log.action }}
          </span>
        </div>
      </ElTimelineItem>
    </ElTimeline>
    <ElEmpty v-else-if="!loading" :image-size="80" description="暂无操作日志" />
  </div>
</template>

<style scoped>
.operate-log-user :deep(.el-tag__content) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
