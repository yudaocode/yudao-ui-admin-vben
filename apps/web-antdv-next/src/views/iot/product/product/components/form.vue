<!-- 产品新增和编辑表单 -->
<script lang="ts" setup>
import type {
  IotProductRespVO,
  IotProductSaveReqVO,
} from '#/api/iot/product/product';

import { computed, nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Collapse, CollapsePanel, message } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  createProduct,
  getProduct,
  updateProduct,
} from '#/api/iot/product/product';
import { $t } from '#/locales';

import { useAdvancedFormSchema, useBasicFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

/** 生成 ProductKey（包含大小写字母和数字） */
function generateProductKey(): string {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}产品`);
const formData = ref<IotProductRespVO>();
const activeKey = ref<string[]>([]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

const [AdvancedForm, advancedFormApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useAdvancedFormSchema(),
  showDefaultActions: false,
});

/** 获取高级表单的值（如果表单未挂载，则从 formData 中获取） */
async function getAdvancedFormValues() {
  if (advancedFormApi.isMounted) {
    return await advancedFormApi.getValues();
  }
  // 表单未挂载（折叠状态），从 formData 中获取
  return {
    registerEnabled: formData.value?.registerEnabled ?? false,
    icon: formData.value?.icon,
    picUrl: formData.value?.picUrl,
    description: formData.value?.description,
  };
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 合并两个表单的值（字段不冲突，可直接合并）
      const basicValues = await formApi.getValues();
      const advancedValues = await getAdvancedFormValues();
      const data = {
        ...basicValues,
        ...advancedValues,
      } as IotProductSaveReqVO;
      // 提交请求
      await (formData.value?.id ? updateProduct(data) : createProduct(data));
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
      activeKey.value = [];
      return;
    }
    formApi.setState({
      schema: useBasicFormSchema(formApi, generateProductKey),
    });
    const data = modalApi.getData() as IotProductRespVO;
    if (!data || !data.id) {
      // 新增：确保 Collapse 折叠，并设置默认值
      activeKey.value = [];
      await formApi.setValues({
        productKey: generateProductKey(),
      });
      return;
    }
    // 编辑：加载数据
    modalApi.lock();
    try {
      const product = await getProduct(data.id);
      if (!product) {
        message.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = product;
      await formApi.setValues(formData.value);
      // 如果存在高级字段数据，自动展开 Collapse
      if (
        formData.value?.registerEnabled ||
        formData.value?.icon ||
        formData.value?.picUrl ||
        formData.value?.description
      ) {
        activeKey.value = ['advanced'];
        // 等待 Collapse 展开后表单挂载
        await nextTick();
        await nextTick();
        if (advancedFormApi.isMounted) {
          await advancedFormApi.setValues(formData.value);
        }
      }
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <div class="mx-4">
      <Form />
      <Collapse v-model:active-key="activeKey" class="mt-4">
        <CollapsePanel key="advanced" header="更多设置">
          <AdvancedForm />
        </CollapsePanel>
      </Collapse>
    </div>
  </Modal>
</template>
