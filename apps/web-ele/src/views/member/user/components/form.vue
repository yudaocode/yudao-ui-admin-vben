<!-- 会员用户编辑表单 -->
<script lang="ts" setup>
import type { MemberUserUpdateReqVO } from '#/api/member/user';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElButton, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getSimpleTagList } from '#/api/member/tag';
import { getUser, updateUser } from '#/api/member/user';
import { $t } from '#/locales';

import { TagForm } from '../../tag/components';
import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}会员用户`);
const formData = ref<MemberUserUpdateReqVO>();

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

const [TagFormModal, tagFormModalApi] = useVbenModal({
  connectedComponent: TagForm,
  destroyOnClose: true,
});

/** 新增标签后刷新当前选择项 */
async function handleTagCreated() {
  const tags = await getSimpleTagList();
  await formApi.updateSchema([
    {
      fieldName: 'tagIds',
      component: 'Select',
      componentProps: {
        options: tags.map((tag) => ({
          label: tag.name,
          value: tag.id,
        })),
      },
    },
  ]);
}

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as MemberUserUpdateReqVO;
      await updateUser(data);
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
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const user = await getUser(data.id);
      if (!user) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = user;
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
  <Modal class="w-1/2" :title="title">
    <Form class="mx-4" />
    <div v-access:code="['member:tag:create']" class="mx-4 mb-4">
      <ElButton
        link
        type="primary"
        @click="tagFormModalApi.setData(null).open()"
      >
        新增标签
      </ElButton>
    </div>
  </Modal>
  <TagFormModal @success="handleTagCreated" />
</template>
