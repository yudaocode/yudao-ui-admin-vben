<!-- 盘点任务新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesWmStockTakingTaskRespVO,
  MesWmStockTakingTaskSaveReqVO,
} from '#/api/mes/wm/stocktaking/task';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { MesWmStockTakingTaskStatusEnum } from '@vben/constants';
import { useUserStore } from '@vben/stores';

import { Button, message, Popconfirm, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  createStockTaking,
  finishStockTaking,
  getStockTaking,
  submitStockTaking,
  updateStockTaking,
} from '#/api/mes/wm/stocktaking/task';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import LineList from './line-list.vue';
import ResultList from './result-list.vue';

const emit = defineEmits<{ success: [] }>();

const userStore = useUserStore();
const { hasAccessByCodes } = useAccess();
const formType = ref<FormType>('create');

const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看盘点任务';
  }
  if (formType.value === 'execute') {
    return '执行盘点';
  }
  if (formType.value === 'submit') {
    return '提交盘点任务';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}盘点任务`;
});

const formData = ref<MesWmStockTakingTaskRespVO>();
const subTabsName = ref('lines'); // 子表当前 tab
const originalSnapshot = ref(''); // 表单原始数据快照，用于提交时跳过未变更的保存请求

const isEditable = computed(() =>
  ['create', 'update'].includes(formType.value),
);
const isExecute = computed(() => formType.value === 'execute'); // 是否执行盘点模式
const isSubmit = computed(() => formType.value === 'submit'); // 是否提交模式
const canSubmit = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesWmStockTakingTaskStatusEnum.PREPARE,
);
const showLineTab = computed(() => !formData.value?.blindFlag); // 盲盘不展示盘点清单
const showResultTab = computed(
  () =>
    isExecute.value ||
    (!!formData.value?.status &&
      formData.value.status !== MesWmStockTakingTaskStatusEnum.PREPARE),
);
const stockTakingTabItems = computed(() => [
  ...(showLineTab.value ? [{ key: 'lines', label: '盘点清单' }] : []),
  ...(showResultTab.value ? [{ key: 'results', label: '盘点结果' }] : []),
]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
});

/** 提交盘点任务：表单有修改时先保存，再调用提交接口 */
async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid || !formData.value?.id) {
    return;
  }
  modalApi.lock();
  try {
    const current = JSON.stringify(await formApi.getValues());
    if (current !== originalSnapshot.value) {
      const data = (await formApi.getValues()) as MesWmStockTakingTaskSaveReqVO;
      await updateStockTaking({ ...formData.value, ...data });
      originalSnapshot.value = current;
    }
    await submitStockTaking(formData.value.id);
    message.success('提交成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

/** 执行盘点 */
async function handleExecute() {
  if (!formData.value?.id) {
    return;
  }
  modalApi.lock();
  try {
    await finishStockTaking(formData.value.id);
    message.success('执行盘点成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!isEditable.value) {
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
      const data = (await formApi.getValues()) as MesWmStockTakingTaskSaveReqVO;
      // 提交请求
      if (formData.value?.id) {
        await updateStockTaking({ ...formData.value, ...data });
        const detail = await getStockTaking(formData.value.id);
        if (!detail) {
          message.warning('保存成功，但未找到盘点任务');
          emit('success');
          await modalApi.close();
          return;
        }
        formData.value = detail;
      } else {
        const id = await createStockTaking(data);
        const detail = await getStockTaking(id);
        if (!detail) {
          message.warning('保存成功，但未找到盘点任务');
          emit('success');
          await modalApi.close();
          return;
        }
        formData.value = detail;
        await formApi.setFieldValue('id', id);
        await formApi.setFieldValue('status', formData.value.status);
        formType.value = 'update';
      }
      originalSnapshot.value = JSON.stringify(await formApi.getValues());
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
      originalSnapshot.value = '';
      return;
    }
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    subTabsName.value = data.formType === 'execute' ? 'results' : 'lines';
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(!isEditable.value);
    modalApi.setState({ showConfirmButton: isEditable.value });
    if (data?.id) {
      modalApi.lock();
      try {
        const detail = await getStockTaking(data.id);
        if (!detail) {
          message.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        formData.value = detail;
        await formApi.setValues(formData.value);
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
    } else {
      // 新建时默认盘点人为当前登录用户
      await formApi.setFieldValue('userId', userStore.userInfo?.id);
    }
    originalSnapshot.value = JSON.stringify(await formApi.getValues());
  },
});
</script>

<template>
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4" />
    <Tabs
      v-if="formData?.id"
      v-model:active-key="subTabsName"
      :items="stockTakingTabItems"
      class="mx-4 mt-4"
      type="card"
    >
      <template #contentRender="{ item }">
        <LineList
          v-if="item.key === 'lines'"
          :form-type="formType"
          :task-id="formData.id"
        />
        <ResultList
          v-else-if="item.key === 'results'"
          :form-type="isExecute ? 'execute' : 'detail'"
          :task-id="formData.id"
        />
      </template>
    </Tabs>
    <template #prepend-footer>
      <div class="flex flex-auto items-center gap-2">
        <Popconfirm
          v-if="canSubmit || isSubmit"
          title="确认提交该盘点任务？【提交后将不能修改】"
          @confirm="handleSubmit"
        >
          <Button type="primary">提交</Button>
        </Popconfirm>
        <Popconfirm
          v-if="
            isExecute && hasAccessByCodes(['mes:wm-stock-taking-task:finish'])
          "
          title="确认执行盘点操作？"
          @confirm="handleExecute"
        >
          <Button type="primary">执行盘点</Button>
        </Popconfirm>
      </div>
    </template>
  </Modal>
</template>
