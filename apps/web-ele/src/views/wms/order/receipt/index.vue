<!-- 入库单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { WmsReceiptOrderRespVO } from '#/api/wms/order/receipt';
import type { WmsReceiptOrderDetailRespVO } from '#/api/wms/order/receipt/detail';

import { reactive, ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import {
  OrderDeleteStatusList,
  OrderStatusEnum,
  OrderUpdateStatusList,
} from '@vben/constants';
import {
  downloadFileFromBlobPart,
  formatDateTime,
  isUndefined,
} from '@vben/utils';

import { ElLoading, ElMessage } from 'element-plus';

import {
  ACTION_ICON,
  TableAction,
  useVbenVxeGrid,
  VxeColumn,
  VxeTable,
} from '#/adapter/vxe-table';
import {
  deleteReceiptOrder,
  exportReceiptOrder,
  getReceiptOrderPage,
} from '#/api/wms/order/receipt';
import { getReceiptOrderDetailListByOrderId } from '#/api/wms/order/receipt/detail';
import { $t } from '#/locales';
import {
  formatPrice,
  formatQuantity,
  multiplyPrice,
} from '#/views/wms/utils/format';

import { useGridColumns, useGridFormSchema } from './data';
import ReceiptOrderDetail from './modules/detail.vue';
import ReceiptOrderForm from './modules/form.vue';
import ReceiptOrderPrint from './modules/print.vue';

defineOptions({ name: 'WmsReceiptOrder' });

const printRef = ref<InstanceType<typeof ReceiptOrderPrint>>();
const detailMap = reactive<Record<number, WmsReceiptOrderDetailRespVO[]>>({});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ReceiptOrderForm,
  destroyOnClose: true,
});

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: ReceiptOrderDetail,
  destroyOnClose: true,
});

/** 清空展开明细缓存 */
function clearDetailMap() {
  for (const id of Object.keys(detailMap)) {
    Reflect.deleteProperty(detailMap, id);
  }
}

/** 刷新列表 */
function handleRefresh() {
  clearDetailMap();
  gridApi.query();
}

/** 新增或编辑入库单 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 查看入库单详情 */
function handleDetail(id: number) {
  detailModalApi.setData({ id }).open();
}

/** 删除入库单 */
async function handleDelete(row: WmsReceiptOrderRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.no]),
  });
  try {
    // 发起删除
    await deleteReceiptOrder(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.no]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出入库单 */
async function handleExport() {
  const data = await exportReceiptOrder(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '入库单.xls', source: data });
}

/** 打印入库单 */
function handlePrint(id: number) {
  printRef.value?.print(id);
}

/** 计算单据明细金额 */
function getDetailTotalPrice(detail: WmsReceiptOrderDetailRespVO) {
  return detail.totalPrice ?? multiplyPrice(detail.quantity, detail.price);
}

/** 获取已展开行的明细 */
function getExpandedDetails(row: WmsReceiptOrderRespVO) {
  return detailMap[row.id] || [];
}

/** 展开列表行时懒加载入库明细 */
async function handleExpandChange(
  row: WmsReceiptOrderRespVO,
  expanded: boolean,
) {
  if (!expanded) {
    return;
  }
  const key = row.id;
  if (isUndefined(key)) {
    return;
  }
  Reflect.deleteProperty(detailMap, key);
  detailMap[key] = await getReceiptOrderDetailListByOrderId(key);
}

/** 判断入库单是否可修改 */
function canUpdateReceiptOrder(status?: number) {
  return status !== undefined && OrderUpdateStatusList.includes(status);
}

/** 判断入库单是否可删除 */
function canDeleteReceiptOrder(status?: number) {
  return status !== undefined && OrderDeleteStatusList.includes(status);
}

/** 获取修改按钮禁用提示 */
function getReceiptOrderUpdateTip(status?: number) {
  if (canUpdateReceiptOrder(status)) {
    return undefined;
  }
  if (status === OrderStatusEnum.FINISHED) {
    return '已入库，无法修改';
  }
  if (status === OrderStatusEnum.CANCELED) {
    return '已作废，无法修改';
  }
  return '当前状态无法修改';
}

/** 获取删除按钮禁用提示 */
function getReceiptOrderDeleteTip(status?: number) {
  if (canDeleteReceiptOrder(status)) {
    return undefined;
  }
  if (status === OrderStatusEnum.FINISHED) {
    return '已入库，无法删除';
  }
  return '当前状态无法删除';
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    collapsed: true,
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    showOverflow: false,
    expandConfig: {
      padding: true,
    },
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getReceiptOrderPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      isHover: true,
      keyField: 'id',
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<WmsReceiptOrderRespVO>,
  gridEvents: {
    toggleRowExpand: ({
      expanded,
      row,
    }: {
      expanded: boolean;
      row: WmsReceiptOrderRespVO;
    }) => {
      handleExpandChange(row, expanded);
    },
  },
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【单据】入库"
        url="https://doc.iocoder.cn/wms/order/receipt/"
      />
    </template>
    <Grid table-title="入库单列表">
      <template #expand_content="{ row }">
        <VxeTable
          :data="getExpandedDetails(row)"
          border
          :show-overflow="false"
          size="small"
        >
          <VxeColumn title="商品信息" min-width="220">
            <template #default="{ row: detail }">
              <div>{{ detail.itemName || '-' }}</div>
              <div v-if="detail.itemCode" class="text-xs text-gray-500">
                商品编号：{{ detail.itemCode }}
              </div>
            </template>
          </VxeColumn>
          <VxeColumn title="规格信息" min-width="220">
            <template #default="{ row: detail }">
              <div>{{ detail.skuName || '-' }}</div>
              <div v-if="detail.skuCode" class="text-xs text-gray-500">
                规格编号：{{ detail.skuCode }}
              </div>
            </template>
          </VxeColumn>
          <VxeColumn title="入库数量" align="right" width="120">
            <template #default="{ row: detail }">
              {{ formatQuantity(detail.quantity) }}
            </template>
          </VxeColumn>
          <VxeColumn title="单价(元)" align="right" width="120">
            <template #default="{ row: detail }">
              {{ formatPrice(detail.price) || '-' }}
            </template>
          </VxeColumn>
          <VxeColumn title="金额(元)" align="right" width="120">
            <template #default="{ row: detail }">
              {{ formatPrice(getDetailTotalPrice(detail)) || '-' }}
            </template>
          </VxeColumn>
        </VxeTable>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['入库单']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['wms:receipt-order:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['wms:receipt-order:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #no="{ row }">
        <div>
          单号：
          <a class="text-primary" @click="handleDetail(row.id)">{{ row.no }}</a>
        </div>
        <div v-if="row.bizOrderNo" class="text-xs text-gray-500">
          业务：{{ row.bizOrderNo }}
        </div>
      </template>
      <template #quantityAmount="{ row }">
        <div class="flex items-center justify-between">
          <span>数量：</span>
          <span>{{ formatQuantity(row.totalQuantity) }}</span>
        </div>
        <div class="flex items-center justify-between">
          <span>金额：</span>
          <span>{{ formatPrice(row.totalPrice) }}</span>
        </div>
      </template>
      <template #operateInfo="{ row }">
        <div>
          创建：{{ formatDateTime(row.createTime) || '-' }} /
          {{ row.creatorName || row.creator || '-' }}
        </div>
        <div>
          更新：{{ formatDateTime(row.updateTime) || '-' }} /
          {{ row.updaterName || row.updater || '-' }}
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              disabled: !canUpdateReceiptOrder(row.status),
              tooltip: getReceiptOrderUpdateTip(row.status),
              auth: ['wms:receipt-order:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              disabled: !canDeleteReceiptOrder(row.status),
              tooltip: getReceiptOrderDeleteTip(row.status),
              auth: ['wms:receipt-order:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.no]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '打印',
              type: 'primary',
              link: true,
              auth: ['wms:receipt-order:query'],
              onClick: () => handlePrint(row.id),
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
    <!-- 详情弹窗 -->
    <DetailModal />
    <!-- 打印 -->
    <ReceiptOrderPrint ref="printRef" />
  </Page>
</template>
