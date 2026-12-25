<!-- 公众号粉丝选择器：按昵称远程搜索 -->
<script lang="ts" setup>
import type { ApiComponentOptionsItem } from '@vben/common-ui';

import type { MpUserRespVO } from '#/api/mp/user';

import { computed, ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { getUserPage } from '#/api/mp/user';

defineOptions({ name: 'MpUserSelect', inheritAttrs: false });

const props = defineProps<{
  accountId?: number; // 所属公众号编号，未传时没有选项
}>();

const modelValue = defineModel<number>(); // 公众号粉丝编号

const ApiSelect = globalShareState.getComponents().ApiSelect; // 当前应用注册的 ApiSelect
const apiSelectRef = ref<{ getOptions: () => ApiComponentOptionsItem[] }>();
const nickname = ref(''); // 昵称关键字
const params = computed(() => ({
  accountId: props.accountId,
  nickname: nickname.value || undefined,
})); // 变化后由 ApiSelect 重新查询

/** 加载公众号粉丝选项 */
async function loadUserOptions() {
  if (!props.accountId) {
    return [];
  }
  const data = await getUserPage({
    pageNo: 1,
    pageSize: 20,
    accountId: props.accountId,
    nickname: nickname.value || undefined,
  });
  return data.list || [];
}

/** 获取选项名称：没有昵称时显示 openid */
function getUserLabel(user: MpUserRespVO) {
  return user.nickname || user.openid;
}

/** 按昵称搜索 */
function handleSearch(value: string) {
  nickname.value = value;
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  const options = apiSelectRef.value?.getOptions() ?? [];
  return String(options.find((option) => option.value === id)?.label ?? '');
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ApiSelect
    ref="apiSelectRef"
    show-search
    :filter-option="false"
    @search="handleSearch"
    v-bind="$attrs"
    v-model="modelValue"
    :api="loadUserOptions"
    :label-fn="getUserLabel"
    :params="params"
    value-field="id"
  />
</template>
