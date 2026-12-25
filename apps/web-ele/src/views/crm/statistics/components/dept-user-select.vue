<!-- 统计搜索栏的员工选择器：只列出所选部门的员工，未选部门时没有选项 -->
<script lang="ts" setup>
import type { UserSimpleRespVO } from '#/api/system/user';

import { computed, onMounted, ref } from 'vue';

import { getSimpleUserList } from '#/api/system/user';
import { UserSelect } from '#/views/system/user/components';

defineOptions({ name: 'CrmStatisticsDeptUserSelect', inheritAttrs: false });

const props = defineProps<{
  deptId?: number; // 所选部门编号
}>();

const modelValue = defineModel<number>(); // 员工的用户编号

const userList = ref<UserSimpleRespVO[]>([]); // 全部用户
const deptUserList = computed(() =>
  props.deptId
    ? userList.value.filter((user) => user.deptId === props.deptId)
    : [],
);

/** 初始化 */
onMounted(async () => {
  userList.value = await getSimpleUserList();
});
</script>

<template>
  <UserSelect v-bind="$attrs" v-model="modelValue" :options="deptUserList" />
</template>
