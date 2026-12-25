<!-- 系统短信渠道选择器 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import { ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getSimpleSmsChannelList } from '#/api/system/sms/channel';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'SystemSmsChannelSelect', inheritAttrs: false });

const props = defineProps<{
  allowDisabled?: boolean; // 停用项是否可选，用于搜索历史数据
}>();

const modelValue = defineModel<number>(); // 短信渠道编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();

/** 加载短信渠道选项 */
async function loadSmsChannelOptions() {
  const list = await getSimpleSmsChannelList();
  return props.allowDisabled ? list : buildStatusOptions(list);
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return options.find((option) => option.value === id)?.label ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadSmsChannelOptions"
    label-field="signature"
    value-field="id"
  />
</template>
