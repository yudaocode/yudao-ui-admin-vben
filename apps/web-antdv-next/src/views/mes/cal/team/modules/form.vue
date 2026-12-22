<!-- 班组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type { MesCalTeamRespVO, MesCalTeamSaveReqVO } from '#/api/mes/cal/team';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { createTeam, getTeam, updateTeam } from '#/api/mes/cal/team';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import MemberList from './member-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看班组';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}班组`;
});
const subTabsName = ref('member'); // 当前资源页签
const teamTabItems = [{ key: 'member', label: '班组成员' }];
const formData = ref<MesCalTeamRespVO>();
const isDetail = computed(() => formType.value === 'detail'); // 是否查看模式

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 100,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (isDetail.value) {
      await modalApi.close();
      return;
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesCalTeamSaveReqVO;
      // 提交请求
      if (formType.value === 'create') {
        const id = await createTeam(data);
        formData.value = { ...data, id: id as number } as MesCalTeamRespVO;
        await formApi.setFieldValue('id', id);
        formType.value = 'update';
      } else {
        await updateTeam(data);
        formData.value = { ...formData.value, ...data } as MesCalTeamRespVO;
      }
      // 发送操作成功的事件
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    subTabsName.value = 'member';
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(data.formType, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getTeam(data.id);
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
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4" />
    <Tabs
      v-if="formType !== 'create' && formData?.id"
      v-model:active-key="subTabsName"
      :items="teamTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <MemberList
          v-if="item.key === 'member'"
          :form-type="formType"
          :team-id="formData.id"
        />
      </template>
    </Tabs>
  </Modal>
</template>
