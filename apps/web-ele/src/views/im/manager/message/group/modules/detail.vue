<script lang="ts" setup>
import type { ImGroupMessageManagerRespVO } from '#/api/im/manager/message/group';

import { ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import { ElDescriptions, ElDescriptionsItem, ElDialog } from 'element-plus';

import { DictTag } from '#/components/dict-tag';
import {
  formatDateTimeText,
  formatGroupLabel,
  formatJsonText,
  formatUserLabel,
} from '#/views/im/manager/utils/format';
import { MESSAGE_GROUP_READ_ENABLED } from '#/views/im/utils/config';
import {
  IM_AT_ALL_NICKNAME,
  IM_AT_ALL_USER_ID,
} from '#/views/im/utils/constants';

import { MessageContentPreview } from '../../components';

const visible = ref(false);
const detailData = ref<ImGroupMessageManagerRespVO>(
  {} as ImGroupMessageManagerRespVO,
);

/** 打开详情 */
function open(row: ImGroupMessageManagerRespVO) {
  detailData.value = row;
  visible.value = true;
}

defineExpose({ open });
</script>

<template>
  <ElDialog v-model="visible" title="群聊消息详情" width="700px">
    <ElDescriptions border :column="2">
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="客户端编号">
        {{ detailData.clientMessageId || '-' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="群">
        {{ formatGroupLabel(detailData.groupName, detailData.groupId) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送人">
        {{ formatUserLabel(detailData.senderNickname, detailData.senderId) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="类型">
        <DictTag :type="DICT_TYPE.IM_CONTENT_TYPE" :value="detailData.type" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <DictTag
          :type="DICT_TYPE.IM_MESSAGE_STATUS"
          :value="detailData.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="MESSAGE_GROUP_READ_ENABLED"
        label="回执"
        :span="2"
      >
        <DictTag
          :type="DICT_TYPE.IM_MESSAGE_RECEIPT_STATUS"
          :value="detailData.receiptStatus"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="@用户" :span="2">
        <template v-if="detailData.atUserIds?.length">
          <span v-for="(userId, index) in detailData.atUserIds" :key="userId">
            <span v-if="Number(index) > 0">、</span>
            <template v-if="userId === IM_AT_ALL_USER_ID">
              @{{ IM_AT_ALL_NICKNAME }}
            </template>
            <template v-else>
              @{{ detailData.atUserNicknames?.[index] || userId }}
              <span class="text-gray-400">({{ userId }})</span>
            </template>
          </span>
        </template>
        <span v-else>-</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送时间" :span="2">
        {{ formatDateTimeText(detailData.sendTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="消息内容" :span="2">
        <MessageContentPreview
          :content="detailData.content"
          :sender-nickname="detailData.senderNickname"
          :type="detailData.type"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="原始 JSON" :span="2">
        <pre
          class="m-0 whitespace-pre-wrap break-all rounded bg-gray-100 p-2 font-mono text-xs"
        >
          {{ formatJsonText(detailData.content) }}
        </pre>
      </ElDescriptionsItem>
    </ElDescriptions>
  </ElDialog>
</template>
