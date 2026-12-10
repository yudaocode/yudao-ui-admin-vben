<script lang="ts" setup>
import type { FmsVoucherRespVO } from '#/api/fms/voucher';

import { ref } from 'vue';

import { useAccess } from '@vben/access';

import { ElButton, ElDialog, ElEmpty, ElMessage } from 'element-plus';

import { updateVoucherAttachments } from '#/api/fms/voucher';
import { FileUpload } from '#/components/upload';
import { useFmsStore } from '#/views/fms/store/fms';
import {
  FMS_VOUCHER_ATTACHMENT_FILE_TYPES,
  FMS_VOUCHER_STATUS,
} from '#/views/fms/utils/constants';

defineOptions({ name: 'FmsVoucherAttachmentForm' });

const emit = defineEmits<{ success: [] }>();

const { hasAccessByCodes } = useAccess();
const fmsStore = useFmsStore();

const dialogVisible = ref(false);
const formLoading = ref(false);
const accountSetId = ref(0);
const voucherId = ref(0);
const attachmentUrls = ref<string[]>([]);
const editable = ref(false);

/** 打开凭证附件弹窗 */
function open(currentAccountSetId: number, voucher: FmsVoucherRespVO) {
  // 回显凭证附件，并按凭证状态和权限判断是否可编辑
  accountSetId.value = currentAccountSetId;
  voucherId.value = voucher.id;
  attachmentUrls.value = [...voucher.attachmentUrls];
  editable.value =
    fmsStore.isAccountSetWritable &&
    voucher.status === FMS_VOUCHER_STATUS.PENDING_REVIEW &&
    !voucher.closingGenerated &&
    hasAccessByCodes(['fms:voucher:update']);
  dialogVisible.value = true;
}
defineExpose({ open });

/** 提交凭证附件 */
async function submitForm() {
  formLoading.value = true;
  try {
    await updateVoucherAttachments({
      id: voucherId.value,
      accountSetId: accountSetId.value,
      attachmentUrls: attachmentUrls.value,
    });
    ElMessage.success('附件保存成功');
    dialogVisible.value = false;
    emit('success');
  } finally {
    formLoading.value = false;
  }
}
</script>

<template>
  <ElDialog
    v-model="dialogVisible"
    title="凭证附件"
    width="570px"
    destroy-on-close
  >
    <FileUpload
      v-if="editable || attachmentUrls.length"
      v-model="attachmentUrls"
      :accept="FMS_VOUCHER_ATTACHMENT_FILE_TYPES"
      :disabled="!editable"
      :max-number="100"
      :max-size="5"
      multiple
    />
    <ElEmpty v-else description="暂无附件" />
    <template #footer>
      <template v-if="editable">
        <ElButton @click="dialogVisible = false">取 消</ElButton>
        <ElButton :loading="formLoading" type="primary" @click="submitForm">
          保 存
        </ElButton>
      </template>
      <ElButton v-else type="primary" @click="dialogVisible = false">
        确 定
      </ElButton>
    </template>
  </ElDialog>
</template>
