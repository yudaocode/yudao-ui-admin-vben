<!-- 会员配置页 -->
<script lang="ts" setup>
import type { MemberConfigSaveReqVO } from '#/api/member/config';

import { onMounted, ref } from 'vue';

import { useAccess } from '@vben/access';
import { Page } from '@vben/common-ui';
import { fenToYuan, yuanToFen } from '@vben/utils';

import { ElCard, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getConfig, saveConfig } from '#/api/member/config';
import { $t } from '#/locales';

import { schema } from './data';

/** 会员配置表单数据：配置不存在时没有编号 */
type MemberConfigFormData = MemberConfigSaveReqVO & { id?: number };

const { hasAccessByCodes } = useAccess();

const formData = ref<MemberConfigFormData>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema,
  handleSubmit,
  submitButtonOptions: {
    show: hasAccessByCodes(['member:config:save']),
  },
});

/** 提交表单 */
async function handleSubmit() {
  // 校验表单
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  // 提交请求
  const data = (await formApi.getValues()) as MemberConfigFormData;
  // 转换金额单位
  data.pointTradeDeductUnitPrice = yuanToFen(data.pointTradeDeductUnitPrice);
  await saveConfig(data);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
}

/** 加载会员配置 */
async function getConfigInfo() {
  const res = (await getConfig()) ?? {
    pointTradeDeductEnable: true,
    pointTradeDeductUnitPrice: 0,
    pointTradeDeductMaxPrice: 0,
    pointTradeGivePoint: 0,
  };
  formData.value = res;
  // 转换金额单位
  res.pointTradeDeductUnitPrice = fenToYuan(res.pointTradeDeductUnitPrice);
  await formApi.setValues(res);
}

/** 初始化 */
onMounted(getConfigInfo);
</script>

<template>
  <Page auto-content-height>
    <ElCard header="积分设置">
      <Form class="w-1/4" />
    </ElCard>
  </Page>
</template>
