<script lang="ts" setup>
import type { MpTagSimpleRespVO } from '#/api/mp/tag';

import { computed, ref, watch } from 'vue';

import { Select } from 'ant-design-vue';

import { getSimpleTagList } from '#/api/mp/tag';

defineOptions({ name: 'MpTagSelect' });

const props = withDefaults(
  defineProps<{
    accountId?: number; // 公众号编号，未选时不加载标签
    multiple?: boolean;
    options?: MpTagSimpleRespVO[]; // 父级已加载的同公众号标签，传入（含空数组）时不再查询
    placeholder?: string;
  }>(),
  {
    accountId: undefined,
    multiple: false,
    options: undefined,
    placeholder: '请选择标签',
  },
);

const modelValue = defineModel<number | number[]>(); // 公众号平台的标签编号 tagId

const loading = ref(false);
const tagList = ref<MpTagSimpleRespVO[]>([]);
const selectOptions = computed(() =>
  (props.options ?? tagList.value).map((tag) => ({
    label: tag.name,
    value: tag.tagId,
  })),
);

/** 加载当前公众号的标签选项 */
async function getList() {
  tagList.value = [];
  if (props.options !== undefined || !props.accountId) {
    return;
  }
  loading.value = true;
  try {
    tagList.value = await getSimpleTagList(props.accountId);
  } finally {
    loading.value = false;
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value;
  const tags = props.options ?? tagList.value;
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => tags.find((item) => item.tagId === id)?.name)
    .filter(Boolean)
    .join('、');
}

watch(() => props.accountId, getList, { immediate: true });

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    v-model:value="modelValue"
    :loading="loading"
    :mode="multiple ? 'multiple' : undefined"
    :options="selectOptions"
    :placeholder="placeholder"
    allow-clear
    class="w-full"
    option-filter-prop="label"
  />
</template>
