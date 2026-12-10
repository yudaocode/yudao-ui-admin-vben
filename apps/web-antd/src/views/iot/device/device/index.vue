<!-- 设备列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  IotDevicePageReqVO,
  IotDeviceRespVO,
} from '#/api/iot/device/device';
import type { IotDeviceGroupRespVO } from '#/api/iot/device/group';
import type { IotProductRespVO } from '#/api/iot/product/product';

import { nextTick, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { downloadFileFromBlobPart, isEmpty, parseId } from '@vben/utils';

import {
  Button,
  Card,
  Input,
  message,
  Select,
  Space,
  Tag,
} from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDevice,
  deleteDeviceList,
  exportDevice,
  getDevicePage,
} from '#/api/iot/device/device';
import { getSimpleDeviceGroupList } from '#/api/iot/device/group';
import { getSimpleProductList } from '#/api/iot/product/product';
import { $t } from '#/locales';

import { DeviceForm } from './components';
import { useGridColumns } from './data';
import DeviceCardView from './modules/card-view.vue';
import DeviceGroupForm from './modules/group-form.vue';
import DeviceImportForm from './modules/import-form.vue';

const route = useRoute();
const router = useRouter();
const products = ref<IotProductRespVO[]>([]);
const deviceGroups = ref<IotDeviceGroupRespVO[]>([]);
const viewMode = ref<'card' | 'list'>('card');
const cardViewRef = ref();
const checkedIds = ref<number[]>([]);

const [DeviceFormModal, deviceFormModalApi] = useVbenModal({
  connectedComponent: DeviceForm,
  destroyOnClose: true,
});

const [DeviceGroupFormModal, deviceGroupFormModalApi] = useVbenModal({
  connectedComponent: DeviceGroupForm,
  destroyOnClose: true,
});

const [DeviceImportFormModal, deviceImportFormModalApi] = useVbenModal({
  connectedComponent: DeviceImportForm,
  destroyOnClose: true,
});

const queryParams = ref<IotDevicePageReqVO>({
  deviceName: '',
  nickname: '',
  productId: undefined,
  deviceType: undefined,
  status: undefined,
  groupId: undefined,
});

/** 清空勾选的设备 */
function clearCheckedRows() {
  checkedIds.value = [];
  gridApi.grid.clearCheckboxRow();
  gridApi.grid.clearCheckboxReserve();
}

/** 刷新列表 */
function handleRefresh() {
  if (viewMode.value === 'card') {
    cardViewRef.value?.reload();
  } else {
    gridApi.query();
  }
}

/** 搜索列表 */
function handleQuery() {
  clearCheckedRows();
  if (viewMode.value === 'list') {
    gridApi.formApi.setValues(queryParams.value);
  }
  gridApi.query();
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.value.deviceName = '';
  queryParams.value.nickname = '';
  queryParams.value.productId = undefined;
  queryParams.value.deviceType = undefined;
  queryParams.value.status = undefined;
  queryParams.value.groupId = undefined;
  handleQuery();
}

/** 新增或编辑设备 */
function handleForm(id?: number) {
  deviceFormModalApi.setData({ id }).open();
}

/** 查看设备详情 */
function handleDetail(id: number) {
  router.push({ name: 'IoTDeviceDetail', params: { id } });
}

/** 删除设备 */
async function handleDelete(row: IotDeviceRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.deviceName]),
    duration: 0,
  });
  try {
    // 发起删除
    await deleteDevice(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.deviceName]));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 批量删除设备 */
async function handleDeleteBatch() {
  if (checkedIds.value.length === 0) {
    message.warning('请选择要删除的设备');
    return;
  }
  await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deletingBatch'),
    duration: 0,
  });
  try {
    // 发起批量删除
    await deleteDeviceList(checkedIds.value);
    message.success($t('ui.actionMessage.deleteSuccess'));
    checkedIds.value = [];
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 记录勾选的设备编号 */
function handleRowCheckboxChange({
  records,
}: {
  records: IotDeviceRespVO[];
}) {
  checkedIds.value = [
    ...new Set(
      [...records, ...gridApi.grid.getCheckboxReserveRecords()].map(
        (item) => item.id!,
      ),
    ),
  ];
}

/** 导出设备 */
async function handleExport() {
  const data = await exportDevice({
    ...queryParams.value,
    pageNo: 1,
    pageSize: 999_999,
  });
  downloadFileFromBlobPart({ fileName: '物联网设备.xls', source: data });
}

/** 导入设备 */
function handleImport() {
  deviceImportFormModalApi.open();
}

/** 切换列表或卡片视图 */
async function handleViewModeChange(mode: 'card' | 'list') {
  if (viewMode.value === mode) {
    return; // 如果已经是目标视图，不需要切换
  }
  clearCheckedRows();
  viewMode.value = mode;
  // 等待视图更新后再触发查询
  await nextTick();
  gridApi.query();
}

/** 查看产品详情 */
function openProductDetail(productId: number) {
  router.push({ name: 'IoTProductDetail', params: { id: productId } });
}

/** 查看设备物模型数据 */
function openModel(id: number) {
  router.push({
    name: 'IoTDeviceDetail',
    params: { id },
    query: { tab: 'model' },
  });
}

/** 查看设备日志 */
function openLog(id: number) {
  router.push({
    name: 'IoTDeviceDetail',
    params: { id },
    query: { tab: 'log' },
  });
}

/** 添加设备到分组 */
function handleAddToGroup() {
  if (checkedIds.value.length === 0) {
    message.warning('请选择要添加到分组的设备');
    return;
  }
  deviceGroupFormModalApi.setData(checkedIds.value).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    checkboxConfig: {
      highlight: true,
      reserve: true,
    },
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    pagerConfig: {
      pageSize: 12,
    },
    proxyConfig: {
      ajax: {
        query: async ({
          page,
        }: {
          page: { currentPage: number; pageSize: number };
        }) => {
          return await getDevicePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...queryParams.value,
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
    },
  } as VxeTableGridOptions<IotDeviceRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});

const originalQuery = gridApi.query.bind(gridApi); // 包装 gridApi.query() 方法，统一列表视图和卡片视图的查询接口
gridApi.query = async (params?: Record<string, any>) => {
  if (viewMode.value === 'list') {
    return await originalQuery(params);
  } else {
    // 卡片视图：调用卡片组件的 query 方法
    cardViewRef.value?.query();
  }
};

/** 初始化 */
onMounted(async () => {
  // 获取产品列表
  products.value = await getSimpleProductList();
  // 获取分组列表
  deviceGroups.value = await getSimpleDeviceGroupList();

  // 处理 productId 参数
  const { productId } = route.query;
  if (productId) {
    queryParams.value.productId = parseId(productId);
    // 自动触发搜索
    handleQuery();
  }
});
</script>

<template>
  <Page auto-content-height>
    <DeviceFormModal @success="handleRefresh" />
    <DeviceGroupFormModal @success="handleRefresh" />
    <DeviceImportFormModal @success="handleRefresh" />

    <!-- 统一搜索工具栏 -->
    <Card :body-style="{ padding: '16px' }" class="!mb-2">
      <!-- 搜索表单 -->
      <div class="mb-3 flex flex-wrap items-center gap-3">
        <Select
          v-model:value="queryParams.productId"
          placeholder="请选择产品"
          allow-clear
          style="width: 200px"
        >
          <Select.Option
            v-for="product in products"
            :key="product.id"
            :value="product.id"
          >
            {{ product.name }}
          </Select.Option>
        </Select>
        <Input
          v-model:value="queryParams.deviceName"
          placeholder="请输入 DeviceName"
          allow-clear
          style="width: 200px"
          @press-enter="handleQuery"
        />
        <Input
          v-model:value="queryParams.nickname"
          placeholder="请输入备注名称"
          allow-clear
          style="width: 200px"
          @press-enter="handleQuery"
        />
        <Select
          v-model:value="queryParams.deviceType"
          placeholder="请选择设备类型"
          allow-clear
          style="width: 200px"
        >
          <Select.Option
            v-for="dict in getDictOptions(
              DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE,
              'number',
            )"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </Select.Option>
        </Select>
        <Select
          v-model:value="queryParams.status"
          placeholder="请选择设备状态"
          allow-clear
          style="width: 200px"
        >
          <Select.Option
            v-for="dict in getDictOptions(DICT_TYPE.IOT_DEVICE_STATE, 'number')"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </Select.Option>
        </Select>
        <Select
          v-model:value="queryParams.groupId"
          placeholder="请选择设备分组"
          allow-clear
          style="width: 200px"
        >
          <Select.Option
            v-for="group in deviceGroups"
            :key="group.id"
            :value="group.id"
          >
            {{ group.name }}
          </Select.Option>
        </Select>
        <Button type="primary" @click="handleQuery">
          <IconifyIcon icon="ant-design:search-outlined" class="mr-1" />
          {{ $t('common.search') }}
        </Button>
        <Button @click="handleReset">
          <IconifyIcon icon="ant-design:reload-outlined" class="mr-1" />
          {{ $t('common.reset') }}
        </Button>
      </div>

      <!-- 操作按钮 -->
      <div class="flex items-center justify-between">
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['设备']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['iot:device:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['iot:device:export'],
              onClick: handleExport,
            },
            {
              label: $t('ui.actionTitle.import'),
              type: 'primary',
              icon: ACTION_ICON.UPLOAD,
              auth: ['iot:device:import'],
              onClick: handleImport,
            },
            {
              label: '添加到分组',
              type: 'primary',
              icon: 'ant-design:folder-add-outlined',
              auth: ['iot:device:update'],
              disabled: isEmpty(checkedIds),
              onClick: handleAddToGroup,
            },
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'primary',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['iot:device:delete'],
              disabled: isEmpty(checkedIds),
              onClick: handleDeleteBatch,
            },
          ]"
        />
        <!-- 视图切换 -->
        <Space :size="4">
          <Button
            :type="viewMode === 'card' ? 'primary' : 'default'"
            @click="handleViewModeChange('card')"
          >
            <IconifyIcon icon="ant-design:appstore-outlined" />
          </Button>
          <Button
            :type="viewMode === 'list' ? 'primary' : 'default'"
            @click="handleViewModeChange('list')"
          >
            <IconifyIcon icon="ant-design:unordered-list-outlined" />
          </Button>
        </Space>
      </div>
    </Card>

    <!-- 列表视图 -->
    <Grid table-title="设备列表" v-show="viewMode === 'list'">
      <template #deviceName="{ row }">
        <a class="cursor-pointer text-primary" @click="handleDetail(row.id!)">
          {{ row.deviceName }}
        </a>
      </template>
      <template #product="{ row }">
        <a
          class="cursor-pointer text-primary"
          @click="openProductDetail(row.productId)"
        >
          {{
            products.find((product) => product.id === row.productId)?.name ||
            '-'
          }}
        </a>
      </template>
      <template #groups="{ row }">
        <template v-if="row.groupIds?.length">
          <Tag
            v-for="groupId in row.groupIds"
            :key="groupId"
            size="small"
            class="mr-1"
          >
            {{ deviceGroups.find((group) => group.id === groupId)?.name }}
          </Tag>
        </template>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'link',
              auth: ['iot:device:query'],
              onClick: handleDetail.bind(null, row.id!),
            },
            {
              label: '日志',
              type: 'link',
              auth: ['iot:device:query'],
              onClick: openLog.bind(null, row.id!),
            },
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['iot:device:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['iot:device:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.deviceName]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 卡片视图 -->
    <DeviceCardView
      v-show="viewMode === 'card'"
      ref="cardViewRef"
      :products="products"
      :device-groups="deviceGroups"
      :search-params="{
        deviceName: queryParams.deviceName || '',
        nickname: queryParams.nickname || '',
        productId: queryParams.productId,
        deviceType: queryParams.deviceType,
        status: queryParams.status,
        groupId: queryParams.groupId,
      }"
      @create="handleForm()"
      @edit="(row) => handleForm(row.id)"
      @delete="handleDelete"
      @detail="handleDetail"
      @model="openModel"
      @product-detail="openProductDetail"
    />
  </Page>
</template>

<style scoped>
/* 隐藏 VxeGrid 自带的搜索表单区域 */
:deep(.vxe-grid--form-wrapper) {
  display: none !important;
}
</style>
