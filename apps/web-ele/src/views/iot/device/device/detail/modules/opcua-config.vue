<!-- OPC UA 配置 -->
<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { IotDeviceRespVO } from '#/api/iot/device/device';
import type { IotDeviceOpcUaConfigRespVO } from '#/api/iot/device/opcua/config';
import type { IotDeviceOpcUaPointRespVO } from '#/api/iot/device/opcua/point';
import type { IotThingModelRespVO } from '#/api/iot/thing-model';
import type { DescriptionItemSchema } from '#/components/description';

import { computed, h, onMounted, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  DICT_TYPE,
  OpcUaAuthTypeEnum,
  OpcUaAuthTypeOptions,
  OpcUaCollectModeOptions,
  OpcUaSecurityModeEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElAlert, ElMessage, ElTag, ElTooltip } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getDeviceOpcUaConfig } from '#/api/iot/device/opcua/config';
import {
  deleteDeviceOpcUaPoint,
  getDeviceOpcUaPointPage,
} from '#/api/iot/device/opcua/point';
import { useDescription } from '#/components/description';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

import DeviceOpcUaConfigForm from './opcua-config-form.vue';
import DeviceOpcUaPointForm from './opcua-point-form.vue';

const props = defineProps<{
  device: IotDeviceRespVO;
  thingModelList: IotThingModelRespVO[];
}>();

// ======================= 连接配置 =======================

const opcUaConfig = ref<Partial<IotDeviceOpcUaConfigRespVO>>({}); // 连接配置

const isUnsupportedConfig = computed(
  () =>
    !!opcUaConfig.value.id &&
    (opcUaConfig.value.authType !== OpcUaAuthTypeEnum.USERNAME ||
      opcUaConfig.value.securityPolicy === 'None' ||
      opcUaConfig.value.securityMode !==
        OpcUaSecurityModeEnum.SIGN_AND_ENCRYPT),
); // 是否为不受支持的历史配置：匿名认证、None 安全策略或非 SignAndEncrypt 模式

/** 格式化选项 */
function formatOption(
  options: { label: string; value: number | string }[],
  value?: number | string,
) {
  const option = options.find((item) => item.value === value);
  return option ? option.label : (value ?? '');
}

/** 连接配置 Description Schema */
function useConfigDescriptionSchema(): DescriptionItemSchema[] {
  return [
    {
      field: 'endpointUrl',
      label: '端点地址',
      span: 3,
    },
    {
      field: 'securityPolicy',
      label: '安全策略',
    },
    {
      field: 'securityMode',
      label: '安全模式',
    },
    {
      field: 'authType',
      label: '认证方式',
      render: (val) => formatOption(OpcUaAuthTypeOptions, val),
    },
    {
      field: 'credentialAlias',
      label: '凭据别名',
    },
    {
      field: 'timeout',
      label: '请求超时',
      render: (val) => (val ? `${val} ms` : ''),
    },
    {
      field: 'retryInterval',
      label: '重试间隔',
      render: (val) => (val ? `${val} ms` : ''),
    },
    {
      field: 'status',
      label: '状态',
      render: (val) =>
        h(DictTag, { type: DICT_TYPE.COMMON_STATUS, value: val }),
    },
  ];
}

const [ConfigDescriptions] = useDescription({
  title: '连接配置',
  column: 3,
  border: true,
  schema: useConfigDescriptionSchema(),
});

/** 加载 OPC UA 连接配置 */
async function loadOpcUaConfig() {
  opcUaConfig.value = (await getDeviceOpcUaConfig(props.device.id!)) ?? {};
}

const [ConfigFormModal, configFormModalApi] = useVbenModal({
  connectedComponent: DeviceOpcUaConfigForm,
  destroyOnClose: true,
});

/** 打开编辑连接配置弹窗 */
function handleEditConfig() {
  configFormModalApi
    .setData({
      config: opcUaConfig.value,
      deviceId: props.device.id!,
    })
    .open();
}

// ======================= 点位配置 =======================

/** 点位搜索表单 Schema */
function usePointFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'nodeId',
      label: 'NodeId',
      component: 'Input',
      componentProps: {
        placeholder: '请输入 NodeId',
        clearable: true,
      },
    },
    {
      fieldName: 'collectMode',
      label: '采集方式',
      component: 'Select',
      componentProps: {
        placeholder: '请选择采集方式',
        options: OpcUaCollectModeOptions,
        clearable: true,
      },
    },
  ];
}

/** 点位列表列配置 */
function usePointColumns(): VxeTableGridOptions<IotDeviceOpcUaPointRespVO>['columns'] {
  return [
    {
      field: 'name',
      title: '属性名称',
      minWidth: 120,
      slots: { default: 'name' },
    },
    {
      field: 'identifier',
      title: '标识符',
      minWidth: 120,
      slots: { default: 'identifier' },
    },
    {
      field: 'nodeId',
      title: 'NodeId',
      minWidth: 260,
      align: 'left',
      slots: { default: 'nodeId' },
    },
    {
      field: 'collectMode',
      title: '采集方式',
      minWidth: 180,
      formatter: ({ cellValue }) =>
        formatOption(OpcUaCollectModeOptions, cellValue),
    },
    {
      field: 'collectInterval',
      title: '采集间隔',
      minWidth: 100,
      formatter: ({ cellValue }) => `${cellValue} ms`,
    },
    {
      field: 'writable',
      title: '是否可写',
      minWidth: 90,
      slots: { default: 'writable' },
    },
    {
      field: 'status',
      title: '状态',
      minWidth: 80,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.COMMON_STATUS },
      },
    },
    {
      title: '操作',
      width: 140,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: usePointFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: usePointColumns(),
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getDeviceOpcUaPointPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            deviceId: props.device.id!,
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
  } as VxeTableGridOptions<IotDeviceOpcUaPointRespVO>,
});

const [PointFormModal, pointFormModalApi] = useVbenModal({
  connectedComponent: DeviceOpcUaPointForm,
  destroyOnClose: true,
});

/** 新增或编辑点位 */
function handlePointForm(id?: number) {
  pointFormModalApi
    .setData({
      id,
      deviceId: props.device.id!,
      thingModelList: props.thingModelList,
    })
    .open();
}

/** 删除点位 */
async function handleDeletePoint(row: IotDeviceOpcUaPointRespVO) {
  await deleteDeviceOpcUaPoint(row.id);
  ElMessage.success(
    $t('ui.actionMessage.deleteSuccess', [row.name || row.nodeId]),
  );
  await gridApi.query();
}

/** 刷新点位列表 */
function handlePointSuccess() {
  gridApi.query();
}

/** 初始化 */
onMounted(loadOpcUaConfig);
</script>

<template>
  <div>
    <!-- 连接配置区域 -->
    <ElAlert
      v-if="isUnsupportedConfig"
      class="mb-4"
      title="当前配置不受支持：OPC UA Client 只支持用户名认证（非 None 安全策略 + SignAndEncrypt），网关会拒绝该设备，请编辑为用户名认证并填写凭据别名"
      show-icon
      :closable="false"
      type="warning"
    />
    <ConfigDescriptions :data="opcUaConfig" class="mb-4">
      <template #extra>
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              auth: ['iot:device:update'],
              onClick: handleEditConfig,
            },
          ]"
        />
      </template>
    </ConfigDescriptions>

    <!-- 点位配置区域 -->
    <Grid table-title="点位配置" class="h-[600px] overflow-auto">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增点位',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['iot:device:update'],
              onClick: () => handlePointForm(),
            },
          ]"
        />
      </template>
      <template #name="{ row }">
        <span v-if="row.thingModelValid">{{ row.name }}</span>
        <ElTooltip
          v-else
          content="物模型属性已删除或不再是属性，网关会跳过该点位"
          placement="top"
        >
          <span class="text-red-500">物模型已失效</span>
        </ElTooltip>
      </template>
      <template #identifier="{ row }">
        <ElTag v-if="row.thingModelValid" type="primary">
          {{ row.identifier }}
        </ElTag>
      </template>
      <template #nodeId="{ row }">
        <!-- 告警图标放在前面：NodeId 过长省略时仍然可见 -->
        <ElTooltip
          v-if="row.nodeId?.startsWith('ns=')"
          content="ns= 索引可能随服务端重启变化，建议改为 nsu= 写法"
          placement="top"
        >
          <IconifyIcon
            icon="ep:warning"
            class="mr-1 inline-block text-orange-500"
          />
        </ElTooltip>
        <span class="font-mono">{{ row.nodeId }}</span>
      </template>
      <template #writable="{ row }">
        <ElTag :type="row.writable ? 'success' : 'info'">
          {{ row.writable ? '可写' : '只读' }}
        </ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              auth: ['iot:device:update'],
              onClick: () => handlePointForm(row.id),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              auth: ['iot:device:update'],
              popConfirm: {
                title: `确定要删除点位【${row.name || row.nodeId}】吗？`,
                confirm: () => handleDeletePoint(row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 连接配置弹窗 -->
    <ConfigFormModal @success="loadOpcUaConfig" />

    <!-- 点位表单弹窗 -->
    <PointFormModal @success="handlePointSuccess" />
  </div>
</template>
