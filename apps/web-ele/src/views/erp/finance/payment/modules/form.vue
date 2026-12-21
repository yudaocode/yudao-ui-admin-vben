<!-- 付款单新增和编辑表单 -->
<script lang="ts" setup>
import type { FinancePaymentItemRow, FormType } from '../data';

import type {
  ErpFinancePaymentRespVO,
  ErpFinancePaymentSaveReqVO,
} from '#/api/erp/finance/payment';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getSimpleAccountList } from '#/api/erp/finance/account';
import {
  createFinancePayment,
  getFinancePayment,
  updateFinancePayment,
} from '#/api/erp/finance/payment';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ItemForm from './item-form.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => {
  if (formType.value === 'create') {
    return '新增付款单';
  }
  if (formType.value === 'edit') {
    return '编辑付款单';
  }
  return '付款单详情';
});
const formData = ref<
  Omit<Partial<ErpFinancePaymentRespVO>, 'items'> & {
    items?: FinancePaymentItemRow[];
    fileUrl?: string;
  }
>({
  id: undefined,
  no: '',
  supplierId: undefined,
  accountId: undefined,
  financeUserId: undefined,
  paymentTime: undefined,
  remark: '',
  fileUrl: undefined,
  totalPrice: 0,
  discountPrice: 0,
  paymentPrice: 0,
  items: [],
  status: 0,
});

const formType = ref<FormType>('create');
const itemFormRef = ref<InstanceType<typeof ItemForm>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'vertical',
  schema: useFormSchema(formType.value),
  showDefaultActions: false,
  handleValuesChange: (values, changedFields) => {
    if (formData.value) {
      if (changedFields.includes('supplierId')) {
        formData.value.supplierId = values.supplierId;
      }
      // 目的：同步到 item-form 组件，触发整体的价格计算
      if (changedFields.includes('discountPrice')) {
        formData.value.discountPrice = values.discountPrice;
        formData.value.paymentPrice =
          formData.value.totalPrice! - values.discountPrice;
        formApi.setValues({
          paymentPrice: formData.value.paymentPrice,
        });
      }
    }
  },
});

/** 更新付款项 */
function handleUpdateItems(items: FinancePaymentItemRow[]) {
  formData.value.items = items;
  formApi.setValues({
    items,
  });
}

/** 更新总金额 */
function handleUpdateTotalPrice(totalPrice: number) {
  formData.value.totalPrice = totalPrice;
  formApi.setValues({
    totalPrice: formData.value.totalPrice,
  });
}

/** 更新付款金额 */
function handleUpdatePaymentPrice(paymentPrice: number) {
  formData.value.paymentPrice = paymentPrice;
  formApi.setValues({
    paymentPrice: formData.value.paymentPrice,
  });
}

const [Modal, modalApi] = useVbenModal<{ formType: FormType; id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    if (!itemFormRef.value) {
      return;
    }
    try {
      itemFormRef.value.validate();
    } catch (error) {
      // 只拦截明细校验抛出的提示，其它程序异常继续抛出
      if (!(error instanceof Error) || error.name !== 'Error') {
        throw error;
      }
      ElMessage.error(error.message || '子表单验证失败');
      return;
    }

    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as ErpFinancePaymentSaveReqVO;
      await (formType.value === 'create'
        ? createFinancePayment(data)
        : updateFinancePayment(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = {};
      return;
    }
    const data = modalApi.getData()!;
    formType.value = data.formType;
    formApi.setDisabled(formType.value === 'detail');
    formApi.updateSchema(useFormSchema(formType.value));
    if (!data.id) {
      // 新增时，默认选中账户
      const accountList = await getSimpleAccountList();
      const defaultAccount = accountList.find((item) => item.defaultStatus);
      if (defaultAccount) {
        await formApi.setValues({ accountId: defaultAccount.id });
      }
      return;
    }
    modalApi.lock();
    try {
      const detail = await getFinancePayment(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      await formApi.setValues(formData.value, false);
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    :title="title"
    class="w-3/4"
    :close-on-click-modal="false"
    :show-confirm-button="formType !== 'detail'"
  >
    <Form class="mx-3">
      <template #items>
        <ItemForm
          ref="itemFormRef"
          :items="formData?.items"
          :supplier-id="formData?.supplierId"
          :disabled="formType === 'detail'"
          :discount-price="formData?.discountPrice ?? 0"
          @update:items="handleUpdateItems"
          @update:total-price="handleUpdateTotalPrice"
          @update:payment-price="handleUpdatePaymentPrice"
          class="w-full"
        />
      </template>
    </Form>
  </Modal>
</template>
