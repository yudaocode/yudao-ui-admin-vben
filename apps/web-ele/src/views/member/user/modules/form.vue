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

const emit = defineEmits(['success']);
const formData = ref<MemberUserUpdateReqVO>();
const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['会员'])
    : $t('ui.actionTitle.create', ['会员']);
});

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

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    const data = (await formApi.getValues()) as MemberUserUpdateReqVO;
    try {
      await updateUser(data);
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
    // 加载数据
    const data = modalApi.getData() as MemberUserUpdateReqVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getUser(data.id);
      // 设置到 values
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-1/2">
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
