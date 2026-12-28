<!-- 出差申请详情页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  OaTravelApplyItem,
  OaTravelApplyRespVO,
} from '#/api/oa/travel/apply';

import { nextTick, ref, watch } from 'vue';

import { BpmProcessInstanceStatus, DICT_TYPE } from '@vben/constants';
import { formatDateTime } from '@vben/utils';

import { Descriptions, Spin, Tag } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getTravelApply } from '#/api/oa/travel/apply';
import { DictTag } from '#/components/dict-tag';
import { FileUpload } from '#/components/upload';
import { AreaCascader } from '#/views/system/area/components';

import { useItemDetailGridColumns } from '../data';

defineOptions({ name: 'OaTravelApplyDetail' });

const props = defineProps<{ id?: number | string }>(); // 单据编号，列表弹窗与 BPM 业务表单共用

const loading = ref(false); // 详情加载中
const detail = ref<
  Partial<OaTravelApplyRespVO> & Pick<OaTravelApplyRespVO, 'fileUrls' | 'items'>
>({
  items: [],
  fileUrls: [],
}); // 出差申请信息

const [ItemGrid, itemGridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useItemDetailGridColumns(),
    maxHeight: 360,
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<OaTravelApplyItem>,
});

/** 查询详情 */
async function getInfo() {
  detail.value = { items: [], fileUrls: [] };
  await reloadItems();
  if (!props.id) {
    return;
  }
  loading.value = true;
  try {
    detail.value = await getTravelApply(props.id as number);
    detail.value.items ||= [];
    detail.value.fileUrls ||= [];
    await reloadItems();
  } finally {
    loading.value = false;
  }
}

/** 刷新行程明细表格 */
async function reloadItems() {
  await nextTick();
  await itemGridApi.grid?.reloadData(detail.value.items);
}

watch(
  () => props.id,
  () => {
    getInfo();
  },
  { immediate: true },
);
</script>

<template>
  <Spin :spinning="loading">
    <Descriptions :column="3" bordered>
      <Descriptions.Item label="单据编号">
        {{ detail.no }}
      </Descriptions.Item>
      <Descriptions.Item label="申请人">
        {{ detail.creatorName }}
      </Descriptions.Item>
      <Descriptions.Item label="申请部门">
        {{ detail.deptName }}
      </Descriptions.Item>
      <Descriptions.Item label="单据状态">
        <Tag v-if="detail.status === BpmProcessInstanceStatus.NOT_START">
          未提交
        </Tag>
        <DictTag
          v-else
          :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
          :value="detail.status"
        />
      </Descriptions.Item>
      <Descriptions.Item label="创建时间" :span="2">
        {{ formatDateTime(detail.createTime) }}
      </Descriptions.Item>

      <Descriptions.Item label="出差事由" :span="3">
        {{ detail.reason }}
      </Descriptions.Item>
      <Descriptions.Item label="开始日期">
        {{ formatDateTime(detail.startTime) }}
      </Descriptions.Item>
      <Descriptions.Item label="结束日期">
        {{ formatDateTime(detail.endTime) }}
      </Descriptions.Item>
      <Descriptions.Item label="出差天数">
        {{ detail.days }}
      </Descriptions.Item>
      <Descriptions.Item label="同行人">
        {{ detail.companion }}
      </Descriptions.Item>
      <Descriptions.Item label="预计费用">
        {{ detail.estimatedPrice }}
      </Descriptions.Item>
      <Descriptions.Item label="报销状态">
        <DictTag
          :type="DICT_TYPE.OA_REIMBURSE_STATUS"
          :value="detail.reimburseStatus"
        />
      </Descriptions.Item>
      <Descriptions.Item label="备注" :span="3">
        {{ detail.remark }}
      </Descriptions.Item>
      <Descriptions.Item label="附件" :span="3">
        <FileUpload
          v-if="detail.fileUrls?.length"
          :model-value="detail.fileUrls"
          :max-number="5"
          disabled
        />
      </Descriptions.Item>
    </Descriptions>

    <!-- 行程明细 -->
    <div class="mb-3 mt-5 font-bold">行程明细</div>
    <ItemGrid class="w-full">
      <template #departureAreaId="{ row }">
        <AreaCascader
          :model-value="row.departureAreaId"
          change-on-select
          class="w-full"
          disabled
        />
      </template>
      <template #arrivalAreaId="{ row }">
        <AreaCascader
          :model-value="row.arrivalAreaId"
          change-on-select
          class="w-full"
          disabled
        />
      </template>
    </ItemGrid>
  </Spin>
</template>
