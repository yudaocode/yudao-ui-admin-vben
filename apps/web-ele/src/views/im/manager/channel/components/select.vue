<script lang="ts" setup>
import type { ImChannelRespVO } from '#/api/im/manager/channel';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleChannelList } from '#/api/im/manager/channel';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ImManagerChannelSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择频道',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const channelList = ref<ImChannelRespVO[]>([]);

const value = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});

const options = computed(() =>
  buildStatusOptions(channelList.value).map((item) => ({
    label: item.name,
    value: item.id,
    disabled: item.disabled,
  })),
);

/** 加载频道列表 */
async function loadChannelList() {
  loading.value = true;
  try {
    channelList.value = await getSimpleChannelList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return channelList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(loadChannelList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="value"
    :clearable="clearable"
    :disabled="disabled"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
  >
    <ElOption
      v-for="item in options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
