<script lang="ts" setup>
import type {
  FmsAuxiliaryItemRespVO,
  FmsAuxiliaryItemSaveReqVO,
} from '#/api/fms/config/auxiliary/item';
import type { FmsAuxiliaryTypeRespVO } from '#/api/fms/config/auxiliary/type';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import { FMS_AUXILIARY_TYPE } from '@vben/constants';

import { ElMessage } from 'element-plus';

import {
  createAuxiliaryItem,
  updateAuxiliaryItem,
} from '#/api/fms/config/auxiliary/item';
import { $t } from '#/locales';
import { useFmsStore } from '#/views/fms/store/fms';

import { useItemFormSchema } from '../data';

defineOptions({ name: 'FmsAuxiliaryItemForm' });

const emit = defineEmits<{ success: [] }>();

const fmsStore = useFmsStore();

const title = computed(() =>
  formData.value?.id
    ? '编辑辅助核算'
    : `新增${auxiliaryType.value?.name || '辅助核算'}`,
);
const auxiliaryType = ref<FmsAuxiliaryTypeRespVO>();
const formData = ref<FmsAuxiliaryItemRespVO>();

const isInventory = computed(
  () => auxiliaryType.value?.type === FMS_AUXILIARY_TYPE.INVENTORY,
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 88,
  },
  layout: 'horizontal',
  schema: useItemFormSchema(false),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const accountSetId = fmsStore.getAccountSetId;
    if (!accountSetId || !auxiliaryType.value?.id) {
      return;
    }
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      const data: FmsAuxiliaryItemSaveReqVO = {
        ...formData.value,
        accountSetId,
        auxiliaryTypeId: auxiliaryType.value.id,
        code: values.code,
        name: values.name,
        remark: values.remark,
        specification: values.specification,
        unit: values.unit,
      };
      await (formData.value?.id
        ? updateAuxiliaryItem(data)
        : createAuxiliaryItem(data));
      await modalApi.close();
      emit('success');
      ElMessage.success(
        $t(
          formData.value?.id
            ? 'ui.actionMessage.updateSuccess'
            : 'ui.actionMessage.createSuccess',
        ),
      );
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      auxiliaryType.value = undefined;
      return;
    }
    const data = modalApi.getData() as {
      auxiliaryType: FmsAuxiliaryTypeRespVO;
      row?: FmsAuxiliaryItemRespVO;
    };
    auxiliaryType.value = data.auxiliaryType;
    formData.value = data.row;
    // 存货类别展示规格、单位；schema 之外的字段不会随表单提交，等价于源项目提交前清空
    await formApi.setState({ schema: useItemFormSchema(isInventory.value) });
    await formApi.setValues(
      data.row ? { ...data.row } : { code: '', name: '', remark: '' },
    );
  },
});
</script>

<template>
  <Modal :title="title" class="w-[520px]">
    <Form class="mx-4" />
  </Modal>
</template>
