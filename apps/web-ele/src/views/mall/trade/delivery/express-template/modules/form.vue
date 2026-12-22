<!-- 运费模板新增和编辑表单 -->
<script lang="ts" setup>
import type {
  DeliveryExpressTemplateChargeSaveReqVO,
  DeliveryExpressTemplateFreeSaveReqVO,
  DeliveryExpressTemplateRespVO,
  DeliveryExpressTemplateSaveReqVO,
} from '#/api/mall/trade/delivery/express-template';
import type { AreaNodeRespVO } from '#/api/system/area';

import { computed, onMounted, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { cloneDeep, fenToYuan, yuanToFen } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDeliveryExpressTemplate,
  getDeliveryExpressTemplate,
  updateDeliveryExpressTemplate,
} from '#/api/mall/trade/delivery/express-template';
import { getAreaTree } from '#/api/system/area';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ChargeItemForm from './charge-item-form.vue';
import FreeItemForm from './free-item-form.vue';

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}快递模板`);
const formData = ref<Partial<DeliveryExpressTemplateSaveReqVO>>();
const chargeItemFormRef = ref<InstanceType<typeof ChargeItemForm>>();
const freeItemFormRef = ref<InstanceType<typeof FreeItemForm>>();
const areaTree = ref<AreaNodeRespVO[]>([]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'vertical',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange: (values, changedFields) => {
    // 目的：触发子表单的 columns 变化
    if (changedFields.includes('chargeMode') && formData.value) {
      formData.value.chargeMode = values.chargeMode;
    }
  },
});

/** 更新运费设置 */
async function handleUpdateCharges(
  charges: DeliveryExpressTemplateChargeSaveReqVO[],
) {
  formData.value = await formApi.getValues<DeliveryExpressTemplateSaveReqVO>();
  formData.value.charges = charges;
  await formApi.setValues({
    charges,
  });
}

/** 更新包邮设置 */
async function handleUpdateFrees(
  frees: DeliveryExpressTemplateFreeSaveReqVO[],
) {
  formData.value = await formApi.getValues<DeliveryExpressTemplateSaveReqVO>();
  formData.value.frees = frees;
  await formApi.setValues({
    frees,
  });
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const chargeFormInstance = Array.isArray(chargeItemFormRef.value)
      ? chargeItemFormRef.value[0]
      : chargeItemFormRef.value;
    const freeFormInstance = Array.isArray(freeItemFormRef.value)
      ? freeItemFormRef.value[0]
      : freeItemFormRef.value;
    try {
      chargeFormInstance.validate();
      freeFormInstance.validate();
    } catch (error: any) {
      ElMessage.error(error.message || '子表单验证失败');
      return;
    }

    modalApi.lock();
    try {
      // 提交请求
      const data = cloneDeep(
        await formApi.getValues(),
      ) as DeliveryExpressTemplateSaveReqVO;
      // 转换金额单位
      data.charges?.forEach((item: DeliveryExpressTemplateChargeSaveReqVO) => {
        item.startPrice = yuanToFen(item.startPrice);
        item.extraPrice = yuanToFen(item.extraPrice);
      });
      data.frees?.forEach((item: DeliveryExpressTemplateFreeSaveReqVO) => {
        item.freePrice = yuanToFen(item.freePrice);
      });
      await (formData.value?.id
        ? updateDeliveryExpressTemplate(data)
        : createDeliveryExpressTemplate(data));
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as DeliveryExpressTemplateRespVO;
    if (!data || !data.id) {
      formData.value = {
        name: '',
        chargeMode: 1,
        sort: 0,
        charges: [
          {
            areaIds: [1],
            startCount: 2,
            startPrice: 5,
            extraCount: 5,
            extraPrice: 10,
          },
        ],
        frees: [],
      };
      await formApi.setValues(formData.value!);
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getDeliveryExpressTemplate(data.id);
      // 转换金额单位
      formData.value.charges?.forEach(
        (item: DeliveryExpressTemplateChargeSaveReqVO) => {
          item.startPrice = fenToYuan(item.startPrice);
          item.extraPrice = fenToYuan(item.extraPrice);
        },
      );
      formData.value.frees?.forEach(
        (item: DeliveryExpressTemplateFreeSaveReqVO) => {
          item.freePrice = fenToYuan(item.freePrice);
        },
      );
      await formApi.setValues(formData.value!);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 初始化 */
onMounted(async () => {
  areaTree.value = await getAreaTree();
});
</script>

<template>
  <Modal class="w-1/2" :title="title">
    <Form class="mx-3">
      <template #charges>
        <ChargeItemForm
          ref="chargeItemFormRef"
          :items="formData?.charges"
          :charge-mode="formData?.chargeMode"
          :area-tree="areaTree"
          @update:items="handleUpdateCharges"
        />
      </template>
      <template #frees>
        <FreeItemForm
          ref="freeItemFormRef"
          :items="formData?.frees"
          :charge-mode="formData?.chargeMode"
          :area-tree="areaTree"
          @update:items="handleUpdateFrees"
        />
      </template>
    </Form>
  </Modal>
</template>
