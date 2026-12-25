<!-- 设备下拉选择器组件 -->
<script lang="ts" setup>
import type { IotDeviceRespVO } from '#/api/iot/device/device';

import { computed, ref, watch } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleDeviceList } from '#/api/iot/device/device';

defineOptions({ name: 'DeviceSelect' });

const props = defineProps<{
  allowAll?: boolean; // 未选产品时是否可选全部设备，用于搜索；默认必须先选产品
  disabled?: boolean;
  modelValue?: number | number[]; // 多选时是编号数组
  options?: IotDeviceRespVO[]; // 父级已加载的设备，传入后（含空数组）不再按产品查询
  productId?: number; // 所属产品编号
}>();

const emit = defineEmits<{
  change: [value?: number | number[]];
  'update:modelValue': [value?: number | number[]];
}>();

const loading = ref(false);
const loadedList = ref<IotDeviceRespVO[]>([]); // 所属产品下的设备
const deviceList = computed(() => props.options ?? loadedList.value);

/** 处理选择变化 */
function handleChange(value: any) {
  emit('update:modelValue', value as number | number[] | undefined);
  emit('change', value as number | number[] | undefined);
}

/** 加载设备列表 */
async function getDeviceList() {
  if (props.options) {
    return;
  }
  const productId = props.productId;
  loadedList.value = [];
  const enabled = !!productId || !!props.allowAll;
  loading.value = enabled;
  if (!enabled) {
    return;
  }
  try {
    const list = (await getSimpleDeviceList(undefined, productId)) || [];
    // 等待期间切换或清空了产品：丢弃响应，避免选到其它产品的设备
    if (productId === props.productId) {
      loadedList.value = list;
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
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => getDevice(id)?.deviceName)
    .filter(Boolean)
    .join('、');
}

/** 监听所属产品变化，重新加载设备列表 */
watch(() => props.productId, getDeviceList, { immediate: true });

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getDevice });
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    :disabled="disabled || (!options && !productId && !allowAll)"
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
