<!-- 薪资档案详情页 -->
<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '#/api/hrm/employee';
import type { HrmSalaryChangeRecordRespVO } from '#/api/hrm/salary/change-record';
import type { HrmSalaryEmployeeInfoRespVO } from '#/api/hrm/salary/employee-info';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';
import { isPositiveId, parseId } from '@vben/utils';

import { ElButton, ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { getEmployee } from '#/api/hrm/employee';
import { getSalaryEmployeeInfo } from '#/api/hrm/salary/employee-info';
import { EmployeeDetailHeader } from '#/views/hrm/employee/components';

import Form from '../modules/form.vue';
import ChangeRecordList from './modules/change-record-list.vue';
import InfoDetails from './modules/info-details.vue';

defineOptions({ name: 'HrmSalaryEmployeeInfoDetail' });

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const employeeId = parseId(route.params.id) as number;
const loading = ref(false);
const activeTab = ref('salaryEmployee');
const employee = ref<Partial<HrmEmployeeRespVO>>({});
const salaryEmployee = ref<Partial<HrmSalaryEmployeeInfoRespVO>>({});
const changeRecordListRef = ref<InstanceType<typeof ChangeRecordList>>();
const [EmployeeInfoModal, employeeInfoModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 关闭当前页并返回员工薪资档案列表 */
function close() {
  tabs.closeCurrentTab();
  router.push({ name: 'HrmSalaryEmployeeInfo' });
}

/** 加载员工薪资档案 */
async function getData() {
  loading.value = true;
  try {
    const [employeeData, salaryEmployeeData] = await Promise.all([
      getEmployee(employeeId),
      getSalaryEmployeeInfo(employeeId),
    ]);
    if (!employeeData) {
      ElMessage.warning('员工档案不存在');
      close();
      return;
    }
    employee.value = employeeData;
    salaryEmployee.value = salaryEmployeeData || {};
  } finally {
    loading.value = false;
  }
}

/** 打开定薪调薪弹窗 */
function openSetSalary(record?: HrmSalaryChangeRecordRespVO) {
  employeeInfoModalApi.setData({ employeeId, recordId: record?.id }).open();
}

/** 定薪调薪成功后刷新 */
async function handleSalaryUpdated() {
  await getData();
  await changeRecordListRef.value?.getList();
}

/** 初始化 */
async function init() {
  if (!isPositiveId(employeeId)) {
    ElMessage.warning('参数错误，员工不能为空！');
    close();
    return;
  }
  await getData();
}

/** 初始化 */
onMounted(init);
</script>

<template>
  <Page auto-content-height>
    <EmployeeInfoModal @success="handleSalaryUpdated" />

    <div class="mb-4 flex items-center justify-between">
      <ElButton link type="primary" @click="close">返回薪资档案</ElButton>
      <span class="text-lg font-medium">薪资档案详情</span>
    </div>

    <EmployeeDetailHeader :employee="employee" :loading="loading">
      <ElButton
        v-access:code="['hrm:salary:employee-info:update']"
        :disabled="!employee.id"
        type="primary"
        @click="openSetSalary()"
      >
        {{ salaryEmployee.id ? '调薪' : '定薪' }}
      </ElButton>
    </EmployeeDetailHeader>

    <div v-loading="loading" class="mt-4">
      <ElTabs v-model="activeTab">
        <ElTabPane label="薪资档案" name="salaryEmployee">
          <InfoDetails :salary-employee="salaryEmployee" />
        </ElTabPane>
        <ElTabPane label="调薪记录" lazy name="records">
          <ChangeRecordList
            ref="changeRecordListRef"
            :employee-id="employeeId"
            @change="getData"
            @edit="openSetSalary"
          />
        </ElTabPane>
      </ElTabs>
    </div>
  </Page>
</template>
