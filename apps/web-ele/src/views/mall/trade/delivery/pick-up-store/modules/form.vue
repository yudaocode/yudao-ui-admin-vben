<!-- 自提门店新增和编辑表单 -->
<script lang="ts" setup>
import type {
  DeliveryPickUpStoreRespVO,
  DeliveryPickUpStoreSaveReqVO,
} from '#/api/mall/trade/delivery/pick-up-store';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import dayjs from 'dayjs';
import { ElButton, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDeliveryPickUpStore,
  getDeliveryPickUpStore,
  updateDeliveryPickUpStore,
} from '#/api/mall/trade/delivery/pick-up-store';
import {
  bd09ToGcj02,
  gcj02ToBd09,
  MapDialog,
  toMapCoordinate,
} from '#/components/map';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
// rangeTime：仅前端使用的营业时间段，提交时由 fieldMappingTime 拆分为 openingTime/closingTime
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}门店`);
const formData = ref<
  DeliveryPickUpStoreRespVO & { rangeTime?: dayjs.Dayjs[] }
>();

const mapDialogRef = ref<InstanceType<typeof MapDialog>>(); // 地图选点弹窗

/** 打开地图选点：门店坐标为 GCJ02，百度地图使用 BD09 */
async function openMapDialog() {
  const values = await formApi.getValues();
  const coordinate = toMapCoordinate(values.longitude, values.latitude);
  const point = coordinate
    ? gcj02ToBd09(coordinate.longitude, coordinate.latitude)
    : undefined;
  mapDialogRef.value?.open(point?.longitude, point?.latitude);
}

/** 地图选点确认：BD09 转回 GCJ02 回填 */
async function handleMapConfirm(data: { latitude: string; longitude: string }) {
  const coordinate = toMapCoordinate(data.longitude, data.latitude);
  if (!coordinate) {
    return;
  }
  const point = bd09ToGcj02(coordinate.longitude, coordinate.latitude);
  await formApi.setFieldValue('longitude', Number(point.longitude.toFixed(6)));
  await formApi.setFieldValue('latitude', Number(point.latitude.toFixed(6)));
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  fieldMappingTime: [['rangeTime', ['openingTime', 'closingTime'], 'HH:mm']],
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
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
      const data = (await formApi.getValues()) as DeliveryPickUpStoreSaveReqVO;
      await (formData.value?.id
        ? updateDeliveryPickUpStore(data)
        : createDeliveryPickUpStore(data));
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
    const data = modalApi.getData() as DeliveryPickUpStoreRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const res = await getDeliveryPickUpStore(data.id);
      if (!res) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = res;
      formData.value.rangeTime = [
        dayjs(formData.value.openingTime, 'HH:mm'),
        dayjs(formData.value.closingTime, 'HH:mm'),
      ];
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
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
    <template #prepend-footer>
      <ElButton @click="openMapDialog"> 获取经纬度 </ElButton>
    </template>
  </Modal>

  <!-- 地图选点弹窗 -->
  <MapDialog ref="mapDialogRef" @confirm="handleMapConfirm" />
</template>
