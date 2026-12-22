<script lang="ts" setup>
import type { Ref } from 'vue';

import type { IotProductRespVO } from '#/api/iot/product/product';
import type { IotDataSinkDeviceConfig } from '#/api/iot/rule/data/sink';

import { computed, onMounted, ref } from 'vue';

import {
  DeviceTypeEnum,
  IotDataSinkDeviceProtocolTips,
  IotDataSinkTypeEnum,
  ProtocolTypeEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { isEmpty } from '@vben/utils';

import { useClipboard, useVModel } from '@vueuse/core';
import {
  ElButton,
  ElFormItem,
  ElInput,
  ElMessage,
  ElTooltip,
} from 'element-plus';

import { DeviceSelect } from '#/views/iot/device/device/components';
import { ProductSelect } from '#/views/iot/product/product/components';

const props = defineProps<{ modelValue: any }>();
const emit = defineEmits<{ 'update:modelValue': [value: any] }>();
const config = useVModel(
  props,
  'modelValue',
  emit,
) as Ref<IotDataSinkDeviceConfig>;

const productSelectRef = ref<InstanceType<typeof ProductSelect>>();
const deviceSelectRef = ref<InstanceType<typeof DeviceSelect>>();
const { copy } = useClipboard({ legacy: true });

const selectedProduct = computed(() =>
  productSelectRef.value?.getProduct(config.value.productId),
);
const selectedDevice = computed(() =>
  deviceSelectRef.value?.getDevice(config.value.deviceId),
);
const protocolTip = computed(
  () =>
    IotDataSinkDeviceProtocolTips[selectedProduct.value?.protocolType ?? ''],
);
const isCoap = computed(
  () => selectedProduct.value?.protocolType === ProtocolTypeEnum.COAP,
);
/** 设备接收消息的地址：MQTT、EMQX 为订阅 Topic，CoAP 为观察地址，其他协议没有 */
const receiveAddress = computed(() => {
  if (!selectedProduct.value || !selectedDevice.value) {
    return '';
  }
  const { productKey, protocolType } = selectedProduct.value;
  const { deviceName } = selectedDevice.value;
  switch (protocolType) {
    case ProtocolTypeEnum.COAP: {
      return `/message/${productKey}/${deviceName}`;
    }
    case ProtocolTypeEnum.EMQX:
    case ProtocolTypeEnum.MQTT: {
      return `/sys/${productKey}/${deviceName}/thing/message/forward`;
    }
    default: {
      return '';
    }
  }
});
const showDeviceTip = computed(
  () => !!protocolTip.value && !receiveAddress.value,
); // 没有接收地址时，说明放在目标设备框内

/** 过滤可转发的产品：只保留支持转发的协议；网关子设备没有自己的连接，不能作为目标 */
function filterProduct(product: IotProductRespVO) {
  return (
    !!IotDataSinkDeviceProtocolTips[product.protocolType ?? ''] &&
    product.deviceType !== DeviceTypeEnum.GATEWAY_SUB
  );
}

/** 处理目标产品切换 */
function handleProductChange() {
  // 清空目标设备
  config.value.deviceId = undefined;
}

/** 复制接收地址 */
async function handleCopy() {
  await copy(receiveAddress.value);
  ElMessage.success('复制成功');
}

/** 初始化默认配置 */
onMounted(() => {
  if (!isEmpty(config.value)) {
    return;
  }
  config.value = {
    type: `${IotDataSinkTypeEnum.DEVICE}`,
    productId: undefined,
    deviceId: undefined,
  };
});
</script>

<template>
  <ElFormItem
    prop="config.productId"
    :rules="[
      { required: true, message: '目标产品不能为空', trigger: 'change' },
    ]"
    label="目标产品"
  >
    <ProductSelect
      ref="productSelectRef"
      v-model="config.productId"
      :filter="filterProduct"
      placeholder="请选择目标产品"
      show-protocol
      @change="handleProductChange"
    />
  </ElFormItem>
  <ElFormItem
    prop="config.deviceId"
    :rules="[
      { required: true, message: '目标设备不能为空', trigger: 'change' },
    ]"
    label="目标设备"
  >
    <div class="relative w-full">
      <DeviceSelect
        ref="deviceSelectRef"
        v-model="config.deviceId"
        :class="{ '[&_.el-select__wrapper]:!pr-9': showDeviceTip }"
        :product-id="config.productId"
        placeholder="请选择目标设备"
      />
      <ElTooltip
        v-if="showDeviceTip"
        placement="top"
        :trigger="['hover', 'focus']"
      >
        <template #content>
          <div class="max-w-80 leading-5">{{ protocolTip }}</div>
        </template>
        <span
          aria-label="目标设备说明"
          class="absolute right-3 top-0 z-[1] inline-flex h-full cursor-help items-center text-muted-foreground"
          tabindex="0"
        >
          <IconifyIcon icon="ep:question-filled" />
        </span>
      </ElTooltip>
    </div>
  </ElFormItem>
  <ElFormItem v-if="receiveAddress" :label="isCoap ? '观察地址' : '订阅 Topic'">
    <ElInput :model-value="receiveAddress" readonly>
      <template #suffix>
        <ElTooltip placement="top" :trigger="['hover', 'focus']">
          <template #content>
            <div class="max-w-80 leading-5">{{ protocolTip }}</div>
          </template>
          <span
            aria-label="接收地址说明"
            class="inline-flex cursor-help"
            tabindex="0"
          >
            <IconifyIcon icon="ep:question-filled" />
          </span>
        </ElTooltip>
      </template>
      <template #append>
        <ElButton @click="handleCopy">复制</ElButton>
      </template>
    </ElInput>
  </ElFormItem>
</template>
