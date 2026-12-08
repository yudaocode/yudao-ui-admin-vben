<script lang="ts" setup>
import type { AiSkillRespVO, AiSkillSaveReqVO } from '#/api/ai1/skill';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElAlert, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createSkillMy, getSkill, updateSkillMy } from '#/api/ai1/skill';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

/** AI 技能表单：用户侧个人技能的新增、修改 */
defineOptions({ name: 'AiSkillForm' });

const emit = defineEmits(['success']);
const formData = ref<AiSkillRespVO>();
const isUpdate = ref(false); // 是否为修改
const getTitle = computed(() => {
  return isUpdate.value
    ? $t('ui.actionTitle.edit', ['技能'])
    : $t('ui.actionTitle.create', ['技能']);
});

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
    // 提交表单
    const data = (await formApi.getValues()) as AiSkillSaveReqVO;
    try {
      await (isUpdate.value ? updateSkillMy(data) : createSkillMy(data));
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
    // 根据新增/修改，切换名称的可编辑状态
    const data = modalApi.getData() as AiSkillRespVO | undefined;
    isUpdate.value = !!data?.id;
    formApi.setState({ schema: useFormSchema(isUpdate.value) });
    if (!data || !data.id) {
      return;
    }
    // 加载数据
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
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[620px]">
    <ElAlert
      v-if="!isUpdate"
      class="mx-4 mb-4"
      type="info"
      :closable="false"
      show-icon
      title="创建后自动生成 SKILL.md 与 scripts/、reference/，可在“文件管理”中编辑"
    />
    <Form class="mx-4" />
  </Modal>
</template>
