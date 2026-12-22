<!-- 领用申请新增和编辑表单 -->
<script lang="ts" setup>
import type {
  OaSupplyApplyRespVO,
  OaSupplyApplySaveReqVO,
} from '#/api/oa/supply/apply';
import type { OaSupplyIssueRespVO } from '#/api/oa/supply/issue';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { formatDate } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSupplyApply,
  getSupplyApply,
  updateSupplyApply,
} from '#/api/oa/supply/apply';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ItemForm from './item-form.vue';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}领用申请`);
const formData = ref<Partial<OaSupplyApplyRespVO>>();
const itemFormRef = ref<InstanceType<typeof ItemForm>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 90,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

/** 更新领用明细 */
function handleUpdateItems(items: OaSupplyIssueRespVO[]) {
  if (formData.value) {
    formData.value.items = items;
  }
  formApi.setValues({ items });
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    // 校验领用明细
    const itemFormInstance = Array.isArray(itemFormRef.value)
      ? itemFormRef.value[0]
      : itemFormRef.value;
    if (!itemFormInstance) {
      return;
    }
    try {
      itemFormInstance.validate();
    } catch (error: any) {
      ElMessage.warning(error.message || '请检查领用明细');
      return;
    }
    const items: NonNullable<OaSupplyApplySaveReqVO['items']> = [];
    for (const item of formData.value?.items ?? []) {
      if (item.itemId === undefined || item.applyQuantity === undefined) {
        ElMessage.warning('请检查领用明细');
        return;
      }
      items.push({ itemId: item.itemId, applyQuantity: item.applyQuantity });
    }

    modalApi.lock();
    try {
      // 提交表单
      const values =
        await formApi.getValues<Omit<OaSupplyApplySaveReqVO, 'items'>>();
      const data: OaSupplyApplySaveReqVO = {
        id: formData.value?.id,
        applyTime: values.applyTime,
        useType: values.useType,
        pickupMethod: values.pickupMethod,
        reason: values.reason,
        fileUrls: values.fileUrls,
        remark: values.remark,
        items,
      };
      await (formData.value?.id
        ? updateSupplyApply(data)
        : createSupplyApply(data));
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
    const data = modalApi.getData() as null | OaSupplyApplyRespVO;
    if (!data || !data.id) {
      // 新增时，默认领用日期为当天
      formData.value = { fileUrls: [], items: [] };
      await formApi.setValues({
        applyTime: formatDate(new Date(), 'YYYY-MM-DD 00:00:00'),
        items: [],
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getSupplyApply(data.id);
      // 设置到 values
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
  <Modal :title="title" class="w-2/3">
    <Form class="mx-4">
      <template #items>
        <ItemForm
          ref="itemFormRef"
          :items="formData?.items ?? []"
          @update:items="handleUpdateItems"
        />
      </template>
    </Form>
  </Modal>
</template>
