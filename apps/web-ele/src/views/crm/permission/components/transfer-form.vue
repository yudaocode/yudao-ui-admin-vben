<script lang="ts" setup>
import type { CrmCustomerTransferReqVO } from '#/api/crm/customer';

import { computed } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { transferBusiness } from '#/api/crm/business';
import { transferClue } from '#/api/crm/clue';
import { transferContact } from '#/api/crm/contact';
import { transferContract } from '#/api/crm/contract';
import { transferCustomer } from '#/api/crm/customer';
import { $t } from '#/locales';

import { useTransferFormSchema } from './data';

const emit = defineEmits<{ success: [] }>();

const bizType = defineModel<number>('bizType');

const title = computed(() => {
  switch (bizType.value) {
    case BizTypeEnum.CRM_BUSINESS: {
      return '商机转移';
    }
    case BizTypeEnum.CRM_CLUE: {
      return '线索转移';
    }
    case BizTypeEnum.CRM_CONTACT: {
      return '联系人转移';
    }
    case BizTypeEnum.CRM_CONTRACT: {
      return '合同转移';
    }
    case BizTypeEnum.CRM_CUSTOMER: {
      return '客户转移';
    }
    default: {
      return '转移';
    }
  }
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useTransferFormSchema(),
  showDefaultActions: false,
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
      const data = (await formApi.getValues()) as CrmCustomerTransferReqVO;
      switch (bizType.value) {
        case BizTypeEnum.CRM_BUSINESS: {
          await transferBusiness(data);
          break;
        }
        case BizTypeEnum.CRM_CLUE: {
          await transferClue(data);
          break;
        }
        case BizTypeEnum.CRM_CONTACT: {
          await transferContact(data);
          break;
        }
        case BizTypeEnum.CRM_CONTRACT: {
          await transferContract(data);
          break;
        }
        case BizTypeEnum.CRM_CUSTOMER: {
          await transferCustomer(data);
          break;
        }
        default: {
          ElMessage.error('【转移失败】没有转移接口');
          return;
        }
      }
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as { bizType: number; id: number };
    if (!data || !data.id || !data.bizType) {
      return;
    }
    bizType.value = data.bizType;
    await formApi.setFieldValue('id', data.id);
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
