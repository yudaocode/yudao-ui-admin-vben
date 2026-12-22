<!-- 来料检验单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type { MesQcIqcRespVO, MesQcIqcSaveReqVO } from '#/api/mes/qc/iqc';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { confirm, useVbenModal } from '@vben/common-ui';
import { MesQcStatusEnum, MesQcTypeEnum } from '@vben/constants';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  message,
  Tabs,
} from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { createIqc, finishIqc, getIqc, updateIqc } from '#/api/mes/qc/iqc';
import { $t } from '#/locales';

import { QcIndicatorResultList } from '../../indicator-result/components';
import { useFormSchema } from '../data';
import LineList from './line-list.vue';

const emit = defineEmits<{ success: [] }>();
const { hasAccessByCodes } = useAccess();

const formType = ref<FormType>('create');
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看来料检验单';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}来料检验单`;
});
const formData = ref<MesQcIqcRespVO>();
const subTabsName = ref('line');
const qcTabItems = [
  { key: 'line', label: '检验项' },
  { key: 'result', label: '检测结果' },
];
const originalSnapshot = ref(''); // 表单原始数据快照，用于 finish 时跳过未变更的保存请求
const isDetail = computed(() => formType.value === 'detail');
const canFinish = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesQcStatusEnum.DRAFT &&
    hasAccessByCodes(['mes:qc-iqc:finish']),
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

/** 子表变更后刷新主表头数据（缺陷统计等） */
async function handleRefresh() {
  const id = formData.value?.id;
  if (!id) {
    return;
  }
  const detail = await getIqc(id);
  // 弹窗已关闭或切换记录时，忽略旧响应
  if (formData.value?.id !== id) {
    return;
  }
  if (!detail) {
    message.warning('记录不存在或已删除');
    await modalApi.close();
    return;
  }
  formData.value = detail;
}

/** 提交表单 */
async function handleSubmit(): Promise<boolean> {
  const { valid } = await formApi.validate();
  if (!valid) {
    return false;
  }
  const data = (await formApi.getValues()) as MesQcIqcSaveReqVO;
  if (formData.value?.id) {
    await updateIqc({ ...data, id: formData.value.id });
    formData.value = { ...formData.value, ...data };
  } else {
    const id = await createIqc(data);
    formData.value = {
      ...data,
      id,
      status: MesQcStatusEnum.DRAFT,
    } as MesQcIqcRespVO;
    await formApi.setFieldValue('id', formData.value.id);
    await formApi.setFieldValue('status', formData.value.status);
    formType.value = 'update';
  }
  // 刷新快照（已带上 id / status），下次 finish 用于判断是否需要再保存
  originalSnapshot.value = JSON.stringify(await formApi.getValues());
  return true;
}

/** 完成检验单：表单有修改时先保存，再调用完成接口 */
async function handleFinish() {
  const id = formData.value?.id;
  if (!id) {
    return;
  }
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  try {
    await confirm('是否完成来料检验单编制？【完成后将不能更改】');
  } catch {
    return;
  }
  modalApi.lock();
  try {
    const current = JSON.stringify(await formApi.getValues());
    if (current !== originalSnapshot.value) {
      const data = (await formApi.getValues()) as MesQcIqcSaveReqVO;
      await updateIqc({ ...data, id });
      formData.value = { ...formData.value, ...data } as MesQcIqcRespVO;
      originalSnapshot.value = current;
    }
    await finishIqc(id);
    message.success('完成成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (isDetail.value) {
      await modalApi.close();
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const ok = await handleSubmit();
      if (!ok) {
        return;
      }
      message.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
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
    subTabsName.value = 'line';
    const data = modalApi.getData() as {
      formType: FormType;
      id?: number;
      prefill?: MesQcIqcRespVO;
    };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (data?.id) {
      modalApi.lock();
      try {
        const detail = await getIqc(data.id);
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
    } else if (data?.prefill) {
      // 预填模式：来自待检任务
      formData.value = { ...data.prefill };
      await formApi.setValues(data.prefill);
    }
    // 记录初始快照，后续 finish 用于判断是否需要再保存
    originalSnapshot.value = JSON.stringify(await formApi.getValues());
  },
});
</script>

<template>
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4" />
    <!-- 缺陷统计（只读） -->
    <div v-if="formData?.id" class="mx-4 mt-4">
      <Descriptions title="缺陷情况" :column="3" bordered size="small">
        <DescriptionsItem label="致命缺陷数">
          {{ formData.criticalQuantity ?? 0 }}
        </DescriptionsItem>
        <DescriptionsItem label="严重缺陷数">
          {{ formData.majorQuantity ?? 0 }}
        </DescriptionsItem>
        <DescriptionsItem label="轻微缺陷数">
          {{ formData.minorQuantity ?? 0 }}
        </DescriptionsItem>
        <DescriptionsItem label="致命缺陷率">
          {{ formData.criticalRate ?? 0 }}%
        </DescriptionsItem>
        <DescriptionsItem label="严重缺陷率">
          {{ formData.majorRate ?? 0 }}%
        </DescriptionsItem>
        <DescriptionsItem label="轻微缺陷率">
          {{ formData.minorRate ?? 0 }}%
        </DescriptionsItem>
      </Descriptions>
    </div>
    <Tabs
      v-if="formData?.id"
      v-model:active-key="subTabsName"
      :items="qcTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <LineList
          v-if="item.key === 'line'"
          :form-type="formType"
          :iqc-id="formData.id"
          @refresh="handleRefresh"
        />
        <QcIndicatorResultList
          v-else-if="item.key === 'result'"
          :qc-id="formData.id"
          :qc-type="MesQcTypeEnum.IQC"
          :readonly="isDetail"
        />
      </template>
    </Tabs>
    <template #prepend-footer>
      <div class="flex flex-auto items-center gap-2">
        <Button v-if="canFinish" type="primary" @click="handleFinish">
          完成
        </Button>
      </div>
    </template>
  </Modal>
</template>
