<script lang="ts" setup>
import type { HrmRecruitChannelRespVO } from '#/api/hrm/recruit/channel';

import { computed, onMounted, ref } from 'vue';

import { Select } from 'antdv-next';

import { getSimpleRecruitChannelList } from '#/api/hrm/recruit/channel';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'HrmRecruitChannelSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    excludeIds?: number[];
    hideDisabled?: boolean; // 是否隐藏停用渠道，默认置底且不可选
    modelValue?: number;
    placeholder?: string;
    showSearch?: boolean;
  }>(),
  {
    clearable: true,
    disabled: false,
    excludeIds: () => [],
    hideDisabled: false,
    modelValue: undefined,
    placeholder: '请选择招聘渠道',
    showSearch: true,
  },
);

const emit = defineEmits<{
  change: [channel: HrmRecruitChannelRespVO | undefined];
  'update:modelValue': [value: number | undefined];
}>();

const channelList = ref<HrmRecruitChannelRespVO[]>([]);
const loading = ref(false);

const channelOptions = computed(() =>
  buildStatusOptions(
    channelList.value.filter(
      (channel) => !props.excludeIds.includes(channel.id),
    ),
  ).filter((channel) => !props.hideDisabled || !channel.disabled),
);

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    channelOptions.value.find((channel) => channel.id === value),
  );
}

/** 获得招聘渠道列表 */
async function getChannelList() {
  loading.value = true;
  try {
    channelList.value = await getSimpleRecruitChannelList();
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return channelOptions.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getChannelList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-model:value="selectValue"
    :allow-clear="clearable"
    :disabled="disabled"
    :loading="loading"
    :options="
      channelOptions.map((channel) => ({
        disabled: channel.disabled,
        label: channel.name,
        value: channel.id,
      }))
    "
    :placeholder="placeholder"
    :show-search="showSearch"
    class="w-full"
    option-filter-prop="label"
    @change="handleChange"
  />
</template>
