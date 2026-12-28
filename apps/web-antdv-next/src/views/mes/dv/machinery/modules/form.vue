<!-- 设备台账新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesDvMachineryRespVO,
  MesDvMachinerySaveReqVO,
} from '#/api/mes/dv/machinery';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BarcodeBizTypeEnum } from '@vben/constants';

import { Button, message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  createMachinery,
  getMachinery,
  updateMachinery,
} from '#/api/mes/dv/machinery';
import { $t } from '#/locales';
import { BarcodeDetail } from '#/views/mes/wm/barcode/components';

import { useFormSchema } from '../data';
import CheckRecordList from './check-record-list.vue';
import MaintenRecordList from './mainten-record-list.vue';
import RepairList from './repair-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const subTabsName = ref('check'); // 当前资源页签
const machineryTabItems = [
  { key: 'check', label: '点检记录' },
  { key: 'mainten', label: '保养记录' },
  { key: 'repair', label: '维修记录' },
];
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看设备';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}设备`;
});
const formData = ref<MesDvMachineryRespVO>();
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>();
const isDetail = computed(() => formType.value === 'detail'); // 是否查看模式

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

/** 查看设备条码 */
function handleBarcode() {
  if (!formData.value?.id) {
    return;
  }
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id,
    BarcodeBizTypeEnum.MACHINERY,
    formData.value.code,
    formData.value.name,
  );
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (isDetail.value) {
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
      const data = (await formApi.getValues()) as MesDvMachinerySaveReqVO;
      // 提交请求
      await (data.id ? updateMachinery(data) : createMachinery(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    subTabsName.value = 'check';
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getMachinery(data.id);
      if (!detail) {
        message.warning('记录不存在或已删除');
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
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4" />
    <Tabs
      v-if="formType !== 'create' && formData?.id"
      v-model:active-key="subTabsName"
      :items="machineryTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <CheckRecordList
          v-if="item.key === 'check'"
          :machinery-id="formData.id"
        />
        <MaintenRecordList
          v-else-if="item.key === 'mainten'"
          :machinery-id="formData.id"
        />
        <RepairList
          v-else-if="item.key === 'repair'"
          :machinery-id="formData.id"
        />
      </template>
    </Tabs>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <Button
          v-if="isDetail && formData?.id"
          type="primary"
          @click="handleBarcode"
        >
          查看条码
        </Button>
      </div>
    </template>
    <BarcodeDetail ref="barcodeDetailRef" />
  </Modal>
</template>
