import type { FormItemProps } from 'antdv-next';

import type { PageParam, PageResult } from '@vben/request';

import { isEmpty } from '@vben/utils';

import { requestClient } from '#/api/request';

type FormItemRule = NonNullable<FormItemProps['rules']>[number];

/** IoT 产品物模型分页 Request VO */
export interface IotThingModelPageReqVO extends PageParam {
  productId: number; // 产品编号
  identifier?: string; // 功能标识
  name?: string; // 功能名称
  type?: number; // 功能类型，参见 IotThingModelTypeEnum 枚举
}

/** IoT 产品物模型列表 Request VO */
export interface IotThingModelListReqVO {
  productId: number; // 产品编号
  identifier?: string; // 功能标识
  name?: string; // 功能名称
  type?: number; // 功能类型，参见 IotThingModelTypeEnum 枚举
}

/** IoT 产品物模型新增/修改 Request VO */
export interface IotThingModelSaveReqVO {
  id?: number; // 编号
  productId: number; // 产品ID
  productKey: string; // 产品标识
  identifier: string; // 功能标识
  name: string; // 功能名称
  description?: string; // 功能描述
  type: number; // 功能类型，参见 IotThingModelTypeEnum 枚举
  property?: ThingModelProperty; // 属性
  service?: ThingModelService; // 服务
  event?: ThingModelEvent; // 事件
}

/** IoT 产品物模型 Response VO */
export interface IotThingModelRespVO {
  id?: number; // 编号
  productId?: number; // 产品编号
  productKey?: string; // 产品标识
  identifier?: string; // 功能标识
  name?: string; // 功能名称
  description?: string; // 功能描述
  type?: number; // 功能类型，参见 IotThingModelTypeEnum 枚举
  property?: ThingModelProperty; // 属性
  event?: ThingModelEvent; // 事件
  service?: ThingModelService; // 服务
  createTime?: Date; // 创建时间
}

/** IoT 产品物模型 TSL Response VO */
export interface IotThingModelTSLRespVO {
  productId?: number; // 产品编号
  productKey?: string; // 产品标识
  properties?: ThingModelProperty[]; // 属性列表
  events?: ThingModelEvent[]; // 事件列表
  services?: ThingModelService[]; // 服务列表
}

/** IoT 物模型属性 */
export interface ThingModelProperty {
  identifier?: string; // 属性标识符
  name?: string; // 属性名称
  accessMode?: string; // 操作类型，参见 IotThingModelAccessModeEnum 枚举
  required?: boolean; // 是否是标准品类的必选属性
  dataType?: string; // 数据类型，参见 IotDataSpecsDataTypeEnum 枚举
  description?: string; // 描述
  dataSpecs?: ThingModelDataSpecs; // 非列表型（int、float、double、text、date、array）的数据规范
  dataSpecsList?: ThingModelPropertyDataSpecs[]; // 列表型（enum、bool、struct）的数据规范
}

/** IoT 物模型服务 */
export interface ThingModelService {
  identifier?: string; // 服务标识符
  name?: string; // 服务名称
  required?: boolean; // 是否是标准品类的必选服务
  callType?: string; // 调用类型，参见 IotThingModelServiceCallTypeEnum 枚举
  description?: string; // 描述
  inputParams?: ThingModelParam[]; // 服务的输入参数
  outputParams?: ThingModelParam[]; // 服务的输出参数
  method?: string; // 标识设备需要执行的具体操作
}

/** IoT 物模型事件 */
export interface ThingModelEvent {
  identifier?: string; // 事件标识符
  name?: string; // 事件名称
  required?: boolean; // 是否是标准品类的必选事件
  type?: string; // 事件类型，参见 IotThingModelServiceEventTypeEnum 枚举
  dataType?: string; // 数据类型
  description?: string; // 描述
  outputParams?: ThingModelParam[]; // 事件的输出参数
  method?: string; // 标识设备需要执行的具体操作
}

/** IoT 物模型参数 */
export interface ThingModelParam {
  identifier?: string; // 参数标识符
  name?: string; // 参数名称
  direction?: string; // 参数方向，参见 IotThingModelParamDirectionEnum 枚举
  paraOrder?: number; // 参数的序号，从 0 开始且不能重复
  dataType?: string; // 数据类型，参见 IotDataSpecsDataTypeEnum 枚举
  dataSpecs?: ThingModelDataSpecs; // 非列表型（int、float、double、text、date、array）的数据规范
  dataSpecsList?: ThingModelPropertyDataSpecs[]; // 列表型（enum、bool、struct）的数据规范
}

/** IoT 物模型数据定义 */
export interface ThingModelDataSpecs {
  accessMode?: string; // 操作类型，参见 IotThingModelAccessModeEnum 枚举
  childDataType?: string; // 子元素的数据类型
  dataSpecs?: ThingModelDataSpecs; // 非列表型（int、float、double、text、date、array）的数据规范
  dataSpecsList?: ThingModelPropertyDataSpecs[]; // 列表型（enum、bool、struct）的数据规范
  dataType?: string; // 数据类型，参见 IotDataSpecsDataTypeEnum 枚举
  defaultValue?: string; // 默认值
  description?: string; // 描述
  identifier?: string; // 标识符
  length?: number | string; // 数据长度，单位为字节
  min?: number | string; // 最小值
  max?: number | string; // 最大值
  name?: string; // 名称
  precise?: string; // 精度
  required?: boolean; // 是否必选
  size?: number | string; // 数组元素个数
  step?: number | string; // 步长
  unit?: string; // 单位的符号
  unitName?: string; // 单位的名称
  value?: number | string; // 枚举值
}

/** IoT 物模型数据定义（数值型） */
export type DataSpecsNumberData = ThingModelDataSpecs;

/** IoT 物模型数据定义（枚举/布尔型） */
export type DataSpecsEnumOrBoolData = ThingModelDataSpecs;

/** IoT 物模型属性数据定义（属性 + 数据定义合并形态） */
export type ThingModelPropertyDataSpecs = ThingModelDataSpecs &
  ThingModelProperty;

/** 生成「必填 + 数字」类校验器：拼到 size / length / 枚举值上 */
function buildRequiredNumberValidator(label: string) {
  return (_rule: any, value: any) => {
    if (isEmpty(value)) {
      return Promise.reject(new Error(`${label}不能为空`));
    }
    if (Number.isNaN(Number(value))) {
      return Promise.reject(new Error(`${label}必须是数字`));
    }
    return Promise.resolve();
  };
}

/** 生成「标识符样式」名称校验器：开头需为中文 / 英文 / 数字，整体仅允许中文、英文、数字、下划线、短划线，长度 ≤ 20 */
export function buildIdentifierLikeNameValidator(label: string) {
  return (_rule: any, value: string) => {
    if (isEmpty(value)) {
      return Promise.reject(new Error(`${label}不能为空`));
    }
    if (!/^[一-龥A-Za-z0-9]/.test(value)) {
      return Promise.reject(
        new Error(`${label}必须以中文、英文字母或数字开头`),
      );
    }
    if (!/^[一-龥A-Za-z0-9][\w一-龥-]*$/.test(value)) {
      return Promise.reject(
        new Error(`${label}只能包含中文、英文字母、数字、下划线和短划线`),
      );
    }
    if (value.length > 20) {
      return Promise.reject(new Error(`${label}长度不能超过 20 个字符`));
    }
    return Promise.resolve();
  };
}

export const ThingModelFormRules: Record<string, FormItemRule[]> = {
  name: [
    { required: true, message: '功能名称不能为空', trigger: 'blur' },
    {
      pattern: /^[一-龥A-Za-z0-9][一-龥A-Za-z0-9\-_/.]{0,29}$/,
      message:
        '支持中文、大小写字母、日文、数字、短划线、下划线、斜杠和小数点，必须以中文、英文或数字开头，不超过 30 个字符',
      trigger: 'blur',
    },
  ],
  type: [{ required: true, message: '功能类型不能为空', trigger: 'blur' }],
  identifier: [
    { required: true, message: '标识符不能为空', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z][a-zA-Z0-9_]{0,31}$/,
      message: '支持大小写字母、数字和下划线，必须以字母开头，不超过 32 个字符',
      trigger: 'blur',
    },
    {
      validator: (_rule: any, value: string) => {
        const reservedKeywords = [
          'set',
          'get',
          'post',
          'property',
          'event',
          'time',
          'value',
        ];
        if (reservedKeywords.includes(value)) {
          return Promise.reject(
            new Error(
              'set, get, post, property, event, time, value 是系统保留字段，不能用于标识符定义',
            ),
          );
        }
        if (/^\d+$/.test(value)) {
          return Promise.reject(new Error('标识符不能是纯数字'));
        }
        return Promise.resolve();
      },
      trigger: 'blur',
    },
  ],
  childDataType: [{ required: true, message: '元素类型不能为空' }],
  size: [
    {
      required: true,
      validator: buildRequiredNumberValidator('元素个数'),
      trigger: 'blur',
    },
  ],
  length: [
    {
      required: true,
      validator: buildRequiredNumberValidator('文本长度'),
      trigger: 'blur',
    },
  ],
  accessMode: [
    { required: true, message: '请选择读写类型', trigger: 'change' },
  ],
  callType: [{ required: true, message: '请选择调用方式', trigger: 'change' }],
  eventType: [{ required: true, message: '请选择事件类型', trigger: 'change' }],
}; // IoT 物模型表单校验规则

export const validateBoolName = buildIdentifierLikeNameValidator('布尔值名称'); // 校验布尔值名称

/** 查询产品物模型分页 */
export function getThingModelPage(params: IotThingModelPageReqVO) {
  return requestClient.get<PageResult<IotThingModelRespVO>>(
    '/iot/thing-model/page',
    { params },
  );
}

/** 查询产品物模型 */
export function getThingModel(id: number) {
  return requestClient.get<IotThingModelRespVO>(
    `/iot/thing-model/get?id=${id}`,
  );
}

/** 查询产品物模型列表 */
export function getThingModelList(params: IotThingModelListReqVO) {
  return requestClient.get<IotThingModelRespVO[]>('/iot/thing-model/list', {
    params,
  });
}

/** 新增产品物模型 */
export function createThingModel(data: IotThingModelSaveReqVO) {
  return requestClient.post<number>('/iot/thing-model/create', data);
}

/** 更新产品物模型 */
export function updateThingModel(data: IotThingModelSaveReqVO) {
  return requestClient.put<boolean>('/iot/thing-model/update', data);
}

/** 删除产品物模型 */
export function deleteThingModel(id: number) {
  return requestClient.delete<boolean>(`/iot/thing-model/delete?id=${id}`);
}

/** 查询产品物模型 TSL */
export function getThingModelTSLByProductId(productId: number) {
  return requestClient.get<IotThingModelTSLRespVO | null>(
    '/iot/thing-model/get-tsl',
    {
      params: { productId },
    },
  );
}
