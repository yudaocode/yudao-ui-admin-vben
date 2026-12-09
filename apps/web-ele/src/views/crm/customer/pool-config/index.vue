<!-- 客户公海规则设置页 -->
<script lang="ts" setup>
import type { CrmCustomerPoolConfigSaveReqVO } from '#/api/crm/customer/pool-config';

import { onMounted } from 'vue';

import { useAccess } from '@vben/access';
import { Page } from '@vben/common-ui';

import { ElCard, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  getCustomerPoolConfig,
  saveCustomerPoolConfig,
} from '#/api/crm/customer/pool-config';
import { $t } from '#/locales';

import { schema } from './data';

const { hasAccessByCodes } = useAccess();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema,
  handleSubmit,
  submitButtonOptions: {
    show: hasAccessByCodes(['crm:customer-pool-config:update']),
  },
});

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formApi.validate();
  if (!valid) return;
  const data = (await formApi.getValues()) as CrmCustomerPoolConfigSaveReqVO;
  // 关闭规则时清空天数
  if (!data.enabled) {
    data.contactExpireDays = undefined;
    data.dealExpireDays = undefined;
    data.notifyEnabled = false;
  }
  // 关闭提醒时清空提醒天数
  if (!data.notifyEnabled) {
    data.notifyDays = undefined;
  }
  // 提交请求
  await saveCustomerPoolConfig(data);
  await formApi.setValues(data);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
}

/** 加载客户公海规则设置 */
async function getConfigInfo() {
  const res = await getCustomerPoolConfig();
  await formApi.setValues(res);
}

/** 初始化 */
onMounted(() => {
  getConfigInfo();
});
</script>

<template>
  <Page auto-content-height>
    <ElCard header="客户公海规则设置">
      <Form class="w-1/4" />
    </ElCard>
  </Page>
</template>
