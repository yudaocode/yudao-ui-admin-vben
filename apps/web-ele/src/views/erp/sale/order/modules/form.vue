<!-- 销售订单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType, SaleOrderItemRow } from '../data';

import type {
  ErpImportRespVO,
  ErpSaleOrderRespVO,
  ErpSaleOrderSaveReqVO,
} from '#/api/erp/sale/order';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getSimpleAccountList } from '#/api/erp/finance/account';
import {
  createSaleOrder,
  getSaleOrder,
  updateSaleOrder,
} from '#/api/erp/sale/order';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ImportForm from './import-form.vue';
import ItemForm from './item-form.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => {
  if (formType.value === 'create') {
    return '新增销售订单';
  }
  if (formType.value === 'edit') {
    return '编辑销售订单';
  }
  return '销售订单详情';
});
const formData = ref<
  Omit<Partial<ErpSaleOrderRespVO>, 'items'> & { items?: SaleOrderItemRow[] }
>();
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
    if (formData.value && changedFields.includes('discountPercent')) {
      formData.value.discountPercent = values.discountPercent;
    }
  },
});

/** 更新销售订单项 */
function handleUpdateItems(items: SaleOrderItemRow[]) {
  formData.value = { ...formData.value, items };
  formApi.setValues({
    items,
  });
}

const [ImportModal, importModalApi] = useVbenModal({
  connectedComponent: ImportForm,
  destroyOnClose: true,
});

/** 导入销售订单明细 */
function handleImport() {
  importModalApi.open();
}

/** 追加导入的销售订单明细：新增时默认带的未选产品空行会被移除 */
function handleImportItems(result: ErpImportRespVO) {
  if (result.rows.length === 0) {
    return;
  }
  const items = (formData.value?.items ?? []).filter((item) => item.productId);
  handleUpdateItems([...items, ...result.rows]);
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
      const data = (await formApi.getValues()) as ErpSaleOrderSaveReqVO;
      await (formType.value === 'create'
        ? createSaleOrder(data)
        : updateSaleOrder(data));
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
      formData.value = undefined;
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
      const detail = await getSaleOrder(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      await formApi.setValues(formData.value);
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
    :show-confirm-button="formType !== 'detail'"
  >
    <Form class="mx-3">
      <template #items>
        <ItemForm
          ref="itemFormRef"
          :items="formData?.items"
          :disabled="formType === 'detail'"
          :discount-percent="formData?.discountPercent ?? 0"
          @update:items="handleUpdateItems"
          @import="handleImport"
          @update:discount-price="handleUpdateDiscountPrice"
          @update:total-price="handleUpdateTotalPrice"
        />
      </template>
    </Form>
    <ImportModal @success="handleImportItems" />
  </Modal>
</template>
