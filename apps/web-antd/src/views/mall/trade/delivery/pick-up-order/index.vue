<!-- 核销订单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  TradeOrderDetailRespVO,
  TradeOrderSummaryRespVO,
} from '#/api/mall/trade/order';

import { ref } from 'vue';

import { Page, prompt, SummaryCard, useVbenModal } from '@vben/common-ui';
import { DeliveryTypeEnum, TradeOrderStatusEnum } from '@vben/constants';
import { fenToYuan, formatFenToYuan } from '@vben/utils';

import { Card, Image, Input, message, Tag } from 'ant-design-vue';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getOrderByPickUpVerifyCode,
  getOrderPage,
  getOrderSummary,
} from '#/api/mall/trade/order';

import { loadPickUpStoreList, useGridColumns, useGridFormSchema } from './data';
import PickUpForm from './modules/pick-up-form.vue';

const summary = ref<TradeOrderSummaryRespVO>();

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

const [PickUpFormModal, pickUpFormModalApi] = useVbenModal({
  connectedComponent: PickUpForm,
  destroyOnClose: true,
});

/** 核销订单 */
async function handlePickup(pickUpVerifyCode?: string) {
  if (!pickUpVerifyCode) {
    try {
      pickUpVerifyCode = await prompt<string>({
        component: Input,
        componentProps: { placeholder: '请输入核销码' },
        modelPropName: 'value',
        content: '请输入核销码',
        title: '核销订单',
      });
    } catch {
      return;
    }
  }
  if (!pickUpVerifyCode) {
    return;
  }
  const order = await getOrderByPickUpVerifyCode(pickUpVerifyCode);
  if (order?.deliveryType !== DeliveryTypeEnum.PICK_UP.type) {
    message.error('未查询到订单');
    return;
  }
  if (order.status !== TradeOrderStatusEnum.UNDELIVERED.status) {
    message.error('订单不是待核销状态');
    return;
  }
  pickUpFormModalApi.setData({ order, pickUpVerifyCode }).open();
}

const port = ref('');
const ports = ref([]);
const reader = ref('');
const serialPort = ref(false); // 是否连接扫码枪

/** 连接扫码枪 */
async function connectToSerialPort() {
  try {
    // 判断浏览器支持串口通信
    if (
      'serial' in navigator &&
      navigator.serial !== null &&
      typeof navigator.serial === 'object' &&
      'requestPort' in navigator.serial
    ) {
      // 提示用户选择一个串口
      port.value = await (navigator.serial as any).requestPort();
    } else {
      message.error('浏览器不支持扫码枪连接，请更换浏览器重试');
      return;
    }

    // 获取用户之前授予该网站访问权限的所有串口
    ports.value = await (navigator.serial as any).getPorts();

    // 等待串口打开
    await (port.value as any).open({
      baudRate: 9600,
      dataBits: 8,
      stopBits: 2,
    });

    message.success('成功连接扫码枪');
    serialPort.value = true;
    await readData();
  } catch (error) {
    // 处理连接串口出错的情况
    console.error('Error connecting to serial port:', error);
  }
}

/** 监听扫码枪输入 */
async function readData() {
  reader.value = (port.value as any).readable.getReader();
  let data = ''; // 扫码数据
  // 监听来自串口的数据
  while (true) {
    const { value, done } = await (reader.value as any).read();
    if (done) {
      // 允许稍后关闭串口
      (reader.value as any).releaseLock();
      break;
    }
    // 获取发送的数据
    const serialData = new TextDecoder().decode(value);
    data = `${data}${serialData}`;
    if (serialData.includes('\r')) {
      // 读取结束
      const codeData = data.replace('\r', '');
      data = ''; // 清空下次读取不会叠加
      console.warn(`二维码数据:${codeData}`);
      // 处理拿到数据逻辑
      await handlePickup(codeData);
    }
  }
}

/** 断开扫码枪连接 */
async function cutPort() {
  if (port.value === '') {
    message.warning('请先连接或打开扫码枪');
  } else {
    await (reader.value as any).cancel();
    await (port.value as any).close();
    port.value = '';
    console.warn('断开扫码枪连接');
    message.success('已成功断开扫码枪连接');
    serialPort.value = false;
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    cellConfig: {
      height: 80,
    },
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const stores = await loadPickUpStoreList();
          if (stores.length === 0) {
            summary.value = {
              orderCount: 0,
              orderPayPrice: 0,
              afterSaleCount: 0,
              afterSalePrice: 0,
            };
            message.warning('当前登录人没绑定任何自提点');
            return {
              list: [],
              total: 0,
            };
          }
          const selectedStore =
            stores.find((store) => store.id === formValues.pickUpStoreIds) ??
            stores[0]!;
          await gridApi.formApi.setFieldValue(
            'pickUpStoreIds',
            selectedStore.id,
          );
          const query = {
            ...formValues,
            deliveryType: DeliveryTypeEnum.PICK_UP.type,
            pickUpStoreIds: [selectedStore.id],
          };
          summary.value = await getOrderSummary(query);
          return await getOrderPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...query,
          });
        },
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
  } as VxeTableGridOptions<TradeOrderDetailRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <PickUpFormModal @success="handleRefresh" />
    <Card class="mb-2">
      <div class="flex flex-row gap-4">
        <SummaryCard
          class="flex flex-1"
          title="订单数量"
          icon="icon-park-outline:transaction-order"
          icon-color="bg-blue-100"
          icon-bg-color="text-blue-500"
          :value="summary?.orderCount || 0"
        />
        <SummaryCard
          class="flex flex-1"
          title="订单金额"
          icon="streamline:money-cash-file-dollar-common-money-currency-cash-file"
          icon-color="bg-purple-100"
          icon-bg-color="text-purple-500"
          prefix="￥"
          :decimals="2"
          :value="fenToYuan(summary?.orderPayPrice || 0)"
        />
        <SummaryCard
          class="flex flex-1"
          title="退款单数"
          icon="heroicons:receipt-refundAfterSale"
          icon-color="bg-yellow-100"
          icon-bg-color="text-yellow-500"
          :value="summary?.afterSaleCount || 0"
        />
        <SummaryCard
          class="flex flex-1"
          title="退款金额"
          icon="ri:refundAfterSale-2-line"
          icon-color="bg-green-100"
          icon-bg-color="text-green-500"
          prefix="￥"
          :decimals="2"
          :value="fenToYuan(summary?.afterSalePrice || 0)"
        />
      </div>
    </Card>

    <Grid class="h-4/5" table-title="核销订单">
      <template #spuName="{ row }">
        <div class="flex flex-col gap-2">
          <div
            v-for="item in row.items"
            :key="item.id!"
            class="flex items-start gap-2 text-left"
          >
            <Image
              :src="item.picUrl"
              :alt="item.spuName"
              :width="60"
              :height="60"
              :preview="{
                src: item.picUrl,
              }"
            />
            <div class="flex flex-1 flex-col gap-1">
              <span class="text-sm">{{ item.spuName }}</span>
              <div class="flex flex-wrap gap-1">
                <Tag
                  v-for="property in item.properties"
                  :key="property.propertyId!"
                  size="small"
                >
                  {{ property.propertyName }}: {{ property.valueName }}
                </Tag>
              </div>
              <span class="text-xs text-gray-500">
                {{ formatFenToYuan(item.price!) }} 元 x {{ item.count }}
              </span>
            </div>
          </div>
        </div>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '核销',
              type: 'primary',
              icon: 'lucide:circle-check-big',
              auth: ['trade:order:pick-up'],
              onClick: handlePickup.bind(null, undefined),
            },
            {
              label: serialPort ? '断开扫描枪' : '连接扫描枪',
              type: 'primary',
              icon: serialPort ? 'lucide:circle-x' : 'lucide:circle-play',
              danger: serialPort,
              onClick: serialPort ? cutPort : connectToSerialPort,
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
