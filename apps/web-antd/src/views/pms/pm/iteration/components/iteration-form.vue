<script lang="ts" setup>
import type { PmsIterationSaveReqVO } from '#/api/pms/pm/iteration';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createIteration,
  getIteration,
  updateIteration,
} from '#/api/pms/pm/iteration';
import { getProjectMemberList } from '#/api/pms/pm/project/member';

import { useIterationFormSchema } from '../list/data';

defineOptions({ name: 'PmsIterationForm' });

const emit = defineEmits(['success']); // 定义 success 事件，用于操作成功后的回调

const formType = ref<'create' | 'update'>('create'); // 表单类型：create - 新增；update - 修改
const formData = ref<PmsIterationSaveReqVO>(); // 表单数据
const dialogTitle = computed(() =>
  formType.value === 'create' ? '新建迭代' : '编辑迭代',
); // 弹窗标题

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 92,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useIterationFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  class: 'w-[720px]',
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    // 提交请求
    modalApi.lock();
    const data = {
      ...formData.value,
      ...values,
    } as PmsIterationSaveReqVO;
    try {
      if (formType.value === 'create') {
        await createIteration(data);
        message.success('创建成功');
      } else {
        await updateIteration(data);
        message.success('更新成功');
      }
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as {
      formType: 'create' | 'update';
      id?: number;
      projectId: number;
    };
    formType.value = data.formType;
    // 重置表单，新增时只携带项目编号
    formData.value = {
      name: '',
      projectId: data.projectId,
    };
    await formApi.reset();
    modalApi.lock();
    try {
      if (data.id) {
        formData.value = await getIteration(data.id);
        await formApi.setValues(formData.value);
      }
      // 加载项目成员，更新负责人选项
      const memberList = await getProjectMemberList(data.projectId);
      formApi.updateSchema([
        {
          fieldName: 'ownerUserId',
          componentProps: {
            options: memberList.map((member) => ({
              label: member.nickname,
              value: member.userId,
            })),
          },
        },
      ]);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="dialogTitle">
    <Form class="mx-4" />
  </Modal>
</template>
