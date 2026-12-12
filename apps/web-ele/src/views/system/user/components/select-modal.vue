<script lang="ts" setup>
import type { DeptSimpleRespVO } from '#/api/system/dept';
import type { UserSimpleRespVO } from '#/api/system/user';

import { computed, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { handleTree } from '@vben/utils';

import { ElCol, ElRow, ElTransfer, ElTree } from 'element-plus';

import { getSimpleDeptList } from '#/api/system/dept';
import { getSimpleUserList } from '#/api/system/user';

defineOptions({ name: 'UserSelectModal' });

const emit = defineEmits<{
  confirm: [userList: UserSimpleRespVO[]];
}>();

const deptTree = ref<DeptSimpleRespVO[]>([]);
const deptList = ref<DeptSimpleRespVO[]>([]); // 扁平的部门列表，用于按部门过滤用户
const userList = ref<UserSimpleRespVO[]>([]);
const filteredUserList = ref<UserSimpleRespVO[]>([]); // 当前部门过滤后的用户列表
const selectedUserIds = ref<number[]>([]);
const transferUserList = computed(() => [
  ...userList.value.filter((user) => selectedUserIds.value.includes(user.id)),
  ...filteredUserList.value.filter(
    (user) => !selectedUserIds.value.includes(user.id),
  ),
]); // 已选择的用户 + 当前部门过滤后的未选用户

const [Modal, modalApi] = useVbenModal<{ userIds?: number[] }>({
  async onConfirm() {
    emit(
      'confirm',
      userList.value.filter((user) => selectedUserIds.value.includes(user.id)),
    );
    await modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetForm();
      return;
    }
    modalApi.lock();
    try {
      const [depts, users] = await Promise.all([
        getSimpleDeptList(),
        getSimpleUserList(),
      ]);
      deptList.value = depts;
      // handleTree 会给节点挂 children，用副本构树
      deptTree.value = handleTree(depts.map((dept) => ({ ...dept })));
      userList.value = users;
      filteredUserList.value = users;
      selectedUserIds.value = [...(modalApi.getData()?.userIds ?? [])];
    } finally {
      modalApi.unlock();
    }
  },
  destroyOnClose: true,
});

/** 获取指定部门及其所有子部门的编号列表 */
function getChildDeptIds(deptId: number, depts: DeptSimpleRespVO[]): number[] {
  const ids = [deptId];
  depts
    .filter((dept) => dept.parentId === deptId)
    .forEach((child) => ids.push(...getChildDeptIds(child.id, depts)));
  return ids;
}

/** 处理部门点击：按部门及其子部门过滤用户 */
function handleDeptClick(dept: DeptSimpleRespVO) {
  const deptIds = getChildDeptIds(dept.id, deptList.value);
  filteredUserList.value = userList.value.filter(
    (user) => user.deptId !== undefined && deptIds.includes(user.deptId),
  );
}

/** 重置表单 */
function resetForm() {
  deptTree.value = [];
  deptList.value = [];
  userList.value = [];
  filteredUserList.value = [];
  selectedUserIds.value = [];
}

/** 未选择用户时禁用确认 */
watch(
  selectedUserIds,
  (ids) => modalApi.setState({ confirmDisabled: ids.length === 0 }),
  { immediate: true },
);
</script>

<template>
  <Modal key="user-select-modal" class="w-3/5" title="人员选择">
    <ElRow :gutter="16">
      <ElCol :span="6">
        <div class="h-[500px] overflow-auto rounded border p-2">
          <ElTree
            :data="deptTree"
            :props="{ label: 'name', children: 'children' }"
            :expand-on-click-node="false"
            node-key="id"
            default-expand-all
            highlight-current
            @node-click="handleDeptClick"
          />
        </div>
      </ElCol>
      <ElCol :span="18">
        <ElTransfer
          v-model="selectedUserIds"
          :data="transferUserList"
          :props="{ key: 'id', label: 'nickname' }"
          :titles="['未选', '已选']"
          filterable
          filter-placeholder="搜索成员"
        />
      </ElCol>
    </ElRow>
  </Modal>
</template>

<style lang="scss" scoped>
:deep(.el-transfer) {
  display: flex;
  align-items: center;
  height: 500px;
}

:deep(.el-transfer-panel) {
  flex: 1;
  height: 100%;
}

:deep(.el-transfer-panel__body) {
  height: calc(100% - 40px);
}
</style>
