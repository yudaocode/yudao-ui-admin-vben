<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DeptSimpleRespVO } from '#/api/system/dept';
import type { UserRespVO } from '#/api/system/user';

import { nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  DICT_TYPE,
  HRM_EMPLOYEE_NON_FORMAL_STATUSES,
  HrmEmployeeStatus,
  HrmEmployeeType,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { handleTree } from '@vben/utils';

import {
  ElDatePicker,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElOption,
  ElSelect,
  ElTreeSelect,
} from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { createEmployeeList, getBoundUserIdList } from '#/api/hrm/employee';
import { getSimpleDeptList } from '#/api/system/dept';
import { UserDialogSelect } from '#/views/system/user/components';

import { EmployeeSelect } from '../components';
import { useCreateFromUserGridColumns } from '../data';

defineOptions({ name: 'HrmEmployeeCreateFromUserForm' });

const emit = defineEmits<{
  success: [];
}>();

const loading = ref(false);
const selectedUserIds = ref<number[]>([]);
const boundUserIds = ref<number[]>([]);
const deptTree = ref<DeptSimpleRespVO[]>([]);
const employees = ref<any[]>([]);

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useCreateFromUserGridColumns(),
    height: 460,
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'userId', isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<any>,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (employees.value.length === 0) {
      ElMessage.warning('请先选择未建档的后台用户');
      return;
    }
    for (const row of employees.value) {
      if (!row.mobile?.trim()) {
        ElMessage.warning('请填写手机号');
        return;
      }
      if (!row.jobNumber?.trim()) {
        ElMessage.warning('请填写工号');
        return;
      }
      if (!row.entryTime) {
        ElMessage.warning('请选择入职时间');
        return;
      }
    }
    modalApi.lock();
    try {
      const result = await createEmployeeList(employees.value);
      ElMessage.success(`已创建 ${result.length} 份员工档案`);
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    if (!isOpen) {
      return;
    }
    selectedUserIds.value = [];
    employees.value = [];
    await nextTick();
    await gridApi.grid.reloadData([]);
    modalApi.setState({ title: '从后台用户批量建档' });
    loading.value = true;
    try {
      const [userIds, deptList] = await Promise.all([
        getBoundUserIdList(),
        getSimpleDeptList(),
      ]);
      boundUserIds.value = userIds;
      deptTree.value = handleTree(deptList);
    } finally {
      loading.value = false;
    }
  },
});

/** 根据所选用户生成员工行 */
async function handleUserChange(users: undefined | UserRespVO | UserRespVO[]) {
  const list = Array.isArray(users) ? users : [];
  if (users && !Array.isArray(users)) {
    list.push(users);
  }
  const oldMap = new Map(employees.value.map((row) => [row.userId, row]));
  employees.value = list.map((user, index) => {
    const old = oldMap.get(user.id!);
    if (old) {
      return {
        ...old,
        index,
      };
    }
    return {
      index,
      userId: user.id!,
      username: user.username,
      nickname: user.nickname,
      mobile: user.mobile || '',
      jobNumber: '',
      deptId: user.deptId,
      type: HrmEmployeeType.FORMAL,
      probation: 0,
      entryTime: Date.now(),
      postName: '',
    };
  });
  await nextTick();
  await gridApi.grid.reloadData(employees.value);
}

/** 切换员工类型 */
function handleTypeChange(row: any) {
  if (row.type === HrmEmployeeType.FORMAL) {
    row.status = undefined;
    row.probation = row.probation ?? 0;
  } else {
    row.probation = undefined;
    row.status = row.status ?? HrmEmployeeStatus.INTERN;
  }
}

/** 移除员工行 */
async function removeRow(index: number) {
  const removed = employees.value[index]?.userId;
  selectedUserIds.value = selectedUserIds.value.filter((id) => id !== removed);
  employees.value.splice(index, 1);
  employees.value.forEach((row, i) => (row.index = i));
  await gridApi.grid.reloadData(employees.value);
}
</script>

<template>
  <Modal class="w-[96%]" :loading="loading">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span class="whitespace-nowrap">选择未建档用户</span>
      <UserDialogSelect
        v-model="selectedUserIds"
        :exclude-ids="boundUserIds"
        multiple
        class="!w-[520px]"
        placeholder="请选择后台用户"
        @change="handleUserChange"
      />
      <span class="text-muted-foreground text-xs">
        已选择 {{ employees.length }} 人
      </span>
    </div>
    <Grid class="w-full">
      <template #user="{ row }">
        <div>{{ row.nickname }}</div>
        <div class="text-muted-foreground text-xs">
          {{ row.username }}
        </div>
      </template>
      <template #mobile="{ row }">
        <ElInput v-model="row.mobile" placeholder="请输入手机号" />
      </template>
      <template #deptId="{ row }">
        <ElTreeSelect
          v-model="row.deptId"
          :data="deptTree"
          :props="{ label: 'name', children: 'children' }"
          check-strictly
          class="!w-full"
          clearable
          default-expand-all
          node-key="id"
          placeholder="请选择部门"
        />
      </template>
      <template #jobNumber="{ row }">
        <ElInput v-model="row.jobNumber" placeholder="请输入工号" />
      </template>
      <template #leaderEmployeeId="{ row }">
        <EmployeeSelect v-model="row.leaderEmployeeId" />
      </template>
      <template #postName="{ row }">
        <ElInput v-model="row.postName" placeholder="请输入岗位" />
      </template>
      <template #entryTime="{ row }">
        <ElDatePicker
          v-model="row.entryTime"
          class="!w-full"
          type="datetime"
          value-format="x"
        />
      </template>
      <template #type="{ row }">
        <ElSelect
          v-model="row.type"
          class="w-full"
          @change="() => handleTypeChange(row)"
        >
          <ElOption
            v-for="item in getIntDictOptions(DICT_TYPE.HRM_EMPLOYEE_TYPE)"
            :key="String(item.value)"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </template>
      <template #statusProbation="{ row }">
        <ElInputNumber
          v-if="row.type === HrmEmployeeType.FORMAL"
          v-model="row.probation"
          :max="6"
          :min="0"
          class="!w-full"
          controls-position="right"
        />
        <ElSelect v-else v-model="row.status" class="w-full">
          <ElOption
            v-for="item in getIntDictOptions(
              DICT_TYPE.HRM_EMPLOYEE_STATUS,
            ).filter((option) =>
              HRM_EMPLOYEE_NON_FORMAL_STATUSES.includes(
                Number(option.value) as 3 | 4 | 5 | 6 | 7 | 8,
              ),
            )"
            :key="String(item.value)"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '移除',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              onClick: () => removeRow(row.index),
            },
          ]"
        />
      </template>
    </Grid>
  </Modal>
</template>
