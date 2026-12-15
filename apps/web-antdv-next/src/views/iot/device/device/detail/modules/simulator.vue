<!-- 模拟设备 -->
<script lang="ts" setup>
import type { TableColumnType } from 'antdv-next';

import type { IotDeviceRespVO } from '#/api/iot/device/device';
import type { IotProductRespVO } from '#/api/iot/product/product';
import type { IotThingModelRespVO } from '#/api/iot/thing-model';

import { computed, ref, watch } from 'vue';

import { useAccess } from '@vben/access';
import { confirm, ContentWrap } from '@vben/common-ui';
import {
  DeviceStateEnum,
  IoTDataSpecsDataTypeEnum,
  IotDeviceMessageMethodEnum,
  IoTThingModelTypeEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  Alert,
  Button,
  Card,
  Col,
  Input,
  InputNumber,
  message,
  Row,
  Select,
  Table,
  Tabs,
  TextArea,
} from 'antdv-next';

import { sendDeviceMessage } from '#/api/iot/device/device';
import { DataDefinition } from '#/views/iot/thing-model/components';
import {
  bytesToBase64,
  hexToBytes,
  isModbusProtocol,
  isRawPushSupported,
  MODBUS_PDU_MAX_BYTES,
  MODBUS_PDU_MIN_BYTES,
  MODBUS_WRITE_FUNCTION_CODES,
  RAW_PAYLOAD_MAX_BYTES,
} from '#/views/iot/utils';

import DeviceDetailsMessage from './message.vue';

const props = defineProps<{
  device: IotDeviceRespVO;
  product: IotProductRespVO;
  thingModelList: IotThingModelRespVO[];
}>();

const { hasAccessByCodes } = useAccess();

const activeTab = ref('upstream'); // 上行upstream、下行downstream、透传下发raw
const upstreamTab = ref(IotDeviceMessageMethodEnum.PROPERTY_POST.method); // 上行子标签
const downstreamTab = ref(IotDeviceMessageMethodEnum.PROPERTY_SET.method); // 下行子标签
const deviceMessageRef = ref();
const deviceMessageRefreshDelay = 2000; // 延迟 N 秒，保证模拟上行的消息被处理
/** 是否有透传下发权限：需要同时拥有消息发送、透传下发权限（hasAccessByCodes 为任一匹配，需分别判断） */
const canRawSend = computed(
  () =>
    hasAccessByCodes(['iot:device:message-send']) &&
    hasAccessByCodes(['iot:device:message-raw-send']),
);
const simulatorTabItems = computed(() => [
  { key: 'upstream', label: '上行指令调试' },
  { key: 'downstream', label: '下行指令调试' },
  ...(canRawSend.value ? [{ key: 'raw', label: '透传下发' }] : []),
]);
const upstreamTabItems = [
  {
    key: IotDeviceMessageMethodEnum.PROPERTY_POST.method,
    label: '属性上报',
  },
  {
    key: IotDeviceMessageMethodEnum.EVENT_POST.method,
    label: '事件上报',
  },
  {
    key: IotDeviceMessageMethodEnum.STATE_UPDATE.method,
    label: '状态变更',
  },
];
const downstreamTabItems = [
  {
    key: IotDeviceMessageMethodEnum.PROPERTY_SET.method,
    label: '属性设置',
  },
  {
    key: IotDeviceMessageMethodEnum.SERVICE_INVOKE.method,
    label: '设备服务调用',
  },
];

const debugCollapsed = ref(false); // 指令调试区域折叠状态
const messageCollapsed = ref(false); // 设备消息区域折叠状态

const formData = ref<Record<string, any>>({}); // 用户输入的模拟值

/** 按类型过滤物模型数据 */
function getFilteredThingModelList(type: number) {
  return props.thingModelList.filter(
    (item) => String(item.type) === String(type),
  );
}

const propertyList = computed(() =>
  getFilteredThingModelList(IoTThingModelTypeEnum.PROPERTY),
);

const eventList = computed(() =>
  getFilteredThingModelList(IoTThingModelTypeEnum.EVENT),
);

const serviceList = computed(() =>
  getFilteredThingModelList(IoTThingModelTypeEnum.SERVICE),
);

const propertyColumns: TableColumnType[] = [
  {
    title: '功能名称',
    dataIndex: 'name',
    key: 'name',
    width: 100,
    fixed: 'left' as any,
  },
  {
    title: '标识符',
    dataIndex: 'identifier',
    key: 'identifier',
    width: 120,
    fixed: 'left' as any,
  },
  {
    title: '数据类型',
    key: 'dataType',
    width: 90,
  },
  {
    title: '数据定义',
    key: 'dataDefinition',
    minWidth: 150,
  },
  {
    title: '值',
    key: 'value',
    width: 180,
    fixed: 'right' as any,
  },
];

const eventColumns = [
  {
    title: '功能名称',
    dataIndex: 'name',
    key: 'name',
    width: 100,
    fixed: 'left' as any,
  },
  {
    title: '标识符',
    dataIndex: 'identifier',
    key: 'identifier',
    width: 120,
    fixed: 'left' as any,
  },
  {
    title: '数据类型',
    key: 'dataType',
    width: 90,
  },
  {
    title: '数据定义',
    key: 'dataDefinition',
    minWidth: 150,
  },
  {
    title: '值',
    key: 'value',
    width: 180,
  },
  {
    title: '操作',
    key: 'action',
    width: 100,
    fixed: 'right' as any,
  },
];

const serviceColumns = [
  {
    title: '服务名称',
    dataIndex: 'name',
    key: 'name',
    width: 100,
    fixed: 'left' as any,
  },
  {
    title: '标识符',
    dataIndex: 'identifier',
    key: 'identifier',
    width: 120,
    fixed: 'left' as any,
  },
  {
    title: '输入参数',
    key: 'dataDefinition',
    minWidth: 150,
  },
  {
    title: '参数值',
    key: 'value',
    width: 180,
  },
  {
    title: '操作',
    key: 'action',
    width: 100,
    fixed: 'right' as any,
  },
];

/** 获取表单值 */
function getFormValue(identifier: string) {
  return formData.value[identifier] ?? '';
}

/** 设置表单值 */
function setFormValue(identifier: string, value: any) {
  formData.value[identifier] = value;
}

/** 获取属性数据类型 */
function getPropertyDataType(row: IotThingModelRespVO) {
  return row.property?.dataType;
}

/** 判断属性是否为数值类型 */
function isNumberProperty(row: IotThingModelRespVO) {
  return [
    IoTDataSpecsDataTypeEnum.DOUBLE,
    IoTDataSpecsDataTypeEnum.FLOAT,
    IoTDataSpecsDataTypeEnum.INT,
  ].includes(getPropertyDataType(row) as any);
}

/** 判断属性是否使用下拉选项 */
function isSelectProperty(row: IotThingModelRespVO) {
  return [
    IoTDataSpecsDataTypeEnum.BOOL,
    IoTDataSpecsDataTypeEnum.ENUM,
  ].includes(getPropertyDataType(row) as any);
}

/** 获取属性选项 */
function getPropertyOptions(row: IotThingModelRespVO) {
  const list = row.property?.dataSpecsList || [];
  if (list.length > 0) {
    return list.map((item: any) => ({
      label: item.name || item.label || String(item.value),
      value: String(item.value),
    }));
  }
  if (getPropertyDataType(row) === IoTDataSpecsDataTypeEnum.BOOL) {
    return [
      { label: '真 (true)', value: 'true' },
      { label: '假 (false)', value: 'false' },
    ];
  }
  return [];
}

/** 获取物模型选项原始值 */
function getMatchedPropertyOption(row: IotThingModelRespVO, value: any) {
  return row.property?.dataSpecsList?.find(
    (item: any) => String(item.value) === String(value),
  );
}

/** 按物模型数据类型转换属性值 */
function normalizePropertyValue(row: IotThingModelRespVO, value: any) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const dataType = getPropertyDataType(row);
  if (isNumberProperty(row)) {
    return Number(value);
  }
  if (
    [IoTDataSpecsDataTypeEnum.BOOL, IoTDataSpecsDataTypeEnum.ENUM].includes(
      dataType as any,
    )
  ) {
    const option = getMatchedPropertyOption(row, value);
    if (option) {
      return option.value;
    }
  }
  if (dataType === IoTDataSpecsDataTypeEnum.BOOL) {
    if (String(value) === 'true') {
      return true;
    }
    if (String(value) === 'false') {
      return false;
    }
  }
  return value;
}

/** 属性上报 */
async function handlePropertyPost() {
  try {
    const params: Record<string, any> = {};
    propertyList.value.forEach((item) => {
      const value = normalizePropertyValue(
        item,
        formData.value[item.identifier!],
      );
      if (value !== undefined) {
        params[item.identifier!] = value;
      }
    });

    if (Object.keys(params).length === 0) {
      message.warning('请至少输入一个属性值');
      return;
    }

    await sendDeviceMessage({
      deviceId: props.device.id!,
      method: IotDeviceMessageMethodEnum.PROPERTY_POST.method,
      params,
    });

    message.success('属性上报成功');
    // 延迟刷新设备消息列表
    deviceMessageRef.value?.refresh(deviceMessageRefreshDelay);
  } catch (error) {
    message.error('属性上报失败');
    console.error(error);
  }
}

/** 事件上报 */
async function handleEventPost(row: IotThingModelRespVO) {
  try {
    const valueStr = formData.value[row.identifier!];
    let eventValue: any;

    if (valueStr === undefined || valueStr === null || valueStr === '') {
      message.warning('请输入事件参数');
      return;
    }
    try {
      eventValue = JSON.parse(valueStr);
    } catch {
      message.error('事件参数格式错误，请输入有效的JSON格式');
      return;
    }

    // 与后端 IotDeviceEventPostReqDTO 对齐 ：{ identifier, value, time }
    await sendDeviceMessage({
      deviceId: props.device.id!,
      method: IotDeviceMessageMethodEnum.EVENT_POST.method,
      params: {
        identifier: row.identifier,
        value: eventValue,
        time: Date.now(),
      },
    });

    message.success('事件上报成功');
    // 延迟刷新设备消息列表
    deviceMessageRef.value?.refresh(deviceMessageRefreshDelay);
  } catch (error) {
    message.error('事件上报失败');
    console.error(error);
  }
}

/** 状态变更 */
async function handleDeviceState(state: number) {
  try {
    await sendDeviceMessage({
      deviceId: props.device.id!,
      method: IotDeviceMessageMethodEnum.STATE_UPDATE.method,
      params: { state },
    });

    message.success('状态变更成功');
    // 延迟刷新设备消息列表
    deviceMessageRef.value?.refresh(deviceMessageRefreshDelay);
  } catch (error) {
    message.error('状态变更失败');
    console.error(error);
  }
}

/** 属性设置 */
async function handlePropertySet() {
  try {
    const params: Record<string, any> = {};
    propertyList.value.forEach((item) => {
      const value = normalizePropertyValue(
        item,
        formData.value[item.identifier!],
      );
      if (value !== undefined) {
        params[item.identifier!] = value;
      }
    });

    if (Object.keys(params).length === 0) {
      message.warning('请至少输入一个属性值');
      return;
    }

    await sendDeviceMessage({
      deviceId: props.device.id!,
      method: IotDeviceMessageMethodEnum.PROPERTY_SET.method,
      params,
    });

    message.success('属性设置成功');
    // 延迟刷新设备消息列表
    deviceMessageRef.value?.refresh(deviceMessageRefreshDelay);
  } catch (error) {
    message.error('属性设置失败');
    console.error(error);
  }
}

/** 服务调用 */
async function handleServiceInvoke(row: IotThingModelRespVO) {
  try {
    const valueStr = formData.value[row.identifier!];
    let inputParams: any = {};

    if (valueStr === undefined || valueStr === null || valueStr === '') {
      message.warning('请输入服务参数');
      return;
    }
    try {
      inputParams = JSON.parse(valueStr);
    } catch {
      message.error('服务参数格式错误，请输入有效的JSON格式');
      return;
    }
    if (
      typeof inputParams !== 'object' ||
      inputParams === null ||
      Array.isArray(inputParams)
    ) {
      message.error('服务参数必须是 JSON 对象');
      return;
    }

    // 与后端 IotDeviceServiceInvokeReqDTO 对齐 ：{ identifier, inputParams }
    await sendDeviceMessage({
      deviceId: props.device.id!,
      method: IotDeviceMessageMethodEnum.SERVICE_INVOKE.method,
      params: {
        identifier: row.identifier,
        inputParams,
      },
    });

    message.success('服务调用成功');
    // 延迟刷新设备消息列表
    deviceMessageRef.value?.refresh(deviceMessageRefreshDelay);
  } catch (error) {
    message.error('服务调用失败');
    console.error(error);
  }
}

// ========== 透传下发 ==========
const rawHex = ref(''); // 透传下发：载荷 HEX
const rawSending = ref(false); // 透传下发中
const isModbus = computed(() => isModbusProtocol(props.product.protocolType)); // 是否为 Modbus 产品：载荷为 Modbus PDU
const rawPushSupported = computed(() =>
  isRawPushSupported(props.product.protocolType),
); // 产品协议是否支持透传下发（HTTP、CoAP、OPC UA Client 及未加载的协议不支持）
const rawPayloadHint = computed(() =>
  isModbus.value
    ? `载荷 HEX：Modbus PDU（功能码 + 数据，不含从站地址、CRC、MBAP），${MODBUS_PDU_MIN_BYTES}~${MODBUS_PDU_MAX_BYTES} 字节`
    : `载荷 HEX：1~${RAW_PAYLOAD_MAX_BYTES} 字节`,
); // 载荷输入提示

/** 字节转为两位大写 HEX */
function toHexByte(value: number) {
  return value.toString(16).toUpperCase().padStart(2, '0');
}

/** 透传下发：HEX 转为 Base64 后，以 thing.raw.push 真实发送给设备 */
async function handleRawPush() {
  // 1. 校验载荷
  const bytes = hexToBytes(rawHex.value);
  if (!bytes) {
    message.warning('请输入合法的 HEX，例如 AA 01 00 DC');
    return;
  }
  if (isModbus.value) {
    if (
      bytes.length < MODBUS_PDU_MIN_BYTES ||
      bytes.length > MODBUS_PDU_MAX_BYTES
    ) {
      message.warning(
        `Modbus PDU 长度需为 ${MODBUS_PDU_MIN_BYTES}~${MODBUS_PDU_MAX_BYTES} 字节`,
      );
      return;
    }
  } else if (bytes.length > RAW_PAYLOAD_MAX_BYTES) {
    message.warning(`载荷不能超过 ${RAW_PAYLOAD_MAX_BYTES} 字节`);
    return;
  }

  // 2.1 发送确认
  try {
    await confirm(`将真实发送给设备（共 ${bytes.length} 字节），确认发送？`);
  } catch {
    return;
  }
  // 2.2 Modbus 写操作二次确认：展示功能码和地址
  const functionCode = bytes[0]!;
  if (isModbus.value && MODBUS_WRITE_FUNCTION_CODES.has(functionCode)) {
    const address = (bytes[1]! << 8) | bytes[2]!; // 地址：第 1~2 字节，大端
    const addressHex = `0x${toHexByte(bytes[1]!)}${toHexByte(bytes[2]!)}`;
    try {
      await confirm(
        `这是 Modbus 写操作：功能码 0x${toHexByte(functionCode)}，地址 ${address}（${addressHex}），会修改设备数据，确认继续？`,
        '写操作二次确认',
      );
    } catch {
      return;
    }
  }

  // 3. 发送
  rawSending.value = true;
  try {
    await sendDeviceMessage({
      deviceId: props.device.id!,
      method: IotDeviceMessageMethodEnum.RAW_PUSH.method,
      params: { payload: bytesToBase64(bytes) },
    });
    message.success('透传下发成功');
    // 延迟刷新设备消息列表
    deviceMessageRef.value?.refresh(deviceMessageRefreshDelay);
  } finally {
    rawSending.value = false;
  }
}

/** 切换调试方法时清空输入，避免不同方法之间串台提交 */
watch([activeTab, upstreamTab, downstreamTab], () => {
  formData.value = {};
});
</script>

<template>
  <ContentWrap>
    <Row :gutter="16">
      <!-- 左侧：指令调试区域 -->
      <Col :lg="12" :md="24" :sm="24" :xl="12" :xs="24">
        <Card class="simulator-tabs h-full">
          <template #title>
            <div class="flex items-center justify-between">
              <span>指令调试</span>
              <Button
                size="small"
                type="text"
                @click="debugCollapsed = !debugCollapsed"
              >
                <IconifyIcon v-if="!debugCollapsed" icon="lucide:chevron-up" />
                <IconifyIcon v-if="debugCollapsed" icon="lucide:chevron-down" />
              </Button>
            </div>
          </template>
          <div v-show="!debugCollapsed">
            <Tabs
              v-model:active-key="activeTab"
              :items="simulatorTabItems"
              size="small"
            >
              <template #contentRender="{ item }">
                <Tabs
                  v-if="item.key === 'upstream' && activeTab === 'upstream'"
                  v-model:active-key="upstreamTab"
                  :items="upstreamTabItems"
                  size="small"
                >
                  <template #contentRender="{ item: upstreamItem }">
                    <ContentWrap>
                      <template
                        v-if="
                          upstreamItem.key ===
                          IotDeviceMessageMethodEnum.PROPERTY_POST.method
                        "
                      >
                        <Table
                          :columns="propertyColumns"
                          :data-source="propertyList"
                          :pagination="false"
                          :scroll="{ x: 'max-content', y: 300 }"
                          align="center"
                          size="small"
                        >
                          <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'dataType'">
                              {{ record.property?.dataType ?? '-' }}
                            </template>
                            <template
                              v-else-if="column.key === 'dataDefinition'"
                            >
                              <DataDefinition :data="record" />
                            </template>
                            <template v-else-if="column.key === 'value'">
                              <InputNumber
                                v-if="isNumberProperty(record)"
                                :value="getFormValue(record.identifier)"
                                placeholder="输入值"
                                size="small"
                                class="w-full"
                                @update:value="
                                  setFormValue(record.identifier, $event)
                                "
                              />
                              <Select
                                v-else-if="isSelectProperty(record)"
                                :value="getFormValue(record.identifier)"
                                :options="getPropertyOptions(record)"
                                placeholder="请选择值"
                                size="small"
                                class="w-full"
                                @update:value="
                                  setFormValue(record.identifier, $event)
                                "
                              />
                              <Input
                                v-else
                                :value="getFormValue(record.identifier)"
                                placeholder="输入值"
                                size="small"
                                @update:value="
                                  setFormValue(record.identifier, $event)
                                "
                              />
                            </template>
                          </template>
                        </Table>
                        <div class="mt-4 flex items-center justify-between">
                          <span class="text-sm text-gray-600">
                            设置属性值后，点击「发送属性上报」按钮
                          </span>
                          <Button type="primary" @click="handlePropertyPost">
                            发送属性上报
                          </Button>
                        </div>
                      </template>
                      <Table
                        v-else-if="
                          upstreamItem.key ===
                          IotDeviceMessageMethodEnum.EVENT_POST.method
                        "
                        :columns="eventColumns"
                        :data-source="eventList"
                        :pagination="false"
                        :scroll="{ x: 'max-content', y: 300 }"
                        align="center"
                        size="small"
                      >
                        <template #bodyCell="{ column, record }">
                          <template v-if="column.key === 'dataType'">
                            {{ record.event?.dataType ?? '-' }}
                          </template>
                          <template v-else-if="column.key === 'dataDefinition'">
                            <DataDefinition :data="record" />
                          </template>
                          <template v-else-if="column.key === 'value'">
                            <TextArea
                              :rows="3"
                              :value="getFormValue(record.identifier!)"
                              placeholder="输入事件参数（JSON格式）"
                              size="small"
                              @update:value="
                                setFormValue(record.identifier!, $event)
                              "
                            />
                          </template>
                          <template v-else-if="column.key === 'action'">
                            <Button
                              size="small"
                              type="primary"
                              @click="handleEventPost(record)"
                            >
                              上报事件
                            </Button>
                          </template>
                        </template>
                      </Table>
                      <div
                        v-else-if="
                          upstreamItem.key ===
                          IotDeviceMessageMethodEnum.STATE_UPDATE.method
                        "
                        class="flex gap-4"
                      >
                        <Button
                          type="primary"
                          @click="handleDeviceState(DeviceStateEnum.ONLINE)"
                        >
                          设备上线
                        </Button>
                        <Button
                          danger
                          @click="handleDeviceState(DeviceStateEnum.OFFLINE)"
                        >
                          设备下线
                        </Button>
                      </div>
                    </ContentWrap>
                  </template>
                </Tabs>
                <Tabs
                  v-else-if="
                    item.key === 'downstream' && activeTab === 'downstream'
                  "
                  v-model:active-key="downstreamTab"
                  :items="downstreamTabItems"
                  size="small"
                >
                  <template #contentRender="{ item: downstreamItem }">
                    <ContentWrap>
                      <template
                        v-if="
                          downstreamItem.key ===
                          IotDeviceMessageMethodEnum.PROPERTY_SET.method
                        "
                      >
                        <Table
                          :columns="propertyColumns"
                          :data-source="propertyList"
                          :pagination="false"
                          :scroll="{ x: 'max-content', y: 300 }"
                          align="center"
                          size="small"
                        >
                          <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'dataType'">
                              {{ record.property?.dataType ?? '-' }}
                            </template>
                            <template
                              v-else-if="column.key === 'dataDefinition'"
                            >
                              <DataDefinition :data="record" />
                            </template>
                            <template v-else-if="column.key === 'value'">
                              <InputNumber
                                v-if="isNumberProperty(record)"
                                :value="getFormValue(record.identifier)"
                                placeholder="输入值"
                                size="small"
                                class="w-full"
                                @update:value="
                                  setFormValue(record.identifier, $event)
                                "
                              />
                              <Select
                                v-else-if="isSelectProperty(record)"
                                :value="getFormValue(record.identifier)"
                                :options="getPropertyOptions(record)"
                                placeholder="请选择值"
                                size="small"
                                class="w-full"
                                @update:value="
                                  setFormValue(record.identifier, $event)
                                "
                              />
                              <Input
                                v-else
                                :value="getFormValue(record.identifier)"
                                placeholder="输入值"
                                size="small"
                                @update:value="
                                  setFormValue(record.identifier, $event)
                                "
                              />
                            </template>
                          </template>
                        </Table>
                        <div class="mt-4 flex items-center justify-between">
                          <span class="text-sm text-gray-600">
                            设置属性值后，点击「发送属性设置」按钮
                          </span>
                          <Button type="primary" @click="handlePropertySet">
                            发送属性设置
                          </Button>
                        </div>
                      </template>
                      <Table
                        v-else-if="
                          downstreamItem.key ===
                          IotDeviceMessageMethodEnum.SERVICE_INVOKE.method
                        "
                        :columns="serviceColumns"
                        :data-source="serviceList"
                        :pagination="false"
                        :scroll="{ x: 'max-content', y: 300 }"
                        align="center"
                        size="small"
                      >
                        <template #bodyCell="{ column, record }">
                          <template v-if="column.key === 'dataDefinition'">
                            <DataDefinition :data="record" />
                          </template>
                          <template v-else-if="column.key === 'value'">
                            <TextArea
                              :rows="3"
                              :value="getFormValue(record.identifier!)"
                              placeholder="输入服务参数（JSON格式）"
                              size="small"
                              @update:value="
                                setFormValue(record.identifier!, $event)
                              "
                            />
                          </template>
                          <template v-else-if="column.key === 'action'">
                            <Button
                              size="small"
                              type="primary"
                              @click="handleServiceInvoke(record)"
                            >
                              服务调用
                            </Button>
                          </template>
                        </template>
                      </Table>
                    </ContentWrap>
                  </template>
                </Tabs>
                <ContentWrap v-else-if="item.key === 'raw' && canRawSend">
                  <Alert
                    v-if="!rawPushSupported"
                    class="!mb-4"
                    title="HTTP / CoAP / OPC UA 产品及未加载的协议不支持透传下发"
                    show-icon
                    type="warning"
                  />
                  <div class="mb-2 text-sm text-gray-600">
                    {{ rawPayloadHint }}
                  </div>
                  <TextArea
                    v-model:value="rawHex"
                    :disabled="!rawPushSupported"
                    :rows="4"
                    :spellcheck="false"
                    class="font-mono"
                    placeholder="例如 AA 01 00 DC"
                  />
                  <div class="mt-4 flex items-center justify-between gap-2">
                    <span class="text-sm text-gray-600">
                      将真实发送给设备；不提供透传上报的模拟，验证脚本请用产品「数据解析」的调试
                    </span>
                    <Button
                      :disabled="!rawPushSupported"
                      :loading="rawSending"
                      type="primary"
                      @click="handleRawPush"
                    >
                      发送
                    </Button>
                  </div>
                </ContentWrap>
              </template>
            </Tabs>
          </div>
        </Card>
      </Col>

      <!-- 右侧：设备消息区域 -->
      <Col :lg="12" :md="24" :sm="24" :xl="12" :xs="24">
        <Card class="h-full">
          <template #title>
            <div class="flex items-center justify-between">
              <span>设备消息</span>
              <Button
                size="small"
                type="text"
                @click="messageCollapsed = !messageCollapsed"
              >
                <IconifyIcon
                  v-if="!messageCollapsed"
                  icon="lucide:chevron-up"
                />
                <IconifyIcon
                  v-if="messageCollapsed"
                  icon="lucide:chevron-down"
                />
              </Button>
            </div>
          </template>
          <div v-show="!messageCollapsed">
            <DeviceDetailsMessage
              v-if="device.id"
              ref="deviceMessageRef"
              :device-id="device.id"
            />
          </div>
        </Card>
      </Col>
    </Row>
  </ContentWrap>
</template>
