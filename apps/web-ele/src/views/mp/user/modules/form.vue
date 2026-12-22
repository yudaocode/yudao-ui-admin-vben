<!-- 公众号粉丝编辑表单 -->
<script lang="ts" setup>
import type { MpTagSimpleRespVO } from '#/api/mp/tag';
import type { MpUserRespVO, MpUserUpdateReqVO } from '#/api/mp/user';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getUser, updateUser } from '#/api/mp/user';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = '编辑公众号粉丝';
const formData = ref<MpUserRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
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
      // 提交表单
      const values = (await formApi.getValues()) as MpUserUpdateReqVO;
      await updateUser({ ...formData.value, ...values });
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
    const data = modalApi.getData() as {
      id: number;
      tagList?: MpTagSimpleRespVO[];
    };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getUser(data.id);
      // 标签选项限定为粉丝所属公众号，列表页已加载的同公众号标签直接复用
      formApi.updateSchema([
        {
          fieldName: 'tagIds',
          componentProps: {
            accountId: formData.value.accountId,
            options: data.tagList,
          },
        },
      ]);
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
</script>

<template>
  <Modal :title="title" class="w-[600px]">
    <Form class="mx-4" />
  </Modal>
</template>
