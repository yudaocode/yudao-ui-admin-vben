<!-- 订单详情页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DeliveryExpressSimpleRespVO } from '#/api/mall/trade/delivery/express';
import type { DeliveryPickUpStoreRespVO } from '#/api/mall/trade/delivery/pick-up-store';
import type {
  TradeOrderDetailRespVO,
  TradeOrderItemRespVO,
} from '#/api/mall/trade/order';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import {
  DeliveryTypeEnum,
  DICT_TYPE,
  TradeOrderStatusEnum,
} from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { message, Tag } from 'antdv-next';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleDeliveryExpressList } from '#/api/mall/trade/delivery/express';
import { getDeliveryPickUpStore } from '#/api/mall/trade/delivery/pick-up-store';
import {
  getOrderDetail,
  getOrderExpressTrackList,
  pickUpOrderById,
} from '#/api/mall/trade/order';
import { useDescription } from '#/components/description';
import { DictTag } from '#/components/dict-tag';
import { TableAction } from '#/components/table-action';

import { DeliveryForm, RemarkForm } from '../components';
import {
  useDeliveryInfoSchema,
  useExpressTrackColumns,
  useOperateLogColumns,
  useOrderInfoSchema,
  useOrderPriceSchema,
  useOrderStatusSchema,
  useProductColumns,
} from './data';
import AddressForm from './modules/address-form.vue';
import PriceForm from './modules/price-form.vue';

defineOptions({ name: 'TradeOrderDetail' });

const props = withDefaults(
  defineProps<{ id?: number; showPickUp?: boolean }>(),
  {
    id: 0,
    showPickUp: true,
  },
);

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const loading = ref(false);
const orderId = ref(0);
const detailData = ref<Partial<TradeOrderDetailRespVO>>({ logs: [] });
const deliveryExpressList = ref<DeliveryExpressSimpleRespVO[]>([]);
const expressTrackList = ref<any[]>([]);
const pickUpStore = ref<DeliveryPickUpStoreRespVO | undefined>();

const [OrderInfoDescriptions] = useDescription({
  title: '订单信息',
  bordered: false,
  column: 3,
  classes: { root: 'mx-4' },
  schema: useOrderInfoSchema(),
});

const [OrderStatusDescriptions] = useDescription({
  title: '订单状态',
  bordered: false,
  column: 1,
  classes: { root: 'mx-4' },
  schema: useOrderStatusSchema(),
});

const [OrderPriceDescriptions] = useDescription({
  title: '费用信息',
  bordered: false,
  column: 4,
  classes: { root: 'mx-4' },
  schema: useOrderPriceSchema(),
});

const [DeliveryInfoDescriptions] = useDescription({
  title: '收货信息',
  bordered: false,
  column: 3,
  classes: { root: 'mx-4' },
  schema: useDeliveryInfoSchema(
    (id) =>
      deliveryExpressList.value.find((item) => item.id === id)?.name ?? '',
    () => pickUpStore.value?.name ?? '',
  ),
});

const [ProductGrid, productGridApi] = useVbenVxeGrid({
  gridOptions: {
    cellConfig: {
      height: 60,
    },
    columns: useProductColumns(),
    data: [],
    height: 'auto',
    border: true,
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<TradeOrderItemRespVO>,
});

const [ExpressTrackGrid, expressTrackGridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useExpressTrackColumns(),
    data: [],
    border: true,
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions,
});

const [OperateLogGrid, operateLogGridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useOperateLogColumns(),
    data: [],
    border: true,
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions,
});

const [DeliveryFormModal, deliveryFormModalApi] = useVbenModal({
  connectedComponent: DeliveryForm,
  destroyOnClose: true,
});

const [RemarkFormModal, remarkFormModalApi] = useVbenModal({
  connectedComponent: RemarkForm,
  destroyOnClose: true,
});

const [AddressFormModal, addressFormModalApi] = useVbenModal({
  connectedComponent: AddressForm,
  destroyOnClose: true,
});

const [PriceFormModal, priceFormModalApi] = useVbenModal({
  connectedComponent: PriceForm,
  destroyOnClose: true,
});

/** 加载订单详情 */
async function getDetail() {
  loading.value = true;
  try {
    const res = await getOrderDetail(orderId.value);
    if (res === null) {
      message.error('交易订单不存在');
      handleBack();
      return;
    }
    detailData.value = res;
    productGridApi.setGridOptions({ data: res.items || [] });
    operateLogGridApi.setGridOptions({ data: res.logs || [] });

    // 如果配送方式为快递，则查询物流公司
    if (res.deliveryType === DeliveryTypeEnum.EXPRESS.type) {
      deliveryExpressList.value = await getSimpleDeliveryExpressList();
      if (res.logisticsId) {
        expressTrackList.value = await getOrderExpressTrackList(res.id!);
        expressTrackGridApi.setGridOptions({
          data: expressTrackList.value || [],
        });
      }
    } else if (
      res.deliveryType === DeliveryTypeEnum.PICK_UP.type &&
      res.pickUpStoreId
    ) {
      pickUpStore.value =
        (await getDeliveryPickUpStore(res.pickUpStoreId)) ?? undefined;
    }
  } finally {
    loading.value = false;
  }
}

/** 各种操作 */
function handleRemark() {
  remarkFormModalApi.setData(detailData.value).open();
}

/** 打开发货弹窗 */
function handleDelivery() {
  deliveryFormModalApi.setData(detailData.value).open();
}

/** 打开修改地址弹窗 */
function handleUpdateAddress() {
  addressFormModalApi.setData(detailData.value).open();
}

/** 打开调整价格弹窗 */
function handleUpdatePrice() {
  priceFormModalApi.setData(detailData.value).open();
}

/** 核销 */
async function handlePickUp() {
  try {
    await confirm('确认核销订单吗？');
  } catch {
    return;
  }
  const hideLoading = message.loading({
    content: '正在处理中...',
    duration: 0,
  });
  try {
    await pickUpOrderById(detailData.value.id!);
    message.success('核销成功');
    await getDetail();
  } finally {
    hideLoading();
  }
}

/** 返回列表页 */
function handleBack() {
  tabs.closeCurrentTab();
  router.push({ name: 'TradeOrder' });
}

/** 初始化 */
onMounted(async () => {
  const id = props.id || parseId(route.params.id);
  if (!id) {
    return;
  }
  orderId.value = id;
  await getDetail();
});
</script>

<template>
  <Page auto-content-height :title="detailData.no" :loading="loading">
    <template #extra>
      <TableAction
        :actions="[
          {
            label: '返回',
            ifShow: !props.id,
            type: 'default',
            icon: 'lucide:arrow-left',
            onClick: handleBack,
          },
          {
            label: '调整价格',
            auth: ['trade:order:update'],
            type: 'primary',
            onClick: handleUpdatePrice,
            ifShow: detailData.status === TradeOrderStatusEnum.UNPAID.status,
          },
          {
            label: '备注',
            auth: ['trade:order:update'],
            type: 'primary',
            onClick: handleRemark,
            disabled: detailData.id === undefined,
          },
          {
            label: '发货',
            auth: ['trade:order:update'],
            type: 'primary',
            onClick: handleDelivery,
            ifShow:
              detailData.status === TradeOrderStatusEnum.UNDELIVERED.status &&
              detailData.deliveryType === DeliveryTypeEnum.EXPRESS.type,
          },
          {
            label: '修改地址',
            auth: ['trade:order:update'],
            type: 'primary',
            onClick: handleUpdateAddress,
            ifShow:
              detailData.status === TradeOrderStatusEnum.UNDELIVERED.status &&
              detailData.deliveryType === DeliveryTypeEnum.EXPRESS.type,
          },
          {
            label: '核销',
            auth: ['trade:order:pick-up'],
            type: 'primary',
            onClick: handlePickUp,
            ifShow:
              props.showPickUp &&
              detailData.status === TradeOrderStatusEnum.UNDELIVERED.status &&
              detailData.deliveryType === DeliveryTypeEnum.PICK_UP.type,
          },
        ]"
      />
    </template>

    <!-- 各种操作的弹窗 -->
    <DeliveryFormModal @success="getDetail" />
    <RemarkFormModal @success="getDetail" />
    <AddressFormModal @success="getDetail" />
    <PriceFormModal @success="getDetail" />

    <!-- 订单信息 -->
    <div class="mb-4">
      <OrderInfoDescriptions :data="detailData" />
    </div>
    <!-- 订单状态 -->
    <div class="mb-4">
      <OrderStatusDescriptions :data="detailData" />
    </div>
    <!-- 商品信息 -->
    <div class="mb-4">
      <ProductGrid table-title="商品信息">
        <template #spuName="{ row }">
          <div class="flex flex-1 flex-col items-start gap-1 text-left">
            <span class="text-sm">{{ row.spuName }}</span>
            <div class="flex flex-wrap gap-1">
              <Tag
                v-for="property in row.properties"
                :key="property.propertyId!"
                size="small"
              >
                {{ property.propertyName }}: {{ property.valueName }}
              </Tag>
            </div>
          </div>
        </template>
      </ProductGrid>
    </div>
    <!-- 费用信息 -->
    <div class="mb-4">
      <OrderPriceDescriptions :data="detailData" />
    </div>
    <!-- 收货信息 -->
    <div class="mb-4">
      <DeliveryInfoDescriptions :data="detailData" />
    </div>
    <!-- 物流详情 -->
    <div v-if="expressTrackList.length > 0" class="mb-4">
      <ExpressTrackGrid table-title="物流详情" />
    </div>
    <!-- 操作日志 -->
    <div>
      <OperateLogGrid table-title="操作日志">
        <template #userType="{ row }">
          <Tag v-if="row.userType === 0" color="default"> 系统 </Tag>
          <DictTag v-else :type="DICT_TYPE.USER_TYPE" :value="row.userType" />
        </template>
      </OperateLogGrid>
    </div>
  </Page>
</template>
