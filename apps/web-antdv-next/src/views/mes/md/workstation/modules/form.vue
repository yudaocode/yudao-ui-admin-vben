<!-- 工作站新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesMdWorkstationRespVO,
  MesMdWorkstationSaveReqVO,
} from '#/api/mes/md/workstation';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BarcodeBizTypeEnum } from '@vben/constants';

import { Button, message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  createWorkstation,
  getWorkstation,
  updateWorkstation,
} from '#/api/mes/md/workstation';
import { $t } from '#/locales';
import { BarcodeDetail } from '#/views/mes/wm/barcode/components';

import { useFormSchema } from '../data';
import MachineList from './machine-list.vue';
import ToolList from './tool-list.vue';
import WorkerList from './worker-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const subTabsName = ref('machine'); // 当前资源页签
const workstationTabItems = [
  { key: 'machine', label: '设备资源' },
  { key: 'tool', label: '工装夹具' },
  { key: 'worker', label: '人力资源' },
];
const isDetail = computed(() => formType.value === 'detail'); // 是否查看模式
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看工作站';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}工作站`;
});
const formData = ref<Partial<MesMdWorkstationRespVO>>();
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>();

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

/** 查看工作站条码 */
function handleBarcode() {
  if (!formData.value?.id) {
    return;
  }
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id,
    BarcodeBizTypeEnum.WORKSTATION,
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
      const data = (await formApi.getValues()) as MesMdWorkstationSaveReqVO;
      // 提交请求
      if (formType.value === 'create') {
        const id = await createWorkstation(data);
        formData.value = { ...data, id } as MesMdWorkstationRespVO;
        await formApi.setFieldValue('id', id);
        formType.value = 'update';
      } else {
        await updateWorkstation(data);
        formData.value = {
          ...formData.value,
          ...data,
        } as MesMdWorkstationRespVO;
      }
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
    subTabsName.value = 'machine';
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(data.formType, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getWorkstation(data.id);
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
      :items="workstationTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <MachineList
          v-if="item.key === 'machine'"
          :form-type="formType"
          :workstation-id="formData.id"
        />
        <ToolList
          v-else-if="item.key === 'tool'"
          :form-type="formType"
          :workstation-id="formData.id"
        />
        <WorkerList
          v-else-if="item.key === 'worker'"
          :form-type="formType"
          :workstation-id="formData.id"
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
