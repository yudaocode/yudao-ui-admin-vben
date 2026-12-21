<!-- 离职申请详情页 -->
<script lang="ts" setup>
import type { OaResignApplyRespVO } from '#/api/oa/resign';

import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { BpmProcessInstanceStatus, DICT_TYPE } from '@vben/constants';
import { parseId } from '@vben/utils';

import { Spin, Tag } from 'ant-design-vue';

import { getResignApply } from '#/api/oa/resign';
import { useDescription } from '#/components/description';
import { DictTag } from '#/components/dict-tag';
import { UserDialogSelect } from '#/views/system/user/components';

import { useDetailSchema } from '../data';

defineOptions({ name: 'OaResignApplyDetail' });

const props = defineProps<{ id?: number | string }>(); // 离职申请编号，BPM 通过业务编号传入

const route = useRoute();
const detailLoading = ref(false); // 详情的加载中
const detailData = ref<OaResignApplyRespVO>(); // 详情数据

const [Descriptions] = useDescription({
  bordered: true,
  column: 2,
  schema: useDetailSchema(),
});

/** 查询详情 */
async function getInfo() {
  const id = parseId(props.id || route.params.id || route.query.id);
  if (!id) {
    return;
  }
  detailLoading.value = true;
  try {
    detailData.value = await getResignApply(id);
  } finally {
    detailLoading.value = false;
  }
}

watch(
  () => props.id || route.params.id || route.query.id,
  () => {
    getInfo();
  },
  { immediate: true },
);
</script>

<template>
  <Spin :spinning="detailLoading">
    <Descriptions :data="detailData">
      <template #handoverUserId="{ data }">
        <UserDialogSelect :model-value="data?.handoverUserId" disabled />
      </template>
      <template #status="{ data }">
        <Tag v-if="data?.status === BpmProcessInstanceStatus.NOT_START">
          未提交
        </Tag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="data?.status"
        />
      </template>
    </Descriptions>
  </Spin>
</template>
