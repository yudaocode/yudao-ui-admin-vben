<!-- 员工档案详情页 -->
<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '#/api/hrm/employee';
import type { HrmOperateLogRespVO } from '#/api/hrm/operate-log';

import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { confirm, Page, prompt, useVbenModal } from '@vben/common-ui';
import {
  HrmBizType,
  HrmEmployeeChangeType,
  HrmEmployeeEntryStatus,
  HrmEmployeeStatus,
} from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { isPositiveId, parseId } from '@vben/utils';

import {
  Button,
  Card,
  Dropdown,
  Input,
  Menu,
  message,
  Tabs,
} from 'ant-design-vue';

import {
  cancelEmployeeQuit,
  deleteEmployee,
  getEmployee,
} from '#/api/hrm/employee';
import { getOperateLogPage } from '#/api/hrm/operate-log';
import { OperateLog } from '#/components/operate-log';
import { ACTION_ICON, TableAction } from '#/components/table-action';

import { EmployeeDetailHeader, EmployeeForm } from '../components';
import FullTimeForm from '../modules/full-time-form.vue';
import PositionChangeForm from '../modules/position-change-form.vue';
import QuitForm from '../modules/quit-form.vue';
import RegularForm from '../modules/regular-form.vue';
import BasicInfo from './modules/basic-info.vue';
import ContractList from './modules/contract-list.vue';
import MaterialFiles from './modules/material-files.vue';
import PostInfo from './modules/post-info.vue';
import SalarySocialSecurity from './modules/salary-social-security.vue';

defineOptions({ name: 'HrmEmployeeDetail' });

const route = useRoute();
const router = useRouter();
const tabs = useTabs();
const { hasAccessByCodes } = useAccess();

const employeeId = parseId(route.params.id) as number;
const loading = ref(true);
const activeTab = ref('post');
const postInfoRef = ref<InstanceType<typeof PostInfo>>();
const employee = ref<HrmEmployeeRespVO>();
const logList = ref<HrmOperateLogRespVO[]>([]);

const changeableEntryStatuses = [
  HrmEmployeeEntryStatus.ACTIVE,
  HrmEmployeeEntryStatus.PENDING_LEAVE,
];

const changeActionOptions = computed(() => {
  const actions: Array<{
    changeType: number;
    icon: string;
    label: string;
  }> = [
    {
      label: '调整部门/岗位',
      changeType: HrmEmployeeChangeType.TRANSFER,
      icon: ACTION_ICON.EDIT,
    },
    {
      label: '晋升',
      changeType: HrmEmployeeChangeType.PROMOTION,
      icon: ACTION_ICON.EDIT,
    },
    {
      label: '降级',
      changeType: HrmEmployeeChangeType.DEMOTION,
      icon: ACTION_ICON.EDIT,
    },
  ];
  if (employee.value?.status === HrmEmployeeStatus.PROBATION) {
    actions.unshift({
      label: '办理转正',
      changeType: HrmEmployeeChangeType.REGULAR,
      icon: ACTION_ICON.EDIT,
    });
  }
  if (
    employee.value?.status === HrmEmployeeStatus.INTERN ||
    employee.value?.status === HrmEmployeeStatus.PART_TIME
  ) {
    actions.push({
      label: '转为全职',
      changeType: HrmEmployeeChangeType.FULL_TIME,
      icon: ACTION_ICON.EDIT,
    });
  }
  return actions;
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: EmployeeForm,
  destroyOnClose: true,
});
const [RegularModal, regularModalApi] = useVbenModal({
  connectedComponent: RegularForm,
  destroyOnClose: true,
});
const [PositionChangeModal, positionChangeModalApi] = useVbenModal({
  connectedComponent: PositionChangeForm,
  destroyOnClose: true,
}); // 调岗 / 晋升 / 降级共用一个弹窗，通过 mode 区分
const [FullTimeModal, fullTimeModalApi] = useVbenModal({
  connectedComponent: FullTimeForm,
  destroyOnClose: true,
});
const [QuitModal, quitModalApi] = useVbenModal({
  connectedComponent: QuitForm,
  destroyOnClose: true,
});

/** 关闭当前页并返回员工列表 */
function close() {
  tabs.closeCurrentTab();
  router.push({ name: 'HrmEmployee' });
}

/** 加载操作日志 */
async function getOperateLog() {
  const data = await getOperateLogPage({
    bizType: HrmBizType.EMPLOYEE,
    bizId: employeeId,
  });
  logList.value = data.list;
}

/** 加载员工详情 */
async function getEmployeeData() {
  loading.value = true;
  try {
    const data = await getEmployee(employeeId);
    if (!data) {
      message.warning('员工不存在');
      close();
      return;
    }
    employee.value = data;
    await getOperateLog();
  } finally {
    loading.value = false;
  }
}

/** 编辑员工 */
function openEmployeeForm() {
  formModalApi.setData({ type: 'update', id: employeeId }).open();
}

/** 重新入职 */
function openRehire() {
  formModalApi.setData({ type: 'rehire', id: employeeId }).open();
}

/** 确认入职 */
function handleConfirmEntry() {
  formModalApi.setData({ type: 'confirm', id: employeeId }).open();
}

/** 打开员工异动弹窗 */
function openChangeAction(changeType: number) {
  if (changeType === HrmEmployeeChangeType.REGULAR) {
    regularModalApi.setData(employee.value).open();
    return;
  }
  if (changeType === HrmEmployeeChangeType.TRANSFER) {
    positionChangeModalApi
      .setData({ employee: employee.value, mode: 'transfer' })
      .open();
    return;
  }
  if (changeType === HrmEmployeeChangeType.PROMOTION) {
    positionChangeModalApi
      .setData({ employee: employee.value, mode: 'promote' })
      .open();
    return;
  }
  if (changeType === HrmEmployeeChangeType.DEMOTION) {
    positionChangeModalApi
      .setData({ employee: employee.value, mode: 'demote' })
      .open();
    return;
  }
  if (changeType === HrmEmployeeChangeType.FULL_TIME) {
    fullTimeModalApi.setData(employee.value).open();
  }
}

/** 办理离职 */
function openQuit() {
  quitModalApi.setData(employee.value).open();
}

/** 异动成功后刷新 */
async function handleEmployeeChangeSuccess() {
  await Promise.all([
    getEmployeeData(),
    postInfoRef.value?.refreshChangeRecordList(),
  ]);
}

/** 离职成功后刷新 */
async function handleEmployeeQuitSuccess() {
  await Promise.all([getEmployeeData(), postInfoRef.value?.refreshQuitInfo()]);
}

/** 取消离职 */
async function handleCancelQuit() {
  let reason: string | undefined;
  try {
    reason = await prompt<string>({
      title: '取消离职',
      content: '请输入取消离职原因',
      component: Input.TextArea,
      componentProps: {
        placeholder: '请输入取消原因',
        rows: 3,
        maxlength: 500,
      },
      modelPropName: 'value',
      defaultValue: '',
      beforeClose: ({ isConfirm, value }) => {
        if (!isConfirm) {
          return true;
        }
        const reason = value?.trim();
        if (!reason || reason.length > 500) {
          message.warning(
            reason ? '取消原因不能超过 500 字' : '取消原因不能为空',
          );
          return false;
        }
        return true;
      },
    });
  } catch {
    return;
  }
  if (!reason?.trim()) {
    return;
  }
  await cancelEmployeeQuit({ employeeId, reason: reason.trim() });
  message.success('已取消离职');
  await handleEmployeeQuitSuccess();
}

/** 获取更多操作 */
function getMoreActions() {
  const actions: Array<{ command: string; icon: string; label: string }> = [];
  if (
    employee.value?.entryStatus === HrmEmployeeEntryStatus.ACTIVE &&
    hasAccessByCodes(['hrm:employee:update'])
  ) {
    actions.push({
      command: 'quit',
      label: '办理离职',
      icon: ACTION_ICON.DELETE,
    });
  }
  if (
    employee.value?.entryStatus === HrmEmployeeEntryStatus.PENDING_LEAVE &&
    hasAccessByCodes(['hrm:employee:update'])
  ) {
    actions.push({
      command: 'cancel-quit',
      label: '取消离职',
      icon: ACTION_ICON.EDIT,
    });
  }
  if (
    employee.value?.entryStatus === HrmEmployeeEntryStatus.LEFT &&
    hasAccessByCodes(['hrm:employee:update'])
  ) {
    actions.push({
      command: 'quit',
      label: '修改离职信息',
      icon: ACTION_ICON.EDIT,
    });
  }
  if (hasAccessByCodes(['hrm:employee:delete'])) {
    actions.push({
      command: 'delete',
      label: '删除',
      icon: ACTION_ICON.DELETE,
    });
  }
  return actions;
}

/** 处理更多操作 */
function handleMoreCommand(command: string) {
  if (command === 'quit') {
    openQuit();
  }
  if (command === 'cancel-quit') {
    handleCancelQuit();
  }
  if (command === 'delete') {
    return handleDelete();
  }
}

/** 删除员工档案后返回列表 */
async function handleDelete() {
  try {
    await confirm(`确认删除员工“${employee.value?.name}”的档案吗？`);
  } catch {
    return;
  }
  await deleteEmployee(employeeId);
  message.success('删除成功');
  close();
}

/** 初始化 */
onMounted(() => {
  if (!isPositiveId(employeeId)) {
    message.warning('参数错误，员工不能为空！');
    close();
    return;
  }
  getEmployeeData();
});
</script>

<template>
  <Page auto-content-height :loading="loading">
    <FormModal @success="getEmployeeData" />
    <RegularModal @success="handleEmployeeChangeSuccess" />
    <PositionChangeModal @success="handleEmployeeChangeSuccess" />
    <FullTimeModal @success="handleEmployeeChangeSuccess" />
    <QuitModal @success="handleEmployeeQuitSuccess" />

    <EmployeeDetailHeader :employee="employee || {}" :loading="loading">
      <div class="flex flex-wrap gap-2">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:employee:update'],
              disabled: !employee?.id,
              onClick: openEmployeeForm,
            },
          ]"
        />
        <Button
          v-if="
            employee?.entryStatus === HrmEmployeeEntryStatus.PENDING_ENTRY &&
            hasAccessByCodes(['hrm:employee:update'])
          "
          type="primary"
          @click="handleConfirmEntry"
        >
          确认入职
        </Button>
        <Button
          v-if="
            employee?.entryStatus === HrmEmployeeEntryStatus.LEFT &&
            hasAccessByCodes(['hrm:employee:update'])
          "
          @click="openRehire"
        >
          办理再入职
        </Button>
        <Dropdown
          v-if="
            (changeableEntryStatuses as readonly number[]).includes(
              employee?.entryStatus || 0,
            ) && hasAccessByCodes(['hrm:employee:update'])
          "
        >
          <Button type="primary">办理异动</Button>
          <template #overlay>
            <Menu>
              <Menu.Item
                v-for="action in changeActionOptions"
                :key="action.changeType"
                @click="openChangeAction(action.changeType)"
              >
                {{ action.label }}
              </Menu.Item>
            </Menu>
          </template>
        </Dropdown>
        <Dropdown v-if="getMoreActions().length">
          <Button>更多</Button>
          <template #overlay>
            <Menu>
              <Menu.Item
                v-for="action in getMoreActions()"
                :key="action.command"
                @click="handleMoreCommand(action.command)"
              >
                {{ action.label }}
              </Menu.Item>
            </Menu>
          </template>
        </Dropdown>
      </div>
    </EmployeeDetailHeader>

    <Tabs v-model:active-key="activeTab">
      <Tabs.TabPane key="post" tab="岗位信息">
        <PostInfo
          v-if="employee"
          ref="postInfoRef"
          :employee="employee"
          :employee-id="employeeId"
          @edit-quit="openQuit"
          @refresh="getEmployeeData"
        />
      </Tabs.TabPane>
      <Tabs.TabPane key="basic" tab="基本信息" :force-render="false">
        <BasicInfo
          v-if="employee"
          :employee="employee"
          :employee-id="employeeId"
        />
      </Tabs.TabPane>
      <Tabs.TabPane key="contract" tab="员工合同" :force-render="false">
        <Card title="合同信息" :style="{ marginBottom: '15px' }">
          <ContractList :employee-id="employeeId" />
        </Card>
      </Tabs.TabPane>
      <Tabs.TabPane key="salary" tab="工资社保" :force-render="false">
        <SalarySocialSecurity :employee-id="employeeId" />
      </Tabs.TabPane>
      <Tabs.TabPane key="file" tab="材料附件" :force-render="false">
        <MaterialFiles :employee-id="employeeId" @success="getOperateLog" />
      </Tabs.TabPane>
      <Tabs.TabPane key="operateLog" tab="操作记录">
        <OperateLog :loading="loading" :log-list="logList" />
      </Tabs.TabPane>
    </Tabs>
  </Page>
</template>
