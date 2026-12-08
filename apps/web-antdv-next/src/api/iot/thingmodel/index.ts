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
  type?: number; // 功能类型
}

/** IoT 产品物模型列表 Request VO */
export interface IotThingModelListReqVO {
  productId: number; // 产品编号
  identifier?: string; // 功能标识
  name?: string; // 功能名称
  type?: number; // 功能类型
}

/** IoT 产品物模型新增/修改 Request VO */
export interface IotThingModelSaveReqVO {
  id?: number; // 编号
  productId: number; // 产品ID
  productKey: string; // 产品标识
  identifier: string; // 功能标识
  name: string; // 功能名称
  description?: string; // 功能描述
  type: number; // 功能类型，参见 IoTThingModelTypeEnum 枚举类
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
  type?: number; // 功能类型，参见 IoTThingModelTypeEnum 枚举类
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
  identifier?: string;
  name?: string;
  accessMode?: string;
  required?: boolean;
  dataType?: string;
  description?: string;
  dataSpecs?: ThingModelDataSpecs;
  dataSpecsList?: ThingModelPropertyDataSpecs[];
}

/** IoT 物模型服务 */
export interface ThingModelService {
  identifier?: string;
  name?: string;
  required?: boolean;
  callType?: string;
  description?: string;
  inputParams?: ThingModelParam[];
  outputParams?: ThingModelParam[];
  method?: string;
}

/** IoT 物模型事件 */
export interface ThingModelEvent {
  identifier?: string;
  name?: string;
  required?: boolean;
  type?: string;
  dataType?: string;
  description?: string;
  outputParams?: ThingModelParam[];
  method?: string;
}

/** IoT 物模型参数 */
export interface ThingModelParam {
  identifier?: string;
  name?: string;
  direction?: string;
  paraOrder?: number;
  dataType?: string;
  dataSpecs?: ThingModelDataSpecs;
  dataSpecsList?: ThingModelPropertyDataSpecs[];
}

/** IoT 物模型数据定义 */
export interface ThingModelDataSpecs {
  accessMode?: string;
  childDataType?: string;
  dataSpecs?: ThingModelDataSpecs;
  dataSpecsList?: ThingModelPropertyDataSpecs[];
  dataType?: string;
  defaultValue?: string;
  description?: string;
  identifier?: string;
  length?: number | string;
  min?: number | string;
  max?: number | string;
  name?: string;
  precise?: string;
  required?: boolean;
  size?: number | string;
  step?: number | string;
  unit?: string;
  unitName?: string;
  value?: number | string;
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

/** IoT 物模型表单校验规则 */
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
};

/** 校验布尔值名称 */
export const validateBoolName = buildIdentifierLikeNameValidator('布尔值名称');

/** 查询产品物模型分页 */
export function getThingModelPage(params: IotThingModelPageReqVO) {
  return requestClient.get<PageResult<IotThingModelRespVO>>(
    '/iot/thing-model/page',
    { params },
  );
}

/** 查询产品物模型详情 */
export function getThingModel(id: number) {
  return requestClient.get<IotThingModelRespVO>(
    `/iot/thing-model/get?id=${id}`,
  );
}

/** 获得产品物模型列表 */
export function getThingModelList(params: IotThingModelListReqVO) {
  return requestClient.get<IotThingModelRespVO[]>('/iot/thing-model/list', {
    params,
  });
}

/** 新增产品物模型 */
export function createThingModel(data: IotThingModelSaveReqVO) {
  return requestClient.post<number>('/iot/thing-model/create', data);
}

/** 修改产品物模型 */
export function updateThingModel(data: IotThingModelSaveReqVO) {
  return requestClient.put<boolean>('/iot/thing-model/update', data);
}

/** 删除产品物模型 */
export function deleteThingModel(id: number) {
  return requestClient.delete<boolean>(`/iot/thing-model/delete?id=${id}`);
}

/** 获得产品物模型 TSL */
export function getThingModelTSLByProductId(productId: number) {
  return requestClient.get<IotThingModelTSLRespVO>('/iot/thing-model/get-tsl', {
    params: { productId },
  });
}
