<!-- 发货通知单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesWmSalesNoticeRespVO,
  MesWmSalesNoticeSaveReqVO,
} from '#/api/mes/wm/sales-notice';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { MesWmSalesNoticeStatusEnum } from '@vben/constants';

import { ElButton, ElDivider, ElMessage, ElPopconfirm } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSalesNotice,
  getSalesNotice,
  submitSalesNotice,
  updateSalesNotice,
} from '#/api/mes/wm/sales-notice';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import LineList from './line-list.vue';

const emit = defineEmits<{ success: [] }>();
const router = useRouter();
const { hasAccessByCodes } = useAccess();
const formType = ref<FormType>('create');
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看发货通知单';
  }
  if (formType.value === 'finish') {
    return '执行出库';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}发货通知单`;
});
const formData = ref<Partial<MesWmSalesNoticeRespVO>>();
const originalSnapshot = ref(''); // 表单原始数据快照，用于提交时跳过未变更的保存请求
const isEditable = computed(() =>
  ['create', 'update'].includes(formType.value),
);
const canFinish = computed(
  () =>
    formType.value === 'finish' &&
    formData.value?.status === MesWmSalesNoticeStatusEnum.APPROVED &&
    hasAccessByCodes(['mes:wm-product-sales:create']),
);
const canSubmit = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesWmSalesNoticeStatusEnum.PREPARE,
);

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

/** 提交通知单：表单有修改时先保存，再调用提交接口 */
async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid || !formData.value?.id) {
    return;
  }
  modalApi.lock();
  try {
    const current = JSON.stringify(await formApi.getValues());
    if (current !== originalSnapshot.value) {
      const data = (await formApi.getValues()) as MesWmSalesNoticeSaveReqVO;
      await updateSalesNotice({ ...formData.value, ...data });
      originalSnapshot.value = current;
    }
    await submitSalesNotice(formData.value.id);
    ElMessage.success('提交成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

/** 执行出库：带入发货通知单，打开销售出库新增 */
async function handleFinish() {
  const noticeId = formData.value?.id;
  await modalApi.close();
  await router.push({
    name: 'MesWmProductSales',
    query: { noticeId: String(noticeId) },
  });
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!isEditable.value) {
      await modalApi.close();
      return;
    }
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesWmSalesNoticeSaveReqVO;
      if (formData.value?.id) {
        await updateSalesNotice({ ...formData.value, ...data });
        formData.value = { ...formData.value, ...data };
      } else {
        const id = await createSalesNotice(data);
        formData.value = {
          ...data,
          id,
          status: MesWmSalesNoticeStatusEnum.PREPARE,
        } as MesWmSalesNoticeRespVO;
        await formApi.setFieldValue('id', id);
        await formApi.setFieldValue('status', formData.value.status);
        formType.value = 'update';
      }
      originalSnapshot.value = JSON.stringify(await formApi.getValues());
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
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
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(!isEditable.value);
    modalApi.setState({ showConfirmButton: isEditable.value });
    if (data?.id) {
      modalApi.lock();
      try {
        const detail = await getSalesNotice(data.id);
        if (!detail) {
          ElMessage.warning('记录不存在或已删除');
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
    }
    originalSnapshot.value = JSON.stringify(await formApi.getValues());
  },
});
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
    <!-- 非新建模式展示物料信息 -->
    <template v-if="formData?.id">
      <ElDivider>物料信息</ElDivider>
      <div class="mx-4">
        <LineList :form-type="formType" :notice-id="formData.id" />
      </div>
    </template>
    <template #prepend-footer>
      <div class="flex flex-auto items-center gap-2">
        <ElPopconfirm
          v-if="canSubmit"
          title="确认提交该发货通知单？【提交后将不能修改】"
          width="260"
          @confirm="handleSubmit"
        >
          <template #reference>
            <ElButton type="primary">提交</ElButton>
          </template>
        </ElPopconfirm>
        <ElButton v-if="canFinish" type="primary" @click="handleFinish">
          执行出库
        </ElButton>
      </div>
    </template>
  </Modal>
</template>
