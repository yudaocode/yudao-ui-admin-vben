<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CouponTemplateRespVO } from '#/api/mall/promotion/coupon/coupon-template';

import { nextTick, ref } from 'vue';

import { CommonStatusEnum } from '@vben/constants';

import { Modal } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getCouponTemplatePage } from '#/api/mall/promotion/coupon/coupon-template';

import { useGridColumns, useGridFormSchema } from './select-data';

defineOptions({ name: 'CouponSelect' });

const props = defineProps<{
  takeType?: number; // 领取方式
}>();

const emit = defineEmits<{
  change: [value: CouponTemplateRespVO[]];
}>();

const visible = ref(false);

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 500,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getCouponTemplatePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            status: CommonStatusEnum.ENABLE,
            canTakeTypes: props.takeType ? [props.takeType] : [],
          }),
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<CouponTemplateRespVO>,
});

/** 打开弹窗 */
async function open() {
  visible.value = true;
  // 等待 Modal 和 Grid 组件挂载完成后再查询
  await nextTick();
  await gridApi.query();
}

/** 确认选择 */
function handleConfirm() {
  const selectedRecords = (gridApi.grid?.getCheckboxRecords() ||
    []) as CouponTemplateRespVO[];
  emit('change', selectedRecords);
  closeModal();
}

/** 关闭弹窗 */
function closeModal() {
  visible.value = false;
}

/** 供父组件打开选择器 */
defineExpose({
  open,
});
</script>

<template>
  <Modal
    v-model:open="visible"
    title="选择优惠券"
    width="65%"
    :destroy-on-close="true"
    @ok="handleConfirm"
    @cancel="closeModal"
  >
    <Grid />
  </Modal>
</template>
