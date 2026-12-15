<script lang="ts" setup>
import type { OaLeaveApplyRespVO } from '#/api/oa/leave';

import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { BpmProcessInstanceStatus, DICT_TYPE } from '@vben/constants';
import { parseId } from '@vben/utils';

import { ElTag } from 'element-plus';

import { getLeaveApply } from '#/api/oa/leave';
import { useDescription } from '#/components/description';
import { DictTag } from '#/components/dict-tag';
import { FileUpload } from '#/components/upload';

import { useDetailSchema } from '../data';

defineOptions({ name: 'OaLeaveApplyDetail' });

const props = defineProps<{ id?: number | string }>(); // 请假申请编号，BPM 通过业务编号传入

const route = useRoute();
const detailLoading = ref(false); // 详情的加载中
const detailData = ref<OaLeaveApplyRespVO>(); // 详情数据

const [Descriptions] = useDescription({
  border: true,
  column: 2,
  schema: useDetailSchema(),
});

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.params.id || route.query.id);
  if (!id) {
    return;
  }
  detailLoading.value = true;
  try {
    detailData.value = await getLeaveApply(id);
  } finally {
    detailLoading.value = false;
  }
}

/** 初始化及切换申请 */
watch(
  () => props.id || route.params.id || route.query.id,
  () => {
    getInfo();
  },
  { immediate: true },
);
</script>

<template>
  <div v-loading="detailLoading">
    <Descriptions :data="detailData">
      <template #reason="{ data }">
        <span class="whitespace-pre-wrap break-words">
          {{ data?.reason || '-' }}
        </span>
      </template>
      <template #fileUrls="{ data }">
        <FileUpload
          :model-value="data?.fileUrls || []"
          disabled
          :show-description="false"
        />
      </template>
      <template #status="{ data }">
        <ElTag
          v-if="data?.status === BpmProcessInstanceStatus.NOT_START"
          type="info"
        >
          未提交
        </ElTag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="data?.status ?? ''"
        />
      </template>
    </Descriptions>
  </div>
</template>
