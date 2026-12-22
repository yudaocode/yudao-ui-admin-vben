<!-- 设备下拉选择器组件 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '#/api/iot/device/device';

import { ref, watch } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleDeviceList } from '#/api/iot/device/device';

defineOptions({ name: 'DeviceSelect' });

const props = defineProps<{
  modelValue?: number;
  productId?: number; // 所属产品编号，为空时不能选择设备
}>();

const emit = defineEmits<{
  change: [value?: number];
  'update:modelValue': [value?: number];
}>();

const loading = ref(false);
const deviceList = ref<IotDeviceRespVO[]>([]); // 所属产品下的设备

/** 处理选择变化 */
function handleChange(value: any) {
  emit('update:modelValue', value as number | undefined);
  emit('change', value as number | undefined);
}

/** 加载设备列表 */
async function getDeviceList() {
  const productId = props.productId;
  deviceList.value = [];
  loading.value = !!productId;
  if (!productId) {
    return;
  }
  try {
    const list = (await getSimpleDeviceList(undefined, productId)) || [];
    // 等待期间切换或清空了产品：丢弃响应，避免选到其它产品的设备
    if (productId === props.productId) {
      deviceList.value = list;
    }
  } finally {
    if (productId === props.productId) {
      loading.value = false;
    }
  }
}

/** 获取已加载的设备 */
function getDevice(id?: number) {
  return deviceList.value.find((item) => item.id === id);
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return getDevice(id)?.deviceName ?? '';
}

/** 监听所属产品变化，重新加载设备列表 */
watch(() => props.productId, getDeviceList, { immediate: true });

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getDevice });
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :disabled="!productId"
    :loading="loading"
    placeholder="请选择设备"
    clearable
    filterable
    class="w-full"
    @change="handleChange"
  >
    <ElOption
      v-for="device in deviceList"
      :key="device.id"
      :label="device.deviceName"
      :value="device.id"
    />
  </ElSelect>
</template>
