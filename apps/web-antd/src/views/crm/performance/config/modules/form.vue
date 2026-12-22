<!-- 业绩目标新增和编辑表单 -->
<script lang="ts" setup>
import type { CrmPerformanceConfigRespVO } from '#/api/crm/performance/config';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BizTypeEnum, PerformanceConfigObjectTypeEnum } from '@vben/constants';
import { formatYuan } from '@vben/utils';

import { Form as AntForm, Input, message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createPerformanceConfig,
  getPerformanceConfig,
  updatePerformanceConfig,
} from '#/api/crm/performance/config';
import { $t } from '#/locales';

import { monthFields, useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}业绩目标`);
const formData = ref<CrmPerformanceConfigRespVO>();
const yearTargetPrice = ref(0);
const yearTargetPriceText = computed(() => formatYuan(yearTargetPrice.value));

const [Form, formApi] = useVbenForm({
  handleValuesChange(values) {
    // 按各月目标汇总年度目标
    yearTargetPrice.value = monthFields.reduce(
      (sum, item) => sum + Number(values[item.prop] || 0),
      0,
    );
  },
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = buildSubmitData(await formApi.getValues());
      if (!data.objectId) {
        message.warning('请选择目标对象');
        return;
      }
      await (data.id
        ? updatePerformanceConfig(data)
        : createPerformanceConfig(data));
      await modalApi.close();
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    await formApi.reset();
    const data = modalApi.getData() as CrmPerformanceConfigRespVO;
    if (!data?.id) {
      await formApi.setValues(buildFormValues());
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getPerformanceConfig(data.id);
      await formApi.setValues(buildFormValues(formData.value));
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 构建表单默认值 */
function buildFormValues(data?: CrmPerformanceConfigRespVO) {
  const formValues: any = {
    objectId: undefined,
    objectType: PerformanceConfigObjectTypeEnum.DEPT,
    year: new Date().getFullYear().toString(),
    bizType: BizTypeEnum.CRM_CONTRACT,
    ...Object.fromEntries(monthFields.map((item) => [item.prop, 0])),
    ...data,
  };
  formValues.year = String(formValues.year);
  if (formValues.objectType === PerformanceConfigObjectTypeEnum.USER) {
    formValues.userObjectId = formValues.objectId;
  } else {
    formValues.deptObjectId = formValues.objectId;
  }
  return formValues;
}

/** 构建提交数据 */
function buildSubmitData(values: Record<string, any>) {
  const data = { ...values } as CrmPerformanceConfigRespVO & {
    deptObjectId?: number;
    userObjectId?: number;
  };
  data.objectId =
    data.objectType === PerformanceConfigObjectTypeEnum.DEPT
      ? data.deptObjectId!
      : data.userObjectId!;
  data.year = Number(data.year);
  monthFields.forEach((item) => {
    data[item.prop] = Number(data[item.prop] || 0);
  });
  delete data.deptObjectId;
  delete data.userObjectId;
  return data;
}
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
    <AntForm class="mx-4" :label-col="{ style: { width: '100px' } }">
      <AntForm.Item label="年度目标">
        <Input :value="yearTargetPriceText" disabled />
      </AntForm.Item>
    </AntForm>
  </Modal>
</template>
