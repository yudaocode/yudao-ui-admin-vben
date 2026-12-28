<!-- 文章新增和编辑表单 -->
<script lang="ts" setup>
import type {
  ArticleRespVO,
  ArticleSaveReqVO,
} from '#/api/mall/promotion/article';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createArticle,
  getArticle,
  updateArticle,
} from '#/api/mall/promotion/article';
import { $t } from '#/locales';
import { SpuShowcase } from '#/views/mall/product/spu/components';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}文章`);
const formData = ref<Partial<ArticleRespVO>>({});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 同步商品选择到表单，确保验证时能获取到值
    if (formData.value.spuId) {
      await formApi.setFieldValue('spuId', formData.value.spuId);
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as ArticleSaveReqVO;
      await (formData.value?.id ? updateArticle(data) : createArticle(data));
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = {};
      return;
    }
    const data = modalApi.getData() as ArticleRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getArticle(data.id);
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
  <Modal :title="title" class="w-2/5" :close-on-click-modal="false">
    <Form class="mx-4">
      <!-- 自定义插槽：商品选择 -->
      <template #spuId>
        <SpuShowcase v-model="formData.spuId" :limit="1" />
      </template>
    </Form>
  </Modal>
</template>
