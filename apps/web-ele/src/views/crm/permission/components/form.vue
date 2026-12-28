<!-- 团队成员新增和编辑表单 -->
<script lang="ts" setup>
import type {
  CrmPermissionRespVO,
  CrmPermissionSaveReqVO,
  CrmPermissionUpdateReqVO,
} from '#/api/crm/permission';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createPermission, updatePermission } from '#/api/crm/permission';
import { $t } from '#/locales';

import { useFormSchema } from './data';

/** 团队成员表单：ids 存在时为编辑（批量修改权限级别） */
type PermissionFormData = Partial<CrmPermissionSaveReqVO> & { ids?: number[] };

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.ids ? '编辑' : '新增'}团队成员`,
);
const formData = ref<PermissionFormData>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<
  CrmPermissionRespVO & { ids?: number[] }
>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as CrmPermissionSaveReqVO &
        CrmPermissionUpdateReqVO;
      await (formData.value?.ids
        ? updatePermission(data)
        : createPermission(data));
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
    const data = modalApi.getData();
    if (!data || !data.bizType || !data.bizId) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = {
        ids: data.ids ?? (data.id ? [data.id] : undefined),
        userId: undefined,
        bizType: data.bizType,
        bizId: data.bizId,
        level: data.level,
      };
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-2/5" :title="title">
    <Form class="mx-4" />
  </Modal>
</template>
