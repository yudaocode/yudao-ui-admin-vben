<!-- 请假申请详情页 -->
<script lang="ts" setup>
import type { BpmOALeaveRespVO } from '#/api/bpm/oa/leave';

import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { ContentWrap } from '@vben/common-ui';
import { parseId } from '@vben/utils';

import { ElButton } from 'element-plus';

import { getLeave } from '#/api/bpm/oa/leave';
import { useDescription } from '#/components/description';
import { router } from '#/router';

import { useDetailFormSchema } from './data';

const props = defineProps<{
  id: string;
}>();

const { query } = useRoute();

const loading = ref(false);
const detailData = ref<BpmOALeaveRespVO>();
const queryId = computed(() => query.id as string);

const [Descriptions] = useDescription({
  border: true,
  column: 1,
  schema: useDetailFormSchema(),
});

/** 加载请假详情 */
async function getDetailData() {
  const id = parseId(props.id || queryId.value);
  if (!id) return;
  try {
    loading.value = true;
    detailData.value = await getLeave(id);
  } finally {
    loading.value = false;
  }
}

/** 编辑请假 */
function handleUpdate() {
  router.push({
    name: 'OALeaveCreate',
    query: { id: props.id || queryId.value, type: 'update' },
  });
}

/** 初始化 */
onMounted(() => {
  getDetailData();
});
</script>

<template>
  <ContentWrap class="m-2" v-loading="loading" element-loading-text="加载中...">
    <div class="mb-4 flex justify-end">
      <ElButton type="primary" @click="handleUpdate">编辑</ElButton>
    </div>
    <Descriptions :data="detailData" class="mx-4" />
  </ContentWrap>
</template>
