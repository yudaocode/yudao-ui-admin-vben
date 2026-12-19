<!-- 装修页面编辑页 -->
<script setup lang="ts">
import type {
  DiyPagePropertyRespVO,
  DiyPagePropertyUpdateRequestVO,
} from '#/api/mall/promotion/diy/page';

import { onMounted, ref, unref } from 'vue';
import { useRoute } from 'vue-router';

import { useTabs } from '@vben/hooks';

import { message } from 'ant-design-vue';

import {
  getDiyPageProperty,
  updateDiyPageProperty,
} from '#/api/mall/promotion/diy/page';
import { DiyEditor, PAGE_LIBS } from '#/views/mall/promotion/diy/components';

defineOptions({ name: 'DiyPageDecorate' });

const route = useRoute();
const { refreshTab } = useTabs();

const formData = ref<DiyPagePropertyRespVO>();

/** 加载装修页面详情 */
async function getPageDetail(id: any) {
  const hideLoading = message.loading({
    content: '加载中...',
    duration: 0,
  });
  try {
    formData.value = await getDiyPageProperty(id);
  } finally {
    hideLoading();
  }
}

/** 提交表单 */
async function submitForm() {
  const hideLoading = message.loading({
    content: '保存中...',
    duration: 0,
  });
  try {
    await updateDiyPageProperty(
      unref(formData) as DiyPagePropertyUpdateRequestVO,
    );
    message.success('保存成功');
  } finally {
    hideLoading();
  }
}

/** 编辑器重置时，刷新当前 Tab */
function handleEditorReset() {
  refreshTab();
}

/** 初始化 */
onMounted(() => {
  if (!route.params.id) {
    message.warning('参数错误，页面编号不能为空！');
    return;
  }
  formData.value = {} as DiyPagePropertyRespVO;
  getPageDetail(route.params.id);
});
</script>
<template>
  <DiyEditor
    v-if="formData?.id"
    v-model="formData!.property"
    :title="formData!.name"
    :libs="PAGE_LIBS"
    @reset="handleEditorReset"
    @save="submitForm"
  />
</template>
