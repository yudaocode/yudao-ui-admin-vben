<script lang="ts" setup>
import type {
  ImRtcCallManagerRespVO,
  ImRtcParticipantManagerRespVO,
} from '#/api/im/manager/rtc';

import { computed, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';

import {
  ElDescriptions,
  ElDescriptionsItem,
  ElDrawer,
  ElTable,
  ElTableColumn,
} from 'element-plus';

import { getManagerRtcCallParticipantList } from '#/api/im/manager/rtc';
import { DictTag } from '#/components/dict-tag';
import {
  formatDateTimeText,
  formatGroupLabel,
  formatUserLabel,
} from '#/views/im/manager/utils/format';
import { resolveCallDuration } from '#/views/im/utils/time';

const visible = ref(false);
const detailData = ref<ImRtcCallManagerRespVO>({} as ImRtcCallManagerRespVO);
const loading = ref(false);
const participants = ref<ImRtcParticipantManagerRespVO[]>([]);

const duration = computed(() =>
  resolveCallDuration(detailData.value.acceptTime, detailData.value.endTime),
);

/** 打开详情 */
async function open(row: ImRtcCallManagerRespVO) {
  detailData.value = row;
  visible.value = true;
  loading.value = true;
  try {
    participants.value = await getManagerRtcCallParticipantList(row.id);
  } finally {
    loading.value = false;
  }
}

defineExpose({ open });
</script>

<template>
  <ElDrawer v-model="visible" destroy-on-close title="通话记录详情" width="900">
    <ElDescriptions border :column="2">
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="业务通话编号">
        {{ detailData.room }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发起人">
        {{
          formatUserLabel(detailData.inviterNickname, detailData.inviterUserId)
        }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="会话类型">
        <DictTag
          :type="DICT_TYPE.IM_RTC_CALL_CONVERSATION_TYPE"
          :value="detailData.conversationType"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="群">
        {{ formatGroupLabel(detailData.groupName, detailData.groupId) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="媒体类型">
        <DictTag
          :type="DICT_TYPE.IM_RTC_CALL_MEDIA_TYPE"
          :value="detailData.mediaType"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="通话状态">
        <DictTag
          :type="DICT_TYPE.IM_RTC_CALL_STATUS"
          :value="detailData.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束原因">
        <DictTag
          v-if="detailData.endReason"
          :type="DICT_TYPE.IM_RTC_CALL_END_REASON"
          :value="detailData.endReason"
        />
        <span v-else>-</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发起时间">
        {{ formatDateTimeText(detailData.startTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="接通时间">
        {{ formatDateTimeText(detailData.acceptTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="结束时间">
        {{ formatDateTimeText(detailData.endTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="通话时长">{{ duration }}</ElDescriptionsItem>
    </ElDescriptions>

    <div class="mb-4 mt-5 font-bold">参与者列表</div>
    <ElTable
      v-loading="loading"
      :data="participants"
      border
      row-key="id"
      size="small"
    >
      <ElTableColumn label="用户编号" prop="userId" width="120" />
      <ElTableColumn label="昵称" prop="userNickname">
        <template #default="{ row }">{{ row.userNickname || '-' }}</template>
      </ElTableColumn>
      <ElTableColumn label="参与角色" width="120">
        <template #default="{ row }">
          <DictTag
            :type="DICT_TYPE.IM_RTC_PARTICIPANT_ROLE"
            :value="row.role"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="参与状态" width="120">
        <template #default="{ row }">
          <DictTag
            :type="DICT_TYPE.IM_RTC_PARTICIPANT_STATUS"
            :value="row.status"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="被邀请时间" width="180">
        <template #default="{ row }">
          {{ formatDateTimeText(row.inviteTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="接听时间" width="180">
        <template #default="{ row }">
          {{ formatDateTimeText(row.acceptTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="离开时间" width="180">
        <template #default="{ row }">
          {{ formatDateTimeText(row.leaveTime) }}
        </template>
      </ElTableColumn>
    </ElTable>
  </ElDrawer>
</template>
