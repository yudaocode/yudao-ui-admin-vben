<!-- 固件详情页 -->
<script lang="ts" setup>
import type { IotOtaFirmwareRespVO } from '#/api/iot/ota/firmware';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';
import { parseId } from '@vben/utils';

import { getOtaFirmware } from '#/api/iot/ota/firmware';
import { getOtaTaskRecordStatusStatistics } from '#/api/iot/ota/task/record';

import { OtaTaskList, UpgradeStatistics } from '../../task/components';
import FirmwareInfo from './modules/info.vue';

const route = useRoute();

const firmwareId = ref(parseId(route.params.id) as number);
const firmwareLoading = ref(false);
const detailData = ref<IotOtaFirmwareRespVO>();

const firmwareStatisticsLoading = ref(false);
const firmwareStatistics = ref<Record<string, number>>({});

/** 加载固件详情 */
async function getDetail() {
  firmwareLoading.value = true;
  try {
    detailData.value = (await getOtaFirmware(firmwareId.value)) ?? undefined;
  } finally {
    firmwareLoading.value = false;
  }
}

/** 加载升级统计 */
async function getStatistics() {
  firmwareStatisticsLoading.value = true;
  try {
    firmwareStatistics.value = await getOtaTaskRecordStatusStatistics(
      firmwareId.value,
    );
  } finally {
    firmwareStatisticsLoading.value = false;
  }
}

/** 初始化 */
onMounted(() => {
  if (!firmwareId.value) {
    return;
  }
  getDetail();
  getStatistics();
});
</script>

<template>
  <Page>
    <!-- 固件信息 -->
    <FirmwareInfo :firmware="detailData" :loading="firmwareLoading" />
    <!-- 升级设备统计 -->
    <div class="mt-4">
      <UpgradeStatistics
        :loading="firmwareStatisticsLoading"
        :statistics="firmwareStatistics"
      />
    </div>
    <!-- 任务管理 -->
    <div v-if="detailData?.productId" class="mt-4">
      <OtaTaskList
        :firmware-id="firmwareId"
        :product-id="detailData.productId"
        @success="getStatistics"
      />
    </div>
  </Page>
</template>
