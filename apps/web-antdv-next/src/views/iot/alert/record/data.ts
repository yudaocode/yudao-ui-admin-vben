import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { IotAlertRecordRespVO } from '#/api/iot/alert/record';
import type { IotDeviceRespVO } from '#/api/iot/device/device';
import type { IotProductRespVO } from '#/api/iot/product/product';

import { CommonStatusEnum, DICT_TYPE } from '@vben/constants';
import { getBoolDictOptions, getIntDictOptions } from '@vben/hooks';

import { getSimpleAlertConfigList } from '#/api/iot/alert/config';
import { getSimpleDeviceList } from '#/api/iot/device/device';
import { getSimpleProductList } from '#/api/iot/product/product';
import { getRangePickerDefaultProps } from '#/utils';

let productList: IotProductRespVO[] = []; // 关联数据
let deviceList: IotDeviceRespVO[] = [];

/** 加载列表关联的产品和设备 */
export async function loadReferenceList() {
  [productList, deviceList] = await Promise.all([
    getSimpleProductList(),
    getSimpleDeviceList(),
  ]);
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'configId',
      label: '告警配置',
      component: 'ApiSelect',
      componentProps: {
        api: () => getSimpleAlertConfigList(CommonStatusEnum.ENABLE),
        labelField: 'name',
        valueField: 'id',
        placeholder: '请选择告警配置',
        allowClear: true,
        showSearch: true,
      },
    },
    {
      fieldName: 'configLevel',
      label: '告警级别',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.IOT_ALERT_LEVEL),
        placeholder: '请选择告警级别',
        allowClear: true,
      },
    },
    {
      fieldName: 'productId',
      label: '产品',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleProductList,
        labelField: 'name',
        valueField: 'id',
        placeholder: '请选择产品',
        allowClear: true,
        showSearch: true,
      },
    },
    {
      fieldName: 'deviceId',
      label: '设备',
      component: 'ApiSelect',
      componentProps: {
        api: (params?: { productId?: number }) =>
          getSimpleDeviceList(undefined, params?.productId),
        labelField: 'deviceName',
        valueField: 'id',
        placeholder: '请选择设备',
        allowClear: true,
        showSearch: true,
      },
      dependencies: {
        triggerFields: ['productId'],
        componentProps: (values) => ({
          params: { productId: values.productId },
        }),
        trigger: (values, formApi) => {
          if (values.deviceId !== undefined) {
            void formApi.setFieldValue('deviceId', undefined);
          }
        },
      },
    },
    {
      fieldName: 'processStatus',
      label: '是否处理',
      component: 'Select',
      componentProps: {
        options: getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING),
        placeholder: '请选择是否处理',
        allowClear: true,
      },
    },
    {
      fieldName: 'createTime',
      label: '创建时间',
      component: 'RangePicker',
      componentProps: {
        ...getRangePickerDefaultProps(),
        allowClear: true,
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<IotAlertRecordRespVO>['columns'] {
  return [
    {
      field: 'id',
      title: '记录编号',
      minWidth: 80,
    },
    {
      field: 'configName',
      title: '告警名称',
      minWidth: 150,
    },
    {
      field: 'configLevel',
      title: '告警级别',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.IOT_ALERT_LEVEL },
      },
    },
    {
      field: 'productId',
      title: '产品名称',
      minWidth: 120,
      formatter: ({ cellValue }) =>
        productList.find((product) => product.id === cellValue)?.name ?? '',
    },
    {
      field: 'deviceId',
      title: '设备名称',
      minWidth: 120,
      formatter: ({ cellValue }) =>
        deviceList.find((device) => device.id === cellValue)?.deviceName ?? '',
    },
    {
      field: 'deviceMessage',
      title: '触发的设备消息',
      minWidth: 150,
      slots: { default: 'deviceMessage' },
    },
    {
      field: 'processStatus',
      title: '是否处理',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.INFRA_BOOLEAN_STRING },
      },
    },
    {
      field: 'processRemark',
      title: '处理结果',
      minWidth: 150,
    },
    {
      field: 'createTime',
      title: '创建时间',
      minWidth: 180,
      formatter: 'formatDateTime',
    },
    {
      title: '操作',
      width: 100,
      fixed: 'right',
      slots: { default: 'actions' },
    },
  ];
}
