<script lang="ts" setup>
import type { HrmInsuranceEmployeeInfoRespVO } from '#/api/hrm/insurance/employee-info';

import { onMounted, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElCard, ElDescriptions, ElDescriptionsItem } from 'element-plus';

import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import { getInsuranceEmployeeInfo } from '#/api/hrm/insurance/employee-info';
import { formatHrmMonth, formatHrmYesNo } from '#/views/hrm/utils';

import InsuranceInfoForm from './insurance-info-form.vue';

const props = defineProps<{ employeeId: number }>();
const loading = ref(false);
const info = ref<HrmInsuranceEmployeeInfoRespVO>();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: InsuranceInfoForm,
  destroyOnClose: true,
});

/** 加载员工社保信息 */
async function load() {
  loading.value = true;
  try {
    info.value = await getInsuranceEmployeeInfo(props.employeeId);
  } finally {
    loading.value = false;
  }
}

/** 编辑员工社保信息 */
function handleForm() {
  formModalApi
    .setData({ employeeId: props.employeeId, row: info.value })
    .open();
}

/** 初始化 */
onMounted(load);
</script>

<template>
  <ElCard v-loading="loading" :style="{ marginBottom: '15px' }" shadow="never">
    <template #header>
      <div class="flex items-center justify-between">
        <span>社保资料</span>
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:insurance:employee-info:update'],
              onClick: handleForm,
            },
          ]"
        />
      </div>
    </template>
    <ElDescriptions border :column="3" size="small">
      <ElDescriptionsItem label="社保编号">
        {{ info?.socialSecurityNumber }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="公积金编号">
        {{ info?.accumulationFundNumber }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="社保起始月">
        {{ formatHrmMonth(info?.socialSecurityStartMonth) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="参保方案">
        {{ info?.schemeName || info?.schemeId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="本地首次缴纳社保">
        {{ formatHrmYesNo(info?.firstSocialSecurity) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="本地首次缴纳公积金">
        {{ formatHrmYesNo(info?.firstAccumulationFund) }}
      </ElDescriptionsItem>
    </ElDescriptions>
    <FormModal @success="load" />
  </ElCard>
</template>
