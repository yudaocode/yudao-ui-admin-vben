<script lang="ts" setup>
import type {
  MesMdAutoCodePartRespVO,
  MesMdAutoCodePartSaveReqVO,
} from '#/api/mes/md/auto-code/part';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { MesAutoCodePartTypeEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createAutoCodePart,
  getAutoCodePart,
  updateAutoCodePart,
} from '#/api/mes/md/auto-code/part';
import { $t } from '#/locales';

import { usePartFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}规则分段`);
const formData = ref<Partial<MesMdAutoCodePartRespVO>>();

const [Form, formApi] = useVbenForm<MesMdAutoCodePartSaveReqVO>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: usePartFormSchema(),
  showDefaultActions: false,
});

/** 清理当前分段类型不需要的字段 */
function normalizePartData(data: MesMdAutoCodePartSaveReqVO) {
  if (data.type !== MesAutoCodePartTypeEnum.DATE) {
    data.dateFormat = undefined;
  }
  if (data.type !== MesAutoCodePartTypeEnum.FIX) {
    data.fixCharacter = undefined;
  }
  if (data.type !== MesAutoCodePartTypeEnum.SERIAL) {
    data.serialStartNo = undefined;
    data.serialStep = undefined;
    data.cycleFlag = false;
    data.cycleMethod = undefined;
  } else if (!data.cycleFlag) {
    data.cycleMethod = undefined;
  }
  return data;
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = normalizePartData(await formApi.getValues());
      // 提交请求
      await (formData.value?.id
        ? updateAutoCodePart(data)
        : createAutoCodePart(data));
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
      id?: number;
      maxSort?: number;
      ruleId: number;
    };
    if (!data?.id) {
      await formApi.setValues({
        ruleId: data.ruleId,
        sort: (data.maxSort || 0) + 1,
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getAutoCodePart(data.id);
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
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>
