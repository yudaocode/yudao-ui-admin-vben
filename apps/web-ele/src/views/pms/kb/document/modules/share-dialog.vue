<script lang="ts" setup>
import type { PmsKnowledgeDocumentShareRespVO } from '#/api/pms/kb/interaction/share';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';

import {
  ElButton,
  ElInput,
  ElMessage,
  ElPopconfirm,
  ElText,
} from 'element-plus';

import {
  closeKnowledgeDocumentShare,
  getKnowledgeDocumentShare,
  openKnowledgeDocumentShare,
  updateKnowledgeDocumentShareMemberList,
} from '#/api/pms/kb/interaction/share';
import { Qrcode } from '#/components/qrcode';
import { UserDialogSelect } from '#/views/system/user/components';

defineOptions({ name: 'PmsKnowledgeDocumentShareDialog' });

const documentId = ref<number>();
const share = ref<PmsKnowledgeDocumentShareRespVO>();
const shareUserIds = ref<number[]>([]); // 分享成员用户编号
const qrCodeDataUrl = ref(''); // 分享二维码图片数据
const router = useRouter();

const shareUrl = computed(() => {
  if (!share.value) {
    return '';
  }
  const { href } = router.resolve({
    name: 'PmsKnowledgeDocumentShare',
    params: { token: share.value.token },
  });
  return new URL(href, window.location.href).href;
});

/** 开启文档分享，已开启时更新分享成员 */
async function submitShare() {
  if (!documentId.value) {
    return;
  }
  modalApi.lock();
  try {
    if (share.value) {
      await updateKnowledgeDocumentShareMemberList({
        documentId: documentId.value,
        shareUserIds: shareUserIds.value,
      });
      ElMessage.success('分享成员已更新');
      await modalApi.close();
    } else {
      share.value = await openKnowledgeDocumentShare({
        documentId: documentId.value,
        shareUserIds: shareUserIds.value,
      });
      ElMessage.success('分享已开启');
    }
  } finally {
    modalApi.unlock();
  }
}

/** 关闭文档分享 */
async function closeShare() {
  if (!documentId.value) {
    return;
  }
  modalApi.lock();
  try {
    await closeKnowledgeDocumentShare(documentId.value);
    share.value = undefined;
    shareUserIds.value = [];
    qrCodeDataUrl.value = '';
    ElMessage.success('分享已关闭');
    await modalApi.close();
  } finally {
    modalApi.unlock();
  }
}

/** 记录公共二维码组件生成的图片数据，供下载使用 */
function handleQrCodeDone(dataUrl: string) {
  qrCodeDataUrl.value = dataUrl;
}

/** 下载公开分享二维码 */
function downloadQrCode() {
  if (!qrCodeDataUrl.value) {
    return;
  }
  const link = document.createElement('a');
  link.href = qrCodeDataUrl.value;
  link.download = 'knowledge-document-share.png';
  link.click();
}

/** 复制分享链接 */
async function copyShareUrl() {
  await navigator.clipboard.writeText(shareUrl.value);
  ElMessage.success('链接已复制');
}

const [Modal, modalApi] = useVbenModal({
  class: 'w-[600px]',
  onConfirm: submitShare,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as { id: number };
    documentId.value = data.id;
    qrCodeDataUrl.value = '';
    modalApi.lock();
    try {
      share.value = await getKnowledgeDocumentShare(data.id);
      shareUserIds.value = share.value?.shareUserIds || [];
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="分享文档">
    <template v-if="share" #prepend-footer>
      <ElPopconfirm
        cancel-button-text="取消"
        confirm-button-text="确定"
        title="关闭后，现有公开链接将立即失效。是否继续？"
        width="280"
        @confirm="closeShare"
      >
        <template #reference>
          <ElButton type="danger">关闭分享</ElButton>
        </template>
      </ElPopconfirm>
    </template>
    <div class="mb-4 flex items-start gap-3">
      <span class="w-[100px] shrink-0 pt-1 text-right">公开链接</span>
      <div v-if="share" class="flex w-full gap-2">
        <ElInput :model-value="shareUrl" readonly />
        <ElButton @click="copyShareUrl">复制链接</ElButton>
      </div>
      <ElText v-else type="info">
        开启后，任何获得链接的人都可以查看当前文档。
      </ElText>
    </div>
    <div v-if="share" class="mb-4 flex items-start gap-3">
      <span class="w-[100px] shrink-0 pt-1 text-right">二维码</span>
      <div class="flex items-center gap-3">
        <Qrcode :text="shareUrl" :width="160" @done="handleQrCodeDone" />
        <ElButton :disabled="!qrCodeDataUrl" @click="downloadQrCode">
          下载二维码
        </ElButton>
      </div>
    </div>
    <div class="mb-4 flex items-start gap-3">
      <span class="w-[100px] shrink-0 pt-1 text-right">分享给成员</span>
      <UserDialogSelect
        v-model="shareUserIds"
        :multiple="true"
        class="!w-full"
        placeholder="请选择内部分享成员"
      />
    </div>
  </Modal>
</template>
