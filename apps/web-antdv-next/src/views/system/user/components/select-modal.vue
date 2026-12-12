<script lang="ts" setup>
import type { TransferKey } from 'antdv-next';

import type { DeptSimpleRespVO } from '#/api/system/dept';
import type { UserSimpleRespVO } from '#/api/system/user';

import { computed, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { handleTree } from '@vben/utils';

import { Col, Row, Transfer, Tree } from 'antdv-next';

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
const selectedUserIds = ref<TransferKey[]>([]); // Transfer 的 key 统一用字符串
const transferUserList = computed(() =>
  [
    ...userList.value.filter((user) =>
      selectedUserIds.value.includes(String(user.id)),
    ),
    ...filteredUserList.value.filter(
      (user) => !selectedUserIds.value.includes(String(user.id)),
    ),
  ].map((user) => ({ ...user })),
); // 已选择的用户 + 当前部门过滤后的未选用户；Transfer 会给数据项写入 key，传副本以免带进回传结果

const [Modal, modalApi] = useVbenModal<{ userIds?: number[] }>({
  async onConfirm() {
    emit(
      'confirm',
      userList.value.filter((user) =>
        selectedUserIds.value.includes(String(user.id)),
      ),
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
      selectedUserIds.value = (modalApi.getData()?.userIds ?? []).map(String);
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

/** 处理部门选择：按部门及其子部门过滤用户，取消选择时显示全部 */
function handleDeptSelect(selectedKeys: (number | string)[]) {
  const deptId = selectedKeys[0] as number | undefined;
  if (deptId === undefined) {
    filteredUserList.value = userList.value;
    return;
  }
  const deptIds = getChildDeptIds(deptId, deptList.value);
  filteredUserList.value = userList.value.filter(
    (user) => user.deptId !== undefined && deptIds.includes(user.deptId),
  );
}

/** 按昵称搜索用户 */
function filterUserOption(inputValue: string, user: UserSimpleRespVO) {
  return user.nickname.toLowerCase().includes(inputValue.toLowerCase());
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
  <Modal class="w-3/5" key="user-select-modal" title="人员选择">
    <Row :gutter="16">
      <Col :span="6">
        <div class="h-[500px] overflow-auto rounded border p-2">
          <Tree
            v-if="deptTree.length > 0"
            :tree-data="deptTree"
            :field-names="{ title: 'name', key: 'id' }"
            default-expand-all
            block-node
            @select="handleDeptSelect"
          />
        </div>
      </Col>
      <Col :span="18">
        <Transfer
          v-model:target-keys="selectedUserIds"
          :data-source="transferUserList"
          :row-key="(user) => String(user.id)"
          :render="(user) => user.nickname"
          :titles="['未选', '已选']"
          :filter-option="filterUserOption"
          show-search
        />
      </Col>
    </Row>
  </Modal>
</template>

<style lang="scss" scoped>
:deep(.ant-transfer) {
  height: 500px;
}

/* antdv-next 的列表外壳为 .ant-transfer-section（默认 180×200），需覆盖为撑满高度 */
:deep(.ant-transfer-section) {
  flex: 1;
  min-width: 0;
  height: 100% !important;
}
</style>
