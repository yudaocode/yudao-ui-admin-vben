<!-- 库位新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesWmWarehouseAreaRespVO,
  MesWmWarehouseAreaSaveReqVO,
} from '#/api/mes/wm/warehouse/area';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BarcodeBizTypeEnum } from '@vben/constants';

import { ElButton, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createWarehouseArea,
  getWarehouseArea,
  updateWarehouseArea,
} from '#/api/mes/wm/warehouse/area';
import { getWarehouseLocation } from '#/api/mes/wm/warehouse/location';
import { $t } from '#/locales';
import { BarcodeDetail } from '#/views/mes/wm/barcode/components';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const formType = ref<FormType>('create');

const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看库位';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}库位`;
});

const formData = ref<MesWmWarehouseAreaRespVO>();
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

/** 查看条码 */
function handleBarcode() {
  if (!formData.value?.id) {
    return;
  }
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id,
    BarcodeBizTypeEnum.AREA,
    formData.value.code,
    formData.value.name,
  );
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (formType.value === 'detail') {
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
      const data = (await formApi.getValues()) as MesWmWarehouseAreaSaveReqVO;
      // 提交请求
      await (formData.value?.id
        ? updateWarehouseArea(data)
        : createWarehouseArea(data));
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
    const data = modalApi.getData() as {
      formType: FormType;
      id?: number;
      locationId?: number;
      warehouseId?: number;
    };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (data?.id) {
      modalApi.lock();
      try {
        const detail = await getWarehouseArea(data.id);
        if (!detail) {
          ElMessage.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        formData.value = detail;
        await formApi.setValues(formData.value);
      } finally {
        modalApi.unlock();
      }
      return;
    }
    // 新增态：根据父级上下文带入仓库/库区
    let warehouseId = data?.warehouseId;
    if (data?.locationId) {
      if (!warehouseId) {
        try {
          const location = await getWarehouseLocation(data.locationId);
          warehouseId = location?.warehouseId;
        } catch {
          // 忽略
        }
      }
      await formApi.setValues({
        warehouseId,
        locationId: data.locationId,
      });
    } else if (warehouseId) {
      await formApi.setFieldValue('warehouseId', warehouseId);
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
    <template v-if="formType === 'detail' && formData?.id" #prepend-footer>
      <ElButton @click="handleBarcode"> 查看条码 </ElButton>
    </template>
    <BarcodeDetail ref="barcodeDetailRef" />
  </Modal>
</template>
