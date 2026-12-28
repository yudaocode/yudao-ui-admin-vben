<script lang="ts" setup>
import type { SelectValue } from 'ant-design-vue/es/select';

import type { MpAccountSimpleRespVO } from '#/api/mp/account';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { message, Select } from 'ant-design-vue';

import { getSimpleAccountList } from '#/api/mp/account';

defineOptions({ name: 'MpAccountSelect' });

const props = withDefaults(
  defineProps<{
    autoSelect?: boolean; // 首次加载且无值时选中第一个公众号；没有公众号时提示并跳转账号管理
  }>(),
  {
    autoSelect: false,
  },
);

const emit = defineEmits<{
  change: [id: number, name: string];
}>();

const modelValue = defineModel<number>(); // 公众号编号

const { push } = useRouter();

const accountList = ref<MpAccountSimpleRespVO[]>([]);

/** 选中公众号 */
function handleChange(value: SelectValue) {
  const account = accountList.value.find((item) => item.id === value);
  if (!account) {
    return;
  }
  modelValue.value = account.id;
  emit('change', account.id, account.name);
}

/** 加载公众号选项 */
async function getList() {
  accountList.value = await getSimpleAccountList();
  if (!props.autoSelect) {
    return;
  }
  if (accountList.value.length === 0) {
    message.error('未配置公众号，请在【公众号管理 -> 账号管理】菜单，进行配置');
    await push({ name: 'MpAccount' });
    return;
  }
  if (modelValue.value === undefined) {
    handleChange(accountList.value[0]!.id);
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value;
  return accountList.value.find((item) => item.id === id)?.name ?? '';
}

/** 初始化 */
onMounted(getList);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Select
    :value="modelValue"
    placeholder="请选择公众号"
    class="!w-full"
    @change="handleChange"
  >
    <Select.Option v-for="item in accountList" :key="item.id" :value="item.id">
      {{ item.name }}
    </Select.Option>
  </Select>
</template>
