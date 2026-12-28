<!-- 回款新增和编辑表单 -->
<script lang="ts" setup>
import type {
  CrmReceivableRespVO,
  CrmReceivableSaveReqVO,
} from '#/api/crm/receivable';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import { CrmAuditStatusEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { getSimpleContractList } from '#/api/crm/contract';
import {
  createReceivable,
  getReceivable,
  updateReceivable,
} from '#/api/crm/receivable';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

type ReceivablePrefillData = Partial<
  Pick<
    CrmReceivableRespVO,
    'contractId' | 'customerId' | 'price' | 'returnType'
  >
> & { id?: number };

type ReceivableFormModalData = ReceivablePrefillData & {
  plan?: ReceivablePrefillData;
  receivable?: Pick<CrmReceivableRespVO, 'id'>;
};

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}回款`);
const formData = ref<Partial<CrmReceivableRespVO>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

/** 构建新增回款的预填表单 */
async function buildCreateFormData(
  plan: ReceivablePrefillData,
): Promise<Partial<CrmReceivableRespVO>> {
  const values: Partial<CrmReceivableRespVO> = {
    contractId: plan?.contractId,
    customerId: plan?.customerId,
  };
  // 从回款计划创建时，直接继承计划的期数、金额和回款方式
  if (plan?.id) {
    values.planId = plan.id;
    values.price = plan.price;
    values.returnType = plan.returnType;
    return values;
  }
  // 从客户/合同详情创建时，没有计划期数，按合同剩余应回款金额预填
  if (values.customerId && values.contractId) {
    const contracts = await getSimpleContractList(values.customerId);
    const contract = contracts.find((item) => item.id === values.contractId);
    if (contract) {
      values.price =
        (contract.totalPrice ?? 0) - (contract.totalReceivablePrice ?? 0);
    }
  }
  return values;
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
      // 提交请求
      const data = (await formApi.getValues()) as CrmReceivableSaveReqVO;
      await (formData.value?.id
        ? updateReceivable(data)
        : createReceivable(data));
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
    formData.value = undefined;
    await formApi.reset();
    const data = modalApi.getData() as null | ReceivableFormModalData;
    if (!data) {
      return;
    }
    const { receivable } = data;
    const plan =
      data.plan ?? (data.customerId || data.contractId ? data : undefined);
    modalApi.lock();
    try {
      if (receivable?.id) {
        const detail = await getReceivable(receivable.id);
        if (detail.auditStatus !== CrmAuditStatusEnum.DRAFT) {
          ElMessage.warning('仅草稿状态的回款可以编辑');
          await modalApi.close();
          return;
        }
        formData.value = detail;
      } else if (plan) {
        formData.value = await buildCreateFormData(plan);
      }
      if (formData.value) {
        await formApi.setValues(formData.value as any);
      }
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
