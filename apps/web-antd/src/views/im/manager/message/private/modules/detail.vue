<script lang="ts" setup>
import type { ImPrivateMessageManagerRespVO } from '#/api/im/manager/message/private';

import { ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import { Descriptions, DescriptionsItem, Modal } from 'ant-design-vue';

import { DictTag } from '#/components/dict-tag';
import {
  formatDateTimeText,
  formatJsonText,
  formatUserLabel,
} from '#/views/im/manager/utils/format';
import { MESSAGE_PRIVATE_READ_ENABLED } from '#/views/im/utils/config';

import { MessageContentPreview } from '../../components';

const visible = ref(false);
const detailData = ref<ImPrivateMessageManagerRespVO>(
  {} as ImPrivateMessageManagerRespVO,
);

/** 打开详情 */
function open(row: ImPrivateMessageManagerRespVO) {
  detailData.value = row;
  visible.value = true;
}

defineExpose({ open });
</script>

<template>
  <Modal
    v-model:open="visible"
    :footer="null"
    title="私聊消息详情"
    width="700px"
  >
    <Descriptions bordered :column="2">
      <DescriptionsItem label="编号">{{ detailData.id }}</DescriptionsItem>
      <DescriptionsItem label="客户端编号">
        {{ detailData.clientMessageId || '-' }}
      </DescriptionsItem>
      <DescriptionsItem label="发送人">
        {{ formatUserLabel(detailData.senderNickname, detailData.senderId) }}
      </DescriptionsItem>
      <DescriptionsItem label="接收人">
        {{
          formatUserLabel(detailData.receiverNickname, detailData.receiverId)
        }}
      </DescriptionsItem>
      <DescriptionsItem label="类型">
        <DictTag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="detailData.type" />
      </DescriptionsItem>
      <DescriptionsItem label="状态">
        <DictTag
          :type="DICT_TYPE.IM_MESSAGE_STATUS"
          :value="detailData.status"
        />
      </DescriptionsItem>
      <DescriptionsItem v-if="MESSAGE_PRIVATE_READ_ENABLED" label="回执">
        <!-- 回执状态（私聊 / 群聊共用 im_message_receipt_status），与源端私聊详情「回执」对齐 -->
        <DictTag
          :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS"
          :value="detailData.receiptStatus"
        />
      </DescriptionsItem>
      <DescriptionsItem label="发送时间" :span="2">
        {{ formatDateTimeText(detailData.sendTime) }}
      </DescriptionsItem>
      <DescriptionsItem label="消息内容" :span="2">
        <MessageContentPreview
          :content="detailData.content"
          :sender-nickname="detailData.senderNickname"
          :type="detailData.type"
        />
      </DescriptionsItem>
      <DescriptionsItem label="原始 JSON" :span="2">
        <pre
          class="m-0 whitespace-pre-wrap break-all rounded bg-gray-100 p-2 font-mono text-xs"
        >
          {{ formatJsonText(detailData.content) }}
        </pre>
      </DescriptionsItem>
    </Descriptions>
  </Modal>
</template>
