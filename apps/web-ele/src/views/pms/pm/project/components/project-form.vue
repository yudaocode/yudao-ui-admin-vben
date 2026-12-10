<script lang="ts" setup>
import type { PmsProjectSaveReqVO } from '#/api/pms/pm/project';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage, ElRadioButton, ElRadioGroup } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createProject, getProject, updateProject } from '#/api/pms/pm/project';
import {
  PmsProjectLevel,
  PmsProjectType,
} from '#/views/pms/pm/utils/constants';

import { useProjectFormSchema } from '../list/data';

defineOptions({ name: 'PmsProjectForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formType.value === 'create' ? '新增' : '编辑'}项目`,
);
const formType = ref<'create' | 'update'>('create'); // 表单类型：create - 新增；update - 编辑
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
    icon: 'ep:folder',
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

const [Modal, modalApi] = useVbenModal<{
  formType: 'create' | 'update';
  id?: number;
}>({
  class: 'w-[760px]',
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      // 提交请求，合并表单值，修改时保留项目详情中的其他字段
      const data = {
        ...formData.value,
        ...(await formApi.getValues()),
      };
      if (formType.value === 'create') {
        await createProject(data);
        ElMessage.success('创建成功');
      } else {
        await updateProject(data);
        ElMessage.success('更新成功');
      }
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = modalApi.getData()!;
    formType.value = data.formType;
    // 重置表单为默认值
    formData.value = getDefaultFormData();
    await formApi.reset();
    if (data.id) {
      modalApi.lock();
      try {
        formData.value = await getProject(data.id);
        await formApi.setValues(formData.value);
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
          <ElRadioGroup
            :model-value="slotProps.componentField.modelValue"
            @update:model-value="
              slotProps.componentField['onUpdate:modelValue']
            "
          >
            <ElRadioButton :value="PmsProjectType.GENERAL">
              通用项目
            </ElRadioButton>
            <ElRadioButton :value="PmsProjectType.AGILE">
              敏捷开发项目
            </ElRadioButton>
          </ElRadioGroup>
          <div class="mt-2 text-[13px] text-[var(--el-text-color-secondary)]">
            {{ projectTypeTip(slotProps.componentField.modelValue) }}
          </div>
        </div>
      </template>
    </Form>
  </Modal>
</template>
