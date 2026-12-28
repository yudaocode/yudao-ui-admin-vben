<!-- 系统用户选择器：下拉单选、多选，支持按昵称搜索 -->
<script lang="ts" setup>
import type { UserSimpleRespVO } from '#/api/system/user';

import { computed, onMounted, ref } from 'vue';

import { ElOption, ElSelect } from 'element-plus';

import { getSimpleUserList } from '#/api/system/user';

defineOptions({ name: 'UserSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options?: UserSimpleRespVO[]; // 父级已加载的用户列表，传入后（含空数组）不再自查
    placeholder?: string;
  }>(),
  {
    options: undefined,
    placeholder: '请选择用户',
  },
);

const selectValue = defineModel<number | number[]>();
const loading = ref(false);
const loadedList = ref<UserSimpleRespVO[]>([]); // 未传 options 时自查的用户列表
const list = computed(() => props.options ?? loadedList.value);

/** 格式化选中值 */
function format(...args: [value?: number | number[]]) {
  const value = args.length > 0 ? args[0] : selectValue.value;
  return (Array.isArray(value) ? value : [value])
    .map((id) => list.value.find((item) => item.id === id)?.nickname)
    .filter(Boolean)
    .join('、');
}

/** 初始化 */
onMounted(async () => {
  if (props.options !== undefined) {
    return;
  }
  loading.value = true;
  try {
    loadedList.value = await getSimpleUserList();
  } finally {
    loading.value = false;
  }
});

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :loading="loading"
    :placeholder="placeholder"
    class="w-full"
    filterable
  >
    <ElOption
      v-for="item in list"
      :key="item.id"
      :label="item.nickname"
      :value="item.id"
    />
  </ElSelect>
</template>
