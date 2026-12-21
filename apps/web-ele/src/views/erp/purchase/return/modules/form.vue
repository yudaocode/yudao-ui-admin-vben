<!-- 采购退货新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType, PurchaseReturnItemRow } from '../data';

import type { ErpPurchaseOrderRespVO } from '#/api/erp/purchase/order';
import type {
  ErpPurchaseReturnRespVO,
  ErpPurchaseReturnSaveReqVO,
} from '#/api/erp/purchase/return';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getSimpleAccountList } from '#/api/erp/finance/account';
import {
  createPurchaseReturn,
  getPurchaseReturn,
  updatePurchaseReturn,
} from '#/api/erp/purchase/return';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ItemForm from './item-form.vue';
import PurchaseOrderSelect from './purchase-order-select.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => {
  if (formType.value === 'create') {
    return '新增采购退货';
  }
  if (formType.value === 'edit') {
    return '编辑采购退货';
  }
  return '采购退货详情';
});
const formData = ref<
  Omit<Partial<ErpPurchaseReturnRespVO>, 'items'> & {
    items?: PurchaseReturnItemRow[];
    accountId?: number;
    discountPercent?: number;
    fileUrl?: string;
    order?: ErpPurchaseOrderRespVO;
    orderId?: number;
    orderNo?: string;
    supplierId?: number;
  }
>({
  id: undefined,
  no: undefined,
  accountId: undefined,
  returnTime: undefined,
  remark: undefined,
  fileUrl: undefined,
  discountPercent: 0,
  supplierId: undefined,
  discountPrice: 0,
  totalPrice: 0,
  otherPrice: 0,
  items: [],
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
    // 目的：同步到 item-form 组件，触发整体的价格计算
    if (formData.value) {
      if (changedFields.includes('otherPrice')) {
        formData.value.otherPrice = values.otherPrice;
      }
      if (changedFields.includes('discountPercent')) {
        formData.value.discountPercent = values.discountPercent;
      }
    }
  },
});

/** 更新采购退货项 */
function handleUpdateItems(items: PurchaseReturnItemRow[]) {
  formData.value.items = items;
  formApi.setValues({
    items,
  });
}

/** 更新其他费用 */
function handleUpdateOtherPrice(otherPrice: number) {
  formApi.setValues({
    otherPrice,
  });
}

/** 更新优惠金额 */
function handleUpdateDiscountPrice(discountPrice: number | undefined) {
  formApi.setValues({
    discountPrice,
  });
}

/** 更新总金额 */
function handleUpdateTotalPrice(totalPrice: number) {
  formApi.setValues({
    totalPrice,
  });
}

/** 选择采购订单 */
async function handleUpdateOrder(order: ErpPurchaseOrderRespVO) {
  // 订单未设置结算账户时，保留当前选择
  const { accountId } = await formApi.getValues();
  formData.value = {
    ...formData.value,
    orderId: order.id,
    orderNo: order.no!,
    supplierId: order.supplierId!,
    accountId: order.accountId ?? accountId,
    remark: order.remark!,
    discountPercent: order.discountPercent!,
    fileUrl: order.fileUrl!,
  };
  // 将订单项设置到退货单项
  order.items!.forEach((item: any) => {
    item.totalCount = item.count;
    item.count = (item.inCount ?? 0) - (item.returnCount ?? 0);
    item.orderItemId = item.id;
    item.id = undefined;
  });
  formData.value.items = order.items!.filter(
    (item) => item.count && item.count > 0,
  ) as PurchaseReturnItemRow[];
  formApi.setValues(formData.value, false);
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
      const data = (await formApi.getValues()) as ErpPurchaseReturnSaveReqVO;
      await (formType.value === 'create'
        ? createPurchaseReturn(data)
        : updatePurchaseReturn(data));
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
      const detail = await getPurchaseReturn(data.id);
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
          :disabled="formType === 'detail'"
          :discount-percent="formData?.discountPercent ?? 0"
          :other-price="formData?.otherPrice ?? 0"
          @update:items="handleUpdateItems"
          @update:discount-price="handleUpdateDiscountPrice"
          @update:other-price="handleUpdateOtherPrice"
          @update:total-price="handleUpdateTotalPrice"
        />
      </template>
      <template #orderNo>
        <PurchaseOrderSelect
          :order-no="formData?.orderNo"
          @update:order="handleUpdateOrder"
        />
      </template>
    </Form>
  </Modal>
</template>
