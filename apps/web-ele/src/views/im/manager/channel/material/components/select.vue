<script lang="ts" setup>
import type { ImChannelMaterialRespVO } from '#/api/im/manager/channel/material';

import { computed, ref, watch } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleManagerChannelMaterialList } from '#/api/im/manager/channel/material';

defineOptions({ name: 'ImManagerMaterialSelect' });

const props = withDefaults(
  defineProps<{
    channelId?: number;
    clearable?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    clearable: true,
    channelId: undefined,
    modelValue: undefined,
    placeholder: '请选择素材',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined];
}>();

const loading = ref(false);
const materialList = ref<ImChannelMaterialRespVO[]>([]);

const value = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});

const options = computed(() =>
  materialList.value.map((item) => ({ label: item.title, value: item.id })),
);

/** 按频道加载素材 */
async function loadMaterialList(channelId?: number) {
  emit('update:modelValue', undefined);
  materialList.value = [];
  if (!channelId) {
    return;
  }
  loading.value = true;
  try {
    materialList.value = await getSimpleManagerChannelMaterialList(channelId);
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return materialList.value.find((item) => item.id === id)?.title ?? '';
}

watch(() => props.channelId, loadMaterialList, { immediate: true });

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="value"
    :clearable="clearable"
    :disabled="!channelId"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
  >
    <ElOption
      v-for="item in options"
      :key="item.value"
      :label="item.label"
      :value="item.value"
    />
  </ElSelect>
</template>
