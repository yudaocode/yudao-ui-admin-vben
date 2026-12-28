<!-- 技能新增和编辑表单 -->
<script lang="ts" setup>
import type { AiSkillRespVO, AiSkillSaveReqVO } from '#/api/ai/skill';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElAlert, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createSkillMy, getSkill, updateSkillMy } from '#/api/ai/skill';
import { $t } from '#/locales';

import { useFormSchema } from '../../data';

defineOptions({ name: 'AiSkillForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}技能`);
const formData = ref<AiSkillRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 110,
  },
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
      // 提交请求
      const data = (await formApi.getValues()) as AiSkillSaveReqVO;
      await (formData.value?.id ? updateSkillMy(data) : createSkillMy(data));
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
      return;
    }
    // 先写入入口编号，详情返回前标题和保存分支即为编辑；再根据新增/修改，切换名称的可编辑状态
    const data = modalApi.getData() as AiSkillRespVO | undefined;
    formData.value = data?.id ? data : undefined;
    formApi.setState({ schema: useFormSchema(!!formData.value?.id) });
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getSkill(data.id);
      // 设置到 values：只回显表单字段
      await formApi.setValues({
        id: formData.value.id,
        name: formData.value.name,
        description: formData.value.description,
        version: formData.value.version,
        status: formData.value.status,
      });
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
  <Modal :title="title" class="w-[620px]">
    <ElAlert
      v-if="!formData?.id"
      class="mx-4 mb-4"
      type="info"
      :closable="false"
      show-icon
      title="创建后自动生成 SKILL.md 与 scripts/、reference/，可在“文件管理”中编辑"
    />
    <Form class="mx-4" />
  </Modal>
</template>
