<!-- 还车申请详情页 -->
<script lang="ts" setup>
import type { OaVehicleReturnRespVO } from '#/api/oa/vehicle/return';

import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { ContentWrap } from '@vben/common-ui';

import { Spin } from 'antdv-next';

import { getVehicleReturn } from '#/api/oa/vehicle/return';
import { useDescription } from '#/components/description';
import { FileUpload } from '#/components/upload';

import { useDetailSchema } from './data';

defineOptions({ name: 'OaVehicleReturnBusinessDetail' });

const props = defineProps<{ id?: number | string }>();

const { query } = useRoute(); // 查询参数
const detailLoading = ref(false); // 详情加载中
const detailData = ref<Partial<OaVehicleReturnRespVO>>({ fileUrls: [] }); // 申请详情

const [Descriptions] = useDescription({
  bordered: true,
  column: 2,
  schema: useDetailSchema(),
});

/** 获得申请详情 */
async function getInfo() {
  const id = props.id || query.id;
  if (!id) {
    return;
  }
  detailLoading.value = true;
  detailData.value = { fileUrls: [] };
  try {
    // 查询申请详情，BPM 通过业务编号传入 id
    detailData.value = await getVehicleReturn(id as number);
  } finally {
    detailLoading.value = false;
  }
}

watch(
  () => props.id || query.id,
  () => {
    getInfo();
  },
  { immediate: true },
);
</script>

<template>
  <ContentWrap>
    <Spin :spinning="detailLoading" description="加载中...">
      <Descriptions :data="detailData">
        <template #fileUrls="{ data }">
          <FileUpload
            :model-value="data?.fileUrls || []"
            disabled
            :max-number="5"
          />
        </template>
      </Descriptions>
    </Spin>
  </ContentWrap>
</template>
