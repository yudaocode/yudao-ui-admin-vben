<!-- 用车申请新增和编辑表单 -->
<script lang="ts" setup>
import type { OaVehicleRespVO } from '#/api/oa/vehicle';
import type {
  OaVehicleApplyRespVO,
  OaVehicleApplySaveReqVO,
} from '#/api/oa/vehicle/apply';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createVehicleApply,
  getVehicleApply,
  updateVehicleApply,
} from '#/api/oa/vehicle/apply';
import { $t } from '#/locales';

import { OaVehicleSelect } from '../../components';
import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}用车申请`);
const formData = ref<OaVehicleApplyRespVO>();

const selectedVehicle = computed(() => {
  if (formData.value?.vehicleId === undefined) {
    return undefined;
  }
  return {
    id: formData.value.vehicleId,
    no: formData.value.vehicleNo,
  };
}); // 编辑时回显的车辆

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 校验预计回车时间晚于出车时间
      const data = (await formApi.getValues()) as OaVehicleApplySaveReqVO;
      if (Number(data.startTime) >= Number(data.endTime)) {
        ElMessage.warning('预计回车时间必须晚于预计出车时间');
        return;
      }
      // 保存草稿，提交审批由列表单独操作
      await (formData.value?.id
        ? updateVehicleApply(data)
        : createVehicleApply(data));
      // 关闭并提示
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
    const data = modalApi.getData() as { id?: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getVehicleApply(data.id);
      // 设置到 values
      await formApi.setValues(formData.value);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 回填选中的车牌号 */
function handleVehicleSelected(vehicle?: OaVehicleRespVO) {
  if (formData.value) {
    formData.value.vehicleNo = vehicle?.no;
  }
}
</script>

<template>
  <Modal :title="title" class="w-2/3">
    <Form class="mx-4">
      <template #vehicleId="slotProps">
        <OaVehicleSelect
          :model-value="slotProps.componentField.modelValue"
          :selected-vehicle="selectedVehicle"
          @update:model-value="slotProps.componentField['onUpdate:modelValue']"
          @change="handleVehicleSelected"
        />
      </template>
    </Form>
  </Modal>
</template>
