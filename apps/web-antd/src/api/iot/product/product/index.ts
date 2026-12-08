import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** IoT 产品分页 Request VO */
export interface IotProductPageReqVO extends PageParam {
  name?: string; // 产品名称
  productKey?: string; // 产品标识
}

/** IoT 产品新增/修改 Request VO */
export interface IotProductSaveReqVO {
  id?: number; // 产品编号
  name: string; // 产品名称
  productKey?: string; // 产品 Key
  categoryId?: number; // 产品分类编号
  icon?: string; // 产品图标
  picUrl?: string; // 产品图片
  description?: string; // 产品描述
  deviceType?: number; // 设备类型
  netType?: number; // 联网方式
  protocolType?: string; // 协议类型
  serializeType?: string; // 序列化类型
  registerEnabled?: boolean; // 是否开启动态注册
}

/** IoT 产品 Response VO */
export interface IotProductRespVO {
  id?: number; // 产品编号
  name: string; // 产品名称
  productKey?: string; // 产品标识
  productSecret?: string; // 产品密钥
  registerEnabled?: boolean; // 是否开启动态注册
  categoryId?: number; // 产品分类编号
  categoryName?: string; // 产品分类名称
  icon?: string; // 产品图标
  picUrl?: string; // 产品图片
  description?: string; // 产品描述
  status?: number; // 产品状态
  deviceType?: number; // 设备类型
  netType?: number; // 联网方式
  protocolType?: string; // 协议类型
  serializeType?: string; // 序列化类型
  scriptContent?: null | string; // 数据解析脚本（JS ES5）
  scriptEnabled?: boolean | null; // 是否启用数据解析脚本
  createTime?: Date; // 创建时间
  deviceCount?: number; // 设备数量（前端扩展：详情页通过 getDeviceCount 回填，后端 VO 不返回）
}

/** IoT 产品数据解析脚本更新 Request VO（只提交需要修改的字段） */
export interface IotProductScriptUpdateReqVO {
  id: number; // 产品编号
  scriptContent?: string; // 数据解析脚本（JS ES5）；空字符串表示清空，仅在停用时允许
  scriptEnabled?: boolean; // 是否启用数据解析脚本
}

/** IoT 产品数据解析脚本调试 Request VO */
export interface IotProductScriptDebugReqVO {
  id: number; // 产品编号
  scriptContent: string; // 数据解析脚本（JS ES5）
  direction: 'decode' | 'encode'; // 方向：decode 上行解码，encode 下行编码
  inputHex?: string; // 上行原始字节的 HEX（decode 时必填，允许空格）
  message?: {
    method: string;
    params?: any;
    requestId?: string;
  }; // 下行指令（encode 时必填）：{method, requestId?, params?}
}

/** IoT 产品数据解析脚本调试失败信息 */
export interface IotProductScriptDebugError {
  line?: number; // 出错行号
  message: string; // 错误信息
  type: 'ENCODE_EMPTY' | 'ERROR' | 'OUTPUT_INVALID' | 'REJECTED' | 'TIMEOUT'; // 类型
}

/** IoT 产品数据解析脚本调试 Response VO */
export interface IotProductScriptDebugRespVO {
  success: boolean; // 是否成功
  durationMs: number; // 执行耗时（毫秒）
  message?: null | {
    code?: number;
    data?: any;
    method: string;
    msg?: string;
    params?: any;
    requestId?: string;
  }; // decode：解析出的消息；为空表示没有业务消息（只记录原始消息）
  standard?: boolean; // encode：是否走标准 JSON 下发
  outputHex?: string; // encode：下行字节的 HEX
  error?: IotProductScriptDebugError; // 失败信息
}

/** IoT 协议类型枚举 */
export enum ProtocolTypeEnum {
  COAP = 'coap',
  EMQX = 'emqx',
  HTTP = 'http',
  MODBUS_TCP_CLIENT = 'modbus_tcp_client',
  MODBUS_TCP_SERVER = 'modbus_tcp_server',
  MQTT = 'mqtt',
  TCP = 'tcp',
  UDP = 'udp',
  WEBSOCKET = 'websocket',
}

/** IoT 序列化类型枚举 */
export enum SerializeTypeEnum {
  BINARY = 'binary',
  JSON = 'json',
}

/** 查询产品分页 */
export function getProductPage(params: IotProductPageReqVO) {
  return requestClient.get<PageResult<IotProductRespVO>>('/iot/product/page', {
    params,
  });
}

/** 查询产品详情 */
export function getProduct(id: number) {
  return requestClient.get<IotProductRespVO>(`/iot/product/get?id=${id}`);
}

/** 新增产品 */
export function createProduct(data: IotProductSaveReqVO) {
  return requestClient.post<number>('/iot/product/create', data);
}

/** 修改产品 */
export function updateProduct(data: IotProductSaveReqVO) {
  return requestClient.put<boolean>('/iot/product/update', data);
}

/** 删除产品 */
export function deleteProduct(id: number) {
  return requestClient.delete<boolean>(`/iot/product/delete?id=${id}`);
}

/** 导出产品 Excel */
export function exportProduct(params: IotProductPageReqVO) {
  return requestClient.download('/iot/product/export-excel', { params });
}

/** 更新产品状态 */
export function updateProductStatus(id: number, status: number) {
  return requestClient.put<boolean>(
    `/iot/product/update-status?id=${id}&status=${status}`,
  );
}

/** 更新产品数据解析脚本（保存内容或启停） */
export function updateProductScript(data: IotProductScriptUpdateReqVO) {
  return requestClient.put<boolean>('/iot/product/update-script', data);
}

/** 调试产品数据解析脚本（执行当前编辑内容，不保存、不下发） */
export function debugProductScript(data: IotProductScriptDebugReqVO) {
  return requestClient.post<IotProductScriptDebugRespVO>(
    '/iot/product/debug-script',
    data,
  );
}

/** 查询产品精简列表 */
export function getSimpleProductList(deviceType?: number) {
  return requestClient.get<
    Pick<
      IotProductRespVO,
      'deviceType' | 'id' | 'name' | 'productKey' | 'status'
    >[]
  >('/iot/product/simple-list', {
    params: { deviceType },
  });
}

/** 根据 ProductKey 获取产品信息 */
export function getProductByKey(productKey: string) {
  return requestClient.get<IotProductRespVO>('/iot/product/get-by-key', {
    params: { productKey },
  });
}

/** 同步产品物模型 TDengine 超级表结构 */
export function syncProductPropertyTable(id: number) {
  return requestClient.post<boolean>(
    `/iot/product/sync-property-table?id=${id}`,
  );
}
