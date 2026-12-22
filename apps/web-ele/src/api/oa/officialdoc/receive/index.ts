import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** OA 公文收文 */
export interface OaOfficialDocReceiveRespVO {
  id?: number; // 编号
  sendId?: number; // 来源发文编号
  sendDeptName?: string; // 发文部门
  issueTime?: Date; // 发文日期
  signerName?: string; // 签发人
  disclosureType?: number; // 公开类别，字典 oa_official_doc_public_category
  receiveType?: number; // 收文类型，字典 oa_official_doc_receive_type
  receiveTime?: Date; // 收文时间
  receiveDeptId?: number; // 收文部门编号
  handlerUserId?: number; // 主办人用户编号
  instruction?: string; // 领导批示
  result?: string; // 办理结果
  deadlineTime?: Date; // 办理期限
  summary?: string; // 内容摘要
  remark?: string; // 备注
  fileUrls?: string[]; // 附件地址列表
  no?: string; // 单据编号
  title?: string; // 公文标题
  documentNo?: string; // 来文字号
  secrecyLevel?: number; // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number; // 紧急程度，字典 oa_official_doc_urgency_level
  formalFileUrl?: string; // 正式公文地址
  receiveDeptName?: string; // 收文部门
  handlerName?: string; // 主办人
  status?: number; // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  handleStatus?: number; // 办理状态，字典 oa_official_doc_handle_status
  processInstanceId?: string; // 流程实例编号
  creator?: string; // 创建人编号，自动投递的收文签收前为空
  createTime?: Date; // 创建时间
}

/** 公文收文新增/修改 Request VO */
export interface OaOfficialDocReceiveSaveReqVO {
  id?: number; // 编号
  receiveType?: number; // 收文类型，参见 OaOfficialDocReceiveTypeEnum 枚举
  receiveTime?: Date; // 收文时间
  receiveDeptId?: number; // 收文部门编号
  handlerUserId?: number; // 主办人用户编号
  instruction?: string; // 领导批示
  result?: string; // 办理结果
  deadlineTime?: Date; // 办理期限
  summary?: string; // 内容摘要
  remark?: string; // 备注
  fileUrls?: string[]; // 附件地址列表
  title?: string; // 公文标题
  documentNo?: string; // 来文字号
  secrecyLevel?: number; // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number; // 紧急程度，字典 oa_official_doc_urgency_level
  formalFileUrl?: string; // 正式公文地址
}

/** 公文收文分页 Request VO */
export interface OaOfficialDocReceivePageReqVO extends PageParam {
  title?: string; // 公文标题
  documentNo?: string; // 来文字号
  status?: number; // 流程状态
}

/** 查询公文收文分页 */
export function getOfficialDocReceivePage(
  params: OaOfficialDocReceivePageReqVO,
) {
  return requestClient.get<PageResult<OaOfficialDocReceiveRespVO>>(
    '/oa/officialdoc-receive/page',
    { params },
  );
}

/** 查询公文收文 */
export function getOfficialDocReceive(id: number) {
  return requestClient.get<OaOfficialDocReceiveRespVO>(
    '/oa/officialdoc-receive/get',
    { params: { id } },
  );
}

/** 新增公文收文 */
export function createOfficialDocReceive(data: OaOfficialDocReceiveSaveReqVO) {
  return requestClient.post<number>('/oa/officialdoc-receive/create', data);
}

/** 更新公文收文 */
export function updateOfficialDocReceive(data: OaOfficialDocReceiveSaveReqVO) {
  return requestClient.put<boolean>('/oa/officialdoc-receive/update', data);
}

/** 删除公文收文 */
export function deleteOfficialDocReceive(id: number) {
  return requestClient.delete<boolean>('/oa/officialdoc-receive/delete', {
    params: { id },
  });
}

/** 提交公文收文 */
export function submitOfficialDocReceive(id: number) {
  return requestClient.post<boolean>('/oa/officialdoc-receive/submit', null, {
    params: { id },
  });
}

/** 撤销公文收文 */
export function cancelOfficialDocReceive(id: number) {
  return requestClient.put<boolean>('/oa/officialdoc-receive/cancel', null, {
    params: { id },
  });
}

/** 签收公文收文 */
export function claimOfficialDocReceive(id: number) {
  return requestClient.put<boolean>('/oa/officialdoc-receive/claim', null, {
    params: { id },
  });
}
