import { requestClient } from '#/api/request';

/** CRM 排行榜统计 Request VO */
export interface CrmStatisticsRankReqVO {
  deptId?: number; // 部门 id
  userIds?: number[]; // 负责人用户 id 集合
  times?: string[]; // 时间范围
}

/** CRM 排行榜统计 Response VO */
export interface CrmStatisticsRankRespVO {
  ownerUserId: number; // 负责人编号
  nickname: string; // 姓名
  deptName: string; // 部门名称
  count: number; // 数量
}

export function getDatas(activeTabName: any, params: any) {
  switch (activeTabName) {
    case 'contactCountRank': {
      return getContactsCountRank(params);
    }
    case 'contractCountRank': {
      return getContractCountRank(params);
    }
    case 'contractPriceRank': {
      return getContractPriceRank(params);
    }
    case 'customerCountRank': {
      return getCustomerCountRank(params);
    }
    case 'followCountRank': {
      return getFollowCountRank(params);
    }
    case 'followCustomerCountRank': {
      return getFollowCustomerCountRank(params);
    }
    case 'productSalesRank': {
      return getProductSalesRank(params);
    }
    case 'receivablePriceRank': {
      return getReceivablePriceRank(params);
    }
    default: {
      return [];
    }
  }
}

/** 获得合同排行榜 */
export function getContractPriceRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-contract-price-rank',
    { params },
  );
}

/** 获得回款排行榜 */
export function getReceivablePriceRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-receivable-price-rank',
    { params },
  );
}

/** 签约合同排行 */
export function getContractCountRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-contract-count-rank',
    { params },
  );
}

/** 产品销量排行 */
export function getProductSalesRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-product-sales-rank',
    { params },
  );
}

/** 新增客户数排行 */
export function getCustomerCountRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-customer-count-rank',
    { params },
  );
}

/** 新增联系人数排行 */
export function getContactsCountRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-contacts-count-rank',
    { params },
  );
}

/** 跟进次数排行 */
export function getFollowCountRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-follow-count-rank',
    { params },
  );
}

/** 跟进客户数排行 */
export function getFollowCustomerCountRank(params: CrmStatisticsRankReqVO) {
  return requestClient.get<CrmStatisticsRankRespVO[]>(
    '/crm/statistics-rank/get-follow-customer-count-rank',
    { params },
  );
}
