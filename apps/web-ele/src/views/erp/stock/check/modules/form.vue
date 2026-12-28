<!-- 库存盘点单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType, StockCheckItemRow } from '../data';

import type {
  ErpImportRespVO,
  ErpStockCheckRespVO,
  ErpStockCheckSaveReqVO,
} from '#/api/erp/stock/check';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createStockCheck,
  getStockCheck,
  updateStockCheck,
} from '#/api/erp/stock/check';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ImportForm from './import-form.vue';
import ItemForm from './item-form.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => {
  if (formType.value === 'create') {
    return '新增库存盘点单';
  }
  if (formType.value === 'edit') {
    return '编辑库存盘点单';
  }
  return '库存盘点单详情';
});
const formData = ref<
  Omit<Partial<ErpStockCheckRespVO>, 'items'> & { items?: StockCheckItemRow[] }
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

/** 更新盘点单项 */
function handleUpdateItems(items: StockCheckItemRow[]) {
  formData.value = {
    ...formData.value,
    items,
  } as ErpStockCheckRespVO;
  formApi.setValues({
    items,
  });
}

const [ImportModal, importModalApi] = useVbenModal({
  connectedComponent: ImportForm,
  destroyOnClose: true,
});

/** 导入库存盘点单明细 */
function handleImport() {
  importModalApi.open();
}

/** 追加导入的库存盘点单明细：新增时默认带的未选产品空行会被移除 */
function handleImportItems(result: ErpImportRespVO) {
  if (result.rows.length === 0) {
    return;
  }
  const items = (formData.value?.items ?? []).filter((item) => item.productId);
  handleUpdateItems([...items, ...result.rows]);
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
      const data = (await formApi.getValues()) as ErpStockCheckSaveReqVO;
      await (formType.value === 'create'
        ? createStockCheck(data)
        : updateStockCheck(data));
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
      return;
    }
    modalApi.lock();
    try {
      const detail = await getStockCheck(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      await formApi.setValues(formData.value);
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
          @import="handleImport"
        />
      </template>
    </Form>
    <ImportModal @success="handleImportItems" />
  </Modal>
</template>
