<!-- 交易配置页 -->
<script lang="ts" setup>
import type {
  TradeConfigRespVO,
  TradeConfigSaveReqVO,
} from '#/api/mall/trade/config';

import { onMounted, ref } from 'vue';

import { useAccess } from '@vben/access';
import { DocAlert, Page } from '@vben/common-ui';
import { fenToYuan, yuanToFen } from '@vben/utils';

import { ElCard, ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getConfig, updateConfig } from '#/api/mall/trade/config';
import { $t } from '#/locales';

import { schema } from './data';

const { hasAccessByCodes } = useAccess();

const activeKey = ref('afterSale');
const formData = ref<TradeConfigRespVO & { type?: string }>();

/** 加载交易配置 */
async function getConfigInfo() {
  const res = await getConfig();
  if (!res) {
    return;
  }
  formData.value = res;
  // 转换金额单位
  formData.value.deliveryExpressFreePrice = fenToYuan(
    formData.value.deliveryExpressFreePrice!,
  );
  formData.value.brokerageWithdrawMinPrice = fenToYuan(
    formData.value.brokerageWithdrawMinPrice!,
  );
  formData.value!.type = activeKey.value;
  formApi.updateSchema(schema);
  // 设置到 values
  await formApi.setValues(formData.value);
}

/** 切换页签 */
function handleTabChange(key: any) {
  activeKey.value = key;
  formData.value!.type = activeKey.value;
  formApi.setValues(formData.value!);
  formApi.updateSchema(schema);
}

/** 提交表单 */
async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  // 提交表单
  const data = (await formApi.getValues()) as TradeConfigSaveReqVO;
  // 转换金额单位
  data.deliveryExpressFreePrice = yuanToFen(data.deliveryExpressFreePrice!);
  data.brokerageWithdrawMinPrice = yuanToFen(data.brokerageWithdrawMinPrice!);
  await updateConfig(data);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    labelWidth: 150,
  },
  layout: 'horizontal',
  handleSubmit,
  schema,
  submitButtonOptions: {
    show: hasAccessByCodes(['trade:config:save']),
  },
});

/** 初始化 */
onMounted(getConfigInfo);
</script>

<template>
  <Page>
    <template #doc>
      <DocAlert
        title="【交易】交易订单"
        url="https://doc.iocoder.cn/mall/trade-order/"
      />
      <DocAlert
        title="【交易】购物车"
        url="https://doc.iocoder.cn/mall/trade-cart/"
      />
    </template>
    <ElCard>
      <ElTabs :model-value="activeKey" @tab-change="handleTabChange">
        <ElTabPane label="售后" name="afterSale" :force-render="true" />
        <ElTabPane label="配送" name="delivery" :force-render="true" />
        <ElTabPane label="分销" name="brokerage" :force-render="true" />
      </ElTabs>
      <Form class="w-2/5" />
    </ElCard>
  </Page>
</template>
