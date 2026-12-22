<!-- 设备详情页 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '#/api/iot/device/device';
import type { IotProductRespVO } from '#/api/iot/product/product';
import type { IotThingModelRespVO } from '#/api/iot/thing-model';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { Page } from '@vben/common-ui';
import { DeviceTypeEnum, ProtocolTypeEnum } from '@vben/constants';
import { parseId } from '@vben/utils';

import { ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { getDevice } from '#/api/iot/device/device';
import { getProduct } from '#/api/iot/product/product';
import { getThingModelList } from '#/api/iot/thing-model';

import DeviceDetailConfig from './modules/config.vue';
import DeviceDetailsHeader from './modules/header.vue';
import DeviceDetailsInfo from './modules/info.vue';
import DeviceDetailsMessage from './modules/message.vue';
import DeviceModbusConfig from './modules/modbus-config.vue';
import DeviceOpcUaConfig from './modules/opcua-config.vue';
import DeviceDetailsShadow from './modules/shadow.vue';
import DeviceDetailsSimulator from './modules/simulator.vue';
import DeviceDetailsSubDevice from './modules/sub-device.vue';
import DeviceDetailsThingModel from './modules/thing-model.vue';

const route = useRoute();
const router = useRouter();
const { hasAccessByCodes } = useAccess();

const id = parseId(route.params.id) as number;
const loading = ref(true);
const product = ref<IotProductRespVO>();
const detailData = ref<IotDeviceRespVO>();
const activeTab = ref('info');
const thingModelList = ref<IotThingModelRespVO[]>([]);

/** 加载设备详情 */
async function getDetail(deviceId: number) {
  loading.value = true;
  try {
    detailData.value = await getDevice(deviceId);
    await getProductData(detailData.value.productId);
    await loadThingModelList(detailData.value.productId);
  } catch {
    // 不阻断页签参数的处理
  } finally {
    loading.value = false;
  }
}

/** 加载产品详情 */
async function getProductData(productId: number) {
  try {
    const data = await getProduct(productId);
    if (data) {
      product.value = data;
    }
  } catch {
    // 产品加载失败不阻断物模型加载
  }
}

/** 加载物模型列表 */
async function loadThingModelList(productId: number) {
  try {
    const data = await getThingModelList({ productId });
    thingModelList.value = data || [];
  } catch {
    thingModelList.value = [];
  }
}

/** 初始化 */
onMounted(async () => {
  if (!id) {
    ElMessage.warning('参数错误，设备不能为空！');
    router.back();
    return;
  }

  await getDetail(id);

  // 处理 tab 参数
  const { tab } = route.query;
  if (tab) {
    activeTab.value = tab as string;
  }
});
</script>
<template>
  <Page>
    <DeviceDetailsHeader
      v-if="detailData && product"
      :device="detailData"
      :loading="loading"
      :product="product"
      @refresh="() => getDetail(id)"
    />

    <ElTabs v-model="activeTab" class="mt-4">
      <ElTabPane name="info" label="设备信息">
        <DeviceDetailsInfo
          v-if="activeTab === 'info' && detailData?.id && product"
          :device="detailData"
          :product="product"
        />
      </ElTabPane>
      <ElTabPane name="model" label="物模型数据">
        <DeviceDetailsThingModel
          v-if="activeTab === 'model' && detailData?.id"
          :device-id="detailData.id"
          :thing-model-list="thingModelList"
        />
      </ElTabPane>
      <ElTabPane
        v-if="product?.deviceType === DeviceTypeEnum.GATEWAY"
        name="subDevice"
        label="子设备管理"
      >
        <DeviceDetailsSubDevice
          v-if="activeTab === 'subDevice' && detailData?.id"
          :device-id="detailData.id"
        />
      </ElTabPane>
      <ElTabPane name="log" label="设备消息">
        <DeviceDetailsMessage
          v-if="activeTab === 'log' && detailData?.id"
          :device-id="detailData.id"
        />
      </ElTabPane>
      <ElTabPane
        v-if="hasAccessByCodes(['iot:device:shadow-query'])"
        name="shadow"
        label="设备影子"
      >
        <DeviceDetailsShadow
          v-if="activeTab === 'shadow' && detailData?.id"
          :device-id="detailData.id"
          :thing-model-list="thingModelList"
        />
      </ElTabPane>
      <ElTabPane name="simulator" label="模拟设备">
        <DeviceDetailsSimulator
          v-if="activeTab === 'simulator' && detailData?.id && product"
          :device="detailData"
          :product="product"
          :thing-model-list="thingModelList"
        />
      </ElTabPane>
      <ElTabPane name="config" label="设备配置">
        <DeviceDetailConfig
          v-if="activeTab === 'config' && detailData?.id"
          :device="detailData"
          @success="() => getDetail(id)"
        />
      </ElTabPane>
      <ElTabPane
        v-if="
          [
            ProtocolTypeEnum.MODBUS_TCP_CLIENT,
            ProtocolTypeEnum.MODBUS_TCP_SERVER,
          ].includes(product?.protocolType as ProtocolTypeEnum)
        "
        name="modbus"
        label="Modbus 配置"
      >
        <DeviceModbusConfig
          v-if="activeTab === 'modbus' && detailData?.id && product"
          :device="detailData"
          :product="product"
          :thing-model-list="thingModelList"
        />
      </ElTabPane>
      <ElTabPane
        v-if="product?.protocolType === ProtocolTypeEnum.OPC_UA_CLIENT"
        name="opcua"
        label="OPC UA 配置"
      >
        <DeviceOpcUaConfig
          v-if="activeTab === 'opcua' && detailData?.id"
          :device="detailData"
          :thing-model-list="thingModelList"
        />
      </ElTabPane>
    </ElTabs>
  </Page>
</template>
