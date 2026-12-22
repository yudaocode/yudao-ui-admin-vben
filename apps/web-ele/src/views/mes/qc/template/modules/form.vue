<!-- 质检方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesQcTemplateRespVO,
  MesQcTemplateSaveReqVO,
} from '#/api/mes/qc/template';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createTemplate,
  getTemplate,
  updateTemplate,
} from '#/api/mes/qc/template';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import IndicatorList from './indicator-list.vue';
import ItemList from './item-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create'); // 弹窗形态：新增/编辑/详情
const subTabsName = ref('indicator'); // 当前激活的子表 tab
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看质检方案';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}质检方案`;
});
const formData = ref<MesQcTemplateRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (formType.value === 'detail') {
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
      const data = (await formApi.getValues()) as MesQcTemplateSaveReqVO;
      // 提交请求
      await (formData.value?.id ? updateTemplate(data) : createTemplate(data));
      await modalApi.close();
      // 发送操作成功的事件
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
    formApi.setState({ schema: useFormSchema(formApi) });
    subTabsName.value = 'indicator';
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getTemplate(data.id);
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
    <ElTabs
      v-if="formType !== 'create' && formData?.id"
      v-model="subTabsName"
      class="mx-4 mt-4"
    >
      <ElTabPane label="检测指标项" name="indicator">
        <IndicatorList
          :readonly="formType === 'detail'"
          :template-id="formData.id"
        />
      </ElTabPane>
      <ElTabPane label="产品关联" name="item">
        <ItemList
          :readonly="formType === 'detail'"
          :template-id="formData.id"
        />
      </ElTabPane>
    </ElTabs>
  </Modal>
</template>
