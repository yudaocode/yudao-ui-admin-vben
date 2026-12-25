<!-- IoT 告警配置选择器 -->
<script lang="ts" setup>
import type { IotAlertConfigRespVO } from '#/api/iot/alert/config';

import { onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleAlertConfigList } from '#/api/iot/alert/config';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'IotAlertConfigSelect' });

const props = defineProps<{
  status?: number; // 只查询该状态的告警配置，参见 CommonStatusEnum 枚举；不传时查询全部
}>();

const modelValue = defineModel<number>();

const loading = ref(false);
const list = ref<IotAlertConfigRespVO[]>([]); // 告警配置列表

/** 加载告警配置列表 */
async function getList() {
  loading.value = true;
  try {
    list.value = await getSimpleAlertConfigList(props.status);
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return list.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :loading="loading"
    class="w-full"
    filterable
    placeholder="请选择告警配置"
  >
    <ElOption
      v-for="item in buildStatusOptions(list)"
      :key="item.id"
      :disabled="item.disabled"
      :label="item.name"
      :value="item.id"
    />
  </ElSelect>
</template>
