<!-- 公众号草稿新增和编辑表单 -->
<script lang="ts" setup>
import type { MpDraftArticle } from '#/api/mp/draft';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { createDraft, updateDraft } from '#/api/mp/draft';

import NewsForm from './news-form.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.mediaId ? '编辑' : '新增'}图文`,
);
const formData = ref<{
  accountId: number;
  mediaId?: string;
  newsList?: MpDraftArticle[];
}>();
const newsList = ref<MpDraftArticle[]>([]);

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!formData.value) {
      return;
    }
    if (newsList.value.some((item) => !item.thumbMediaId)) {
      ElMessage.warning('请先为每篇图文选择或上传封面');
      return;
    }
    modalApi.lock();
    try {
      if (formData.value.mediaId) {
        await updateDraft(
          formData.value.accountId,
          formData.value.mediaId,
          newsList.value,
        );
        ElMessage.success('更新成功');
      } else {
        await createDraft(formData.value.accountId, newsList.value);
        ElMessage.success('新增成功');
      }
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      newsList.value = [];
      return;
    }
    const data = modalApi.getData() as {
      accountId: number;
      isCreating: boolean;
      mediaId?: string;
      newsList?: MpDraftArticle[];
    };
    if (!data) {
      return;
    }
    formData.value = {
      accountId: data.accountId,
      mediaId: data.mediaId,
      newsList: data.newsList,
    };
    newsList.value = data.newsList || [];
  },
});
</script>

<template>
  <Modal :title="title" class="w-4/5" destroy-on-close>
    <NewsForm
      v-if="formData"
      v-model="newsList"
      :account-id="formData.accountId"
      :is-creating="!formData.mediaId"
    />
  </Modal>
</template>
