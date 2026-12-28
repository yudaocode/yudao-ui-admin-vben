<!-- 邮箱账号选择 -->
<script lang="ts" setup>
import type { OaMailAccountRespVO } from '#/api/oa/mail/account';

import { ElOption, ElSelect } from 'element-plus';

defineOptions({ name: 'OaMailAccountSelect' });

const props = defineProps<{
  accounts: OaMailAccountRespVO[];
  disabled?: boolean;
}>();

const emit = defineEmits<{ change: [] }>();

const selectValue = defineModel<number>(); // 当前邮箱账号编号

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : selectValue.value;
  return props.accounts.find((item) => item.id === id)?.mail ?? '';
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <ElSelect
    v-model="selectValue"
    placeholder="请选择邮箱账号"
    :disabled="disabled"
    filterable
    class="w-full"
    @change="emit('change')"
  >
    <ElOption
      v-for="account in accounts"
      :key="account.id"
      :label="account.mail"
      :value="account.id!"
    />
  </ElSelect>
</template>
