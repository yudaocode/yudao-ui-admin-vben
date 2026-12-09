<!-- 合同配置页 -->
<script lang="ts" setup>
import type { CrmContractConfigSaveReqVO } from '#/api/crm/contract/config';

import { onMounted } from 'vue';

import { useAccess } from '@vben/access';
import { Page } from '@vben/common-ui';

import { ElCard, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  getContractConfig,
  saveContractConfig,
} from '#/api/crm/contract/config';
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
    show: hasAccessByCodes(['crm:contract-config:update']),
  },
});

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formApi.validate();
  if (!valid) return;
  // 提交请求
  const data = (await formApi.getValues()) as CrmContractConfigSaveReqVO;
  if (!data.notifyEnabled) {
    data.notifyDays = undefined;
  }
  await saveContractConfig(data);
  await formApi.setValues(data);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
}

/** 加载合同配置 */
async function getConfigInfo() {
  const res = await getContractConfig();
  await formApi.setValues(res);
}

/** 初始化 */
onMounted(() => {
  getConfigInfo();
});
</script>

<template>
  <Page auto-content-height>
    <ElCard header="合同配置设置">
      <Form class="w-1/4" />
    </ElCard>
  </Page>
</template>
