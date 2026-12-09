<!-- 库存调拨单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType, StockMoveItemRow } from '../data';

import type {
  ErpStockMoveRespVO,
  ErpStockMoveSaveReqVO,
} from '#/api/erp/stock/move';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createStockMove,
  getStockMove,
  updateStockMove,
} from '#/api/erp/stock/move';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ItemForm from './item-form.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => {
  if (formType.value === 'create') {
    return $t('ui.actionTitle.create', ['库存调拨单']);
  }
  if (formType.value === 'edit') {
    return $t('ui.actionTitle.edit', ['库存调拨单']);
  }
  return '库存调拨单详情';
});
const formData = ref<
  Omit<Partial<ErpStockMoveRespVO>, 'items'> & { items?: StockMoveItemRow[] }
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
});

/** 更新调拨单项 */
function handleUpdateItems(items: StockMoveItemRow[]) {
  formData.value = {
    ...formData.value,
    items,
  } as ErpStockMoveRespVO;
  formApi.setValues({
    items,
  });
}

const [Modal, modalApi] = useVbenModal<{ formType: FormType; id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    const itemFormInstance = Array.isArray(itemFormRef.value)
      ? itemFormRef.value[0]
      : itemFormRef.value;
    try {
      itemFormInstance.validate();
    } catch (error: any) {
      ElMessage.error(error.message || '子表单验证失败');
      return;
    }

    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as ErpStockMoveSaveReqVO;
      await (formType.value === 'create'
        ? createStockMove(data)
        : updateStockMove(data));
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
    if (!data.id) return;
    modalApi.lock();
    try {
      formData.value = await getStockMove(data.id);
      await formApi.setValues(formData.value);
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
          :items="formData?.items ?? []"
          :disabled="formType === 'detail'"
          @update:items="handleUpdateItems"
        />
      </template>
    </Form>
  </Modal>
</template>
