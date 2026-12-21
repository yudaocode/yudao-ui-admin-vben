<!-- 盘点结果新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmStockTakingTaskResultRespVO,
  MesWmStockTakingTaskResultSaveReqVO,
} from '#/api/mes/wm/stocktaking/task/result';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getSimpleStockTakingTaskLineList } from '#/api/mes/wm/stocktaking/task/line';
import {
  createStockTakingResult,
  getStockTakingResult,
  updateStockTakingResult,
} from '#/api/mes/wm/stocktaking/task/result';
import { $t } from '#/locales';

import { useResultFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}盘点结果`);
const formData = ref<MesWmStockTakingTaskResultRespVO>();
const taskId = ref<number>(); // 所属盘点任务编号
const isExecute = ref(false); // 是否执行盘点模式（可选择盘点清单回填）

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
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
      const data =
        (await formApi.getValues()) as MesWmStockTakingTaskResultSaveReqVO;
      data.taskId = taskId.value as number;
      // 提交请求
      await (formData.value?.id
        ? updateStockTakingResult({ ...data, id: formData.value.id })
        : createStockTakingResult(data));
      await modalApi.close();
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
    const data = modalApi.getData() as {
      execute?: boolean;
      id?: number;
      taskId: number;
    };
    taskId.value = data.taskId;
    isExecute.value = !!data.execute;
    // 执行盘点模式：加载盘点清单作为可选项，供选择后回填
    const taskLines =
      isExecute.value || !!data.id
        ? await getSimpleStockTakingTaskLineList(data.taskId)
        : [];
    formApi.setState({
      schema: useResultFormSchema(formApi, taskLines, isExecute.value),
    });
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getStockTakingResult(data.id);
      if (!detail) {
        message.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      await formApi.setValues(formData.value);
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form />
  </Modal>
</template>
