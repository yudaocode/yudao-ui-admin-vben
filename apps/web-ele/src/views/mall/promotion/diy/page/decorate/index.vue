<!-- 装修页面编辑页 -->
<script setup lang="ts">
import type {
  DiyPagePropertyRespVO,
  DiyPagePropertyUpdateRequestVO,
} from '#/api/mall/promotion/diy/page';

import { onMounted, ref, unref } from 'vue';
import { useRoute } from 'vue-router';

import { useTabs } from '@vben/hooks';

import { ElLoading, ElMessage } from 'element-plus';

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
  const loadingInstance = ElLoading.service({
    text: '加载中...',
  });
  try {
    formData.value = await getDiyPageProperty(id);
  } finally {
    loadingInstance.close();
  }
}

/** 提交表单 */
async function submitForm() {
  const loadingInstance = ElLoading.service({
    text: '保存中...',
  });
  try {
    await updateDiyPageProperty(
      unref(formData) as DiyPagePropertyUpdateRequestVO,
    );
    ElMessage.success('保存成功');
  } finally {
    loadingInstance.close();
  }
}

/** 编辑器重置时，刷新当前 Tab */
function handleEditorReset() {
  refreshTab();
}

/** 初始化 */
onMounted(() => {
  if (!route.params.id) {
    ElMessage.warning('参数错误，页面编号不能为空！');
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
