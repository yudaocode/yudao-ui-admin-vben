<!-- 产品入库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesWmProductReceiptRespVO,
  MesWmProductReceiptSaveReqVO,
} from '#/api/mes/wm/product-receipt';

import { computed, ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { MesWmProductReceiptStatusEnum } from '@vben/constants';

import { ElButton, ElDivider, ElMessage, ElPopconfirm } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  checkProductReceiptQuantity,
  createProductReceipt,
  finishProductReceipt,
  getProductReceipt,
  stockProductReceipt,
  submitProductReceipt,
  updateProductReceipt,
} from '#/api/mes/wm/product-receipt';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import LineList from './line-list.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看产品入库单';
  }
  if (formType.value === 'stock') {
    return '执行上架';
  }
  if (formType.value === 'finish') {
    return '执行入库';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}产品入库单`;
});
const formType = ref<FormType>('create');
const formData = ref<MesWmProductReceiptRespVO>();
const originalSnapshot = ref(''); // 表单原始数据快照，用于提交时跳过未变更的保存请求
const isEditable = computed(() =>
  ['create', 'update'].includes(formType.value),
);
const isStock = computed(() => formType.value === 'stock'); // 是否为上架模式
const isFinish = computed(() => formType.value === 'finish'); // 是否为执行入库模式
const canSubmit = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesWmProductReceiptStatusEnum.PREPARE,
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
});

/** 提交入库单：表单有修改时先保存，再调用提交接口 */
async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid || !formData.value?.id) {
    return;
  }
  modalApi.lock();
  try {
    const current = JSON.stringify(await formApi.getValues());
    if (current !== originalSnapshot.value) {
      const data = (await formApi.getValues()) as MesWmProductReceiptSaveReqVO;
      await updateProductReceipt({ ...formData.value, ...data });
      originalSnapshot.value = current;
    }
    await submitProductReceipt(formData.value.id);
    ElMessage.success('提交成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

/** 执行上架：先确认，再在明细数量与行收货数量不一致时二次确认 */
async function handleStock() {
  if (!formData.value?.id) {
    return;
  }
  try {
    await confirm('确认执行上架？');
  } catch {
    return;
  }
  const quantityMatch = await checkProductReceiptQuantity(formData.value.id);
  if (!quantityMatch) {
    try {
      await confirm('明细数量与行收货数量不一致，确认执行上架？');
    } catch {
      return;
    }
  }
  modalApi.lock();
  try {
    await stockProductReceipt(formData.value.id);
    ElMessage.success('上架成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

/** 执行入库 */
async function handleFinish() {
  if (!formData.value?.id) {
    return;
  }
  modalApi.lock();
  try {
    await finishProductReceipt(formData.value.id);
    ElMessage.success('入库成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!isEditable.value) {
      await modalApi.close();
      return;
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesWmProductReceiptSaveReqVO;
      // 提交请求
      if (formData.value?.id) {
        await updateProductReceipt({ ...formData.value, ...data });
        formData.value = { ...formData.value, ...data };
      } else {
        const id = await createProductReceipt(data);
        formData.value = {
          ...data,
          id,
          status: MesWmProductReceiptStatusEnum.PREPARE,
        } as MesWmProductReceiptRespVO;
        await formApi.setFieldValue('id', id);
        await formApi.setFieldValue('status', formData.value.status);
        formType.value = 'update';
      }
      originalSnapshot.value = JSON.stringify(await formApi.getValues());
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
      originalSnapshot.value = '';
      return;
    }
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(!isEditable.value);
    modalApi.setState({ showConfirmButton: isEditable.value });
    if (data?.id) {
      modalApi.lock();
      try {
        const detail = await getProductReceipt(data.id);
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
    }
    originalSnapshot.value = JSON.stringify(await formApi.getValues());
  },
});

/** 入库前确认 */
async function confirmFinish() {
  try {
    await confirm('确认执行入库？执行后将更新库存台账。');
  } catch {
    return;
  }
  await handleFinish();
}
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
    <!-- 非新建模式展示物料信息 -->
    <template v-if="formData?.id">
      <ElDivider>物料信息</ElDivider>
      <div class="mx-4">
        <LineList :form-type="formType" :receipt-id="formData.id" />
      </div>
    </template>
    <template #prepend-footer>
      <div class="flex flex-auto items-center gap-2">
        <ElPopconfirm
          v-if="canSubmit"
          title="确认提交该产品入库单？【提交后将不能修改】"
          width="260"
          @confirm="handleSubmit"
        >
          <template #reference>
            <ElButton type="primary">提交</ElButton>
          </template>
        </ElPopconfirm>
        <ElButton v-if="isStock" type="primary" @click="handleStock">
          执行上架
        </ElButton>
        <ElButton v-if="isFinish" type="primary" @click="confirmFinish">
          执行入库
        </ElButton>
      </div>
    </template>
  </Modal>
</template>
