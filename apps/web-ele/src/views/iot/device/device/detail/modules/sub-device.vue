<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { IotDeviceRespVO } from '#/api/iot/device/device';

import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { DeviceTypeEnum, DICT_TYPE } from '@vben/constants';
import { formatDateTime, isEmpty } from '@vben/utils';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  bindDeviceGateway,
  getSubDeviceList,
  getUnboundSubDevicePage,
  unbindDeviceGateway,
} from '#/api/iot/device/device';
import { getSimpleProductList } from '#/api/iot/product/product';

interface Props {
  deviceId: number;
}

const props = defineProps<Props>();
const router = useRouter();

/** 子设备列表表格列配置 */
function useGridColumns(): VxeTableGridOptions<IotDeviceRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'deviceName',
      title: 'DeviceName',
      minWidth: 150,
    },
    {
      field: 'nickname',
      title: '备注名称',
      minWidth: 120,
    },
    {
      field: 'productName',
      title: '产品名称',
      minWidth: 120,
    },
    {
      field: 'state',
      title: '设备状态',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.IOT_DEVICE_STATE },
      },
    },
    {
      field: 'onlineTime',
      title: '最后上线时间',
      minWidth: 160,
      formatter: ({ cellValue }) => formatDateTime(cellValue),
    },
    {
      field: 'actions',
      title: '操作',
      width: 120,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async () => {
          if (!props.deviceId) {
            return [];
          }
          return await getSubDeviceList(props.deviceId);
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
    pagerConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<IotDeviceRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});

/** 刷新子设备列表 */
function handleRefresh() {
  gridApi.query();
}

/** 查看设备详情 */
function handleDetail(id: number) {
  router.push({ name: 'IoTDeviceDetail', params: { id } });
}

const checkedIds = ref<number[]>([]); // 勾选的子设备编号

/** 记录勾选的子设备编号 */
function handleRowCheckboxChange({ records }: { records: IotDeviceRespVO[] }) {
  checkedIds.value = records.map((item) => item.id!);
}

/** 解绑子设备 */
async function handleUnbind(row: IotDeviceRespVO) {
  try {
    await confirm(`确定要解绑子设备【${row.deviceName}】吗？`);
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: `正在解绑【${row.deviceName}】...`,
  });
  try {
    await unbindDeviceGateway({ gatewayId: props.deviceId, subIds: [row.id!] });
    ElMessage.success('解绑成功');
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 批量解绑子设备 */
async function handleUnbindBatch() {
  try {
    await confirm(`确定要解绑选中的 ${checkedIds.value.length} 个子设备吗？`);
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: '正在批量解绑...',
  });
  try {
    await unbindDeviceGateway({
      gatewayId: props.deviceId,
      subIds: checkedIds.value,
    });
    checkedIds.value = [];
    ElMessage.success('批量解绑成功');
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

// ===================== 添加子设备弹窗 =====================

const addSelectedRowKeys = ref<number[]>([]);

/** 添加弹窗搜索表单 schema */
function useAddGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'productId',
      label: '产品',
      component: 'ApiSelect',
      componentProps: {
        api: () => getSimpleProductList(DeviceTypeEnum.GATEWAY_SUB),
        labelField: 'name',
        valueField: 'id',
        placeholder: '请选择产品',
        clearable: true,
      },
    },
    {
      fieldName: 'deviceName',
      label: 'DeviceName',
      component: 'Input',
      componentProps: {
        placeholder: '请输入 DeviceName',
        clearable: true,
      },
    },
  ];
}

/** 添加子设备弹窗的列表字段 */
function useAddGridColumns(): VxeTableGridOptions<IotDeviceRespVO>['columns'] {
  return [
    { type: 'checkbox', width: 40 },
    {
      field: 'deviceName',
      title: 'DeviceName',
      minWidth: 150,
    },
    {
      field: 'nickname',
      title: '备注名称',
      minWidth: 120,
    },
    {
      field: 'productName',
      title: '产品名称',
      minWidth: 120,
    },
    {
      field: 'state',
      title: '设备状态',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.IOT_DEVICE_STATE },
      },
    },
  ];
}

const [AddGrid, addGridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useAddGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useAddGridColumns(),
    height: 400,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getUnboundSubDevicePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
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
  } as VxeTableGridOptions<IotDeviceRespVO>,
  gridEvents: {
    checkboxAll: handleAddSelectionChange,
    checkboxChange: handleAddSelectionChange,
  },
});

/** 处理添加弹窗表格选择变化 */
function handleAddSelectionChange() {
  const records = addGridApi.grid?.getCheckboxRecords() || [];
  addSelectedRowKeys.value = records.map(
    (record: IotDeviceRespVO) => record.id!,
  );
}

const [AddModal, addModalApi] = useVbenModal({
  async onConfirm() {
    if (addSelectedRowKeys.value.length === 0) {
      ElMessage.warning('请先选择要添加的子设备');
      return;
    }
    addModalApi.lock();
    try {
      await bindDeviceGateway({
        gatewayId: props.deviceId,
        subIds: addSelectedRowKeys.value,
      });
      ElMessage.success('绑定成功');
      await addModalApi.close();
      addSelectedRowKeys.value = [];
      handleRefresh();
    } finally {
      addModalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (isOpen) {
      addSelectedRowKeys.value = [];
      await addGridApi.formApi?.reset();
      await addGridApi.query();
    }
  },
});

/** 打开添加子设备弹窗 */
function openAddModal() {
  addModalApi.open();
}

watch(
  () => props.deviceId,
  (newVal) => {
    if (newVal) {
      handleRefresh();
    }
  },
  { immediate: true },
);
</script>

<template>
  <Page auto-content-height>
    <!-- 子设备列表 -->
    <Grid table-title="子设备列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '添加子设备',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['iot:device:update'],
              onClick: openAddModal,
            },
            {
              label: '批量解绑',
              type: 'danger',
              icon: ACTION_ICON.DELETE,
              auth: ['iot:device:update'],
              disabled: isEmpty(checkedIds),
              onClick: handleUnbindBatch,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '查看',
              type: 'primary',
              link: true,
              onClick: () => handleDetail(row.id!),
            },
            {
              label: '解绑',
              type: 'danger',
              link: true,
              auth: ['iot:device:update'],
              onClick: () => handleUnbind(row),
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 添加子设备弹窗 -->
    <AddModal title="添加子设备" class="w-3/5">
      <AddGrid />
    </AddModal>
  </Page>
</template>
