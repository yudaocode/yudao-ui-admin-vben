<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PayNotifyTaskDetailRespVO } from '#/api/pay/notify';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElDivider, ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getNotifyTaskDetail } from '#/api/pay/notify';
import { useDescription } from '#/components/description';

import { useDetailLogColumns, useDetailSchema } from '../data';

const detailData = ref<PayNotifyTaskDetailRespVO>();

const [Description] = useDescription({
  border: true,
  column: 2,
  schema: useDetailSchema(),
});

const [LogGrid, logGridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useDetailLogColumns(),
    height: 'auto',
    keepSource: true,
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      enabled: true,
      refresh: true,
    },
  } as VxeTableGridOptions,
});

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detailData.value = undefined;
      return;
    }
    const data = modalApi.getData() as { id?: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const res = await getNotifyTaskDetail(data.id);
      if (!res) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      detailData.value = res;
      logGridApi.grid?.reloadData(detailData.value?.logs || []);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="通知详情"
    class="w-1/2"
    :show-cancel-button="false"
    :show-confirm-button="false"
  >
    <Description :data="detailData" />

    <ElDivider />

    <LogGrid table-title="支付通知列表" />
  </Modal>
</template>
