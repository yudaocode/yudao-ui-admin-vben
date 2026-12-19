<script lang="ts" setup>
import type { MesDvSubjectRespVO } from '#/api/mes/dv/subject';

import { computed, onMounted, ref, watch } from 'vue';

import { CommonStatusEnum } from '@vben/constants';
import { parseId } from '@vben/utils';

import { ElButton, ElOption, ElSelect } from 'element-plus';

import { getSubject, getSubjectPage } from '#/api/mes/dv/subject';

defineOptions({ name: 'DvSubjectSelect' });

const props = withDefaults(
  defineProps<{
    clearable?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
    type?: number;
  }>(),
  {
    clearable: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择项目',
    type: undefined,
  },
);
const emit = defineEmits<{
  change: [row?: MesDvSubjectRespVO];
  'update:modelValue': [value?: number];
}>();
const list = ref<MesDvSubjectRespVO[]>([]); // 项目搜索结果
const total = ref(0);
const loading = ref(false);
const pageNo = ref(1);
const keyword = ref<string>(); // 搜索的项目名称
const selectedItem = ref<MesDvSubjectRespVO>(); // 当前选中项目
const options = computed(() => {
  const result: Array<MesDvSubjectRespVO & { disabled?: boolean }> = [
    ...list.value,
  ];
  // 当前选中项不在搜索结果中时补充回显；历史数据绑定的已禁用或其它类型项目禁止重新选择
  const current = selectedItem.value;
  if (current && !result.some((item) => item.id === current.id)) {
    result.push({
      ...current,
      disabled:
        current.status !== CommonStatusEnum.ENABLE ||
        (!!props.type && current.type !== props.type),
    });
  }
  // 同名项目用编码区分
  return result.map((item) => ({
    ...item,
    label: item.name ? `${item.name}（${item.code}）` : item.code,
  }));
});

/** 加载启用且类型匹配的项目分页，第一页替换列表，后续页追加 */
async function getList() {
  loading.value = true;
  try {
    const data = await getSubjectPage({
      pageNo: pageNo.value,
      pageSize: 20,
      name: keyword.value,
      type: props.type,
      status: CommonStatusEnum.ENABLE,
    });
    list.value = pageNo.value === 1 ? data.list : [...list.value, ...data.list];
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

/** 按名称搜索项目 */
function handleSearch(name?: string) {
  keyword.value = name;
  pageNo.value = 1;
  getList();
}

/** 加载下一页项目 */
function handleLoadMore() {
  pageNo.value++;
  getList();
}

/** 根据项目编号回显选择器 */
async function resolveItemById(id: number | undefined) {
  if (!id) {
    selectedItem.value = undefined;
    return;
  }
  if (selectedItem.value?.id === id) {
    return;
  }
  selectedItem.value = await getSubject(id);
}

watch(
  () => props.modelValue,
  (value) => {
    resolveItemById(value);
  },
  { immediate: true },
);

/** 处理选择变化 */
function handleChange(value: number | string | undefined) {
  const subjectId = parseId(value);
  selectedItem.value = options.value.find((item) => item.id === subjectId);
  emit('update:modelValue', subjectId);
  emit('change', selectedItem.value);
}

/** 初始化 */
onMounted(() => handleSearch());
</script>

<template>
  <ElSelect
    :clearable="clearable"
    :disabled="disabled"
    :model-value="modelValue"
    :placeholder="placeholder"
    :remote-method="handleSearch"
    class="w-full"
    filterable
    remote
    @change="handleChange"
  >
    <ElOption
      v-for="item in options"
      :key="item.id"
      :disabled="item.disabled"
      :label="item.label"
      :value="item.id"
    />
    <template v-if="list.length < total" #footer>
      <ElButton
        :loading="loading"
        class="w-full"
        link
        type="primary"
        @click="handleLoadMore"
      >
        加载更多
      </ElButton>
    </template>
  </ElSelect>
</template>
