<script lang="ts" setup>
import type { PmsProjectSaveReqVO } from '#/api/pms/pm/project';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { PmsProjectLevel, PmsProjectType } from '@vben/constants';

import { message, Radio } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createProject, getProject, updateProject } from '#/api/pms/pm/project';

import { useProjectFormSchema } from '../list/data';

defineOptions({ name: 'PmsProjectForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value.id ? '编辑' : '新增'}项目`);
const formData = ref<PmsProjectSaveReqVO>(getDefaultFormData());

/** 项目类型说明 */
function projectTypeTip(type?: number) {
  return type === PmsProjectType.AGILE
    ? '适合敏捷研发协作，提供需求、迭代、任务、缺陷和甘特图。'
    : '适合日常任务协作，提供项目概况、任务和甘特图。';
}

/** 获得默认表单数据 */
function getDefaultFormData(): PmsProjectSaveReqVO {
  return {
    id: undefined,
    name: '',
    type: PmsProjectType.GENERAL,
    level: PmsProjectLevel.NORMAL,
    description: '',
    openStatus: false,
    icon: 'lucide:folder',
    startTime: undefined,
    endTime: undefined,
    memberUserIds: [],
  };
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 96,
  },
  layout: 'horizontal',
  schema: useProjectFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  class: 'w-[760px]',
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = {
        ...formData.value,
        ...(await formApi.getValues()),
      };
      if (data.id) {
        await updateProject(data);
        message.success('更新成功');
      } else {
        await createProject(data);
        message.success('创建成功');
      }
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData()!;
    // 重置表单为默认值
    formData.value = { ...getDefaultFormData(), id: data.id };
    await formApi.reset();
    if (data.id) {
      modalApi.lock();
      try {
        formData.value = await getProject(data.id);
        await formApi.setValues(formData.value);
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
    }
  },
});
</script>

<template>
  <Modal :title="title">
    <Form class="mx-4">
      <template #type="slotProps">
        <div class="w-full">
          <Radio.Group
            option-type="button"
            :options="[
              { label: '通用项目', value: PmsProjectType.GENERAL },
              { label: '敏捷开发项目', value: PmsProjectType.AGILE },
            ]"
            :value="slotProps.componentField.modelValue"
            @update:value="slotProps.componentField['onUpdate:modelValue']"
          />
          <div class="mt-2 text-[13px] text-muted-foreground">
            {{ projectTypeTip(slotProps.componentField.modelValue) }}
          </div>
        </div>
      </template>
    </Form>
  </Modal>
</template>
