import { requestClient } from '#/api/request';

/** 数据统计的员工客户分析 Request VO */
export interface CrmStatisticsCustomerReqVO {
  deptId?: number; // 部门 id
  userId?: number; // 负责人用户 id
  userIds?: number[]; // 负责人用户 id 集合
  interval?: number; // 时间间隔类型，参见 DateIntervalEnum 枚举
  times?: string[]; // 时间范围
}

/** 数据统计的员工客户分析（按用户）基类 Response VO */
export interface CrmStatisticsCustomerByUserBaseRespVO {
  ownerUserId: number; // 负责人编号
  ownerUserName: string; // 负责人
}

/** 客户总量分析(按日期) VO */
export interface CrmStatisticsCustomerSummaryByDateRespVO {
  time: string; // 时间轴
  customerCreateCount: number; // 新建客户数
  customerDealCount: number; // 成交客户数
}

/** 客户总量分析(按用户) VO */
export interface CrmStatisticsCustomerSummaryByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  customerCreateCount: number; // 新建客户数
  customerDealCount: number; // 成交客户数
  contractPrice: number; // 合同总金额
  receivablePrice: number; // 回款金额
}

/** 跟进次数分析(按日期) VO */
export interface CrmStatisticsFollowUpSummaryByDateRespVO {
  time: string; // 时间轴
  followUpRecordCount: number; // 跟进次数
  followUpCustomerCount: number; // 跟进客户数
}

/** 跟进次数分析(按用户) VO */
export interface CrmStatisticsFollowUpSummaryByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  followUpRecordCount: number; // 跟进次数
  followUpCustomerCount: number; // 跟进客户数
}

/** 跟进次数分析(按类型) VO */
export interface CrmStatisticsFollowUpSummaryByTypeRespVO {
  followUpType: number; // 跟进类型
  followUpRecordCount: number; // 跟进次数
}

/** 客户转化率分析 VO */
export interface CrmStatisticsCustomerContractSummaryRespVO {
  customerName: string; // 客户名称
  contractName: string; // 合同名称
  totalPrice: number; // 合同总金额
  receivablePrice: number; // 回款金额
  industryId: number; // 客户行业编号
  source: number; // 客户来源编号
  ownerUserId: number; // 负责人编号
  ownerUserName: string; // 负责人
  creator: string; // 创建人编号
  creatorUserName: string; // 创建人
  createTime: Date; // 创建时间
  orderDate: Date; // 下单日期
}

/** 公海客户分析(按日期) VO */
export interface CrmStatisticsPoolSummaryByDateRespVO {
  time: string; // 时间轴
  customerPutCount: number; // 进入公海客户数
  customerTakeCount: number; // 公海领取客户数
}

/** 公海客户分析(按用户) VO */
export interface CrmStatisticsPoolSummaryByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  customerPutCount: number; // 进入公海客户数
  customerTakeCount: number; // 公海领取客户数
}

/** 客户成交周期分析(按日期) VO */
export interface CrmStatisticsCustomerDealCycleByDateRespVO {
  time: string; // 时间轴
  customerDealCycle: number; // 成交周期
}

/** 成交周期分析(按用户) VO */
export interface CrmStatisticsCustomerDealCycleByUserRespVO extends CrmStatisticsCustomerByUserBaseRespVO {
  customerDealCycle: number; // 成交周期
  customerDealCount: number; // 成交客户数
}

/** 客户成交周期分析(按区域) VO */
export interface CrmStatisticsCustomerDealCycleByAreaRespVO {
  areaName: string; // 省份名称
  customerDealCycle: number; // 成交周期
  customerDealCount: number; // 成交客户数
}

/** 客户成交周期分析(按产品) VO */
export interface CrmStatisticsCustomerDealCycleByProductRespVO {
  productName: string; // 产品名称
  customerDealCycle: number; // 成交周期
  customerDealCount: number; // 成交客户数
}

/** 按页签加载客户统计的表格数据 */
export function getDatas(activeTabName: any, params: any) {
  switch (activeTabName) {
    case 'conversionStat': {
      return getContractSummary(params);
    }
    case 'customerSummary': {
      return getCustomerSummaryByUser(params);
    }
    case 'dealCycleByArea': {
      return getCustomerDealCycleByArea(params);
    }
    case 'dealCycleByProduct': {
      return getCustomerDealCycleByProduct(params);
    }
    case 'dealCycleByUser': {
      return getCustomerDealCycleByUser(params);
    }
    case 'followUpSummary': {
      return getFollowUpSummaryByUser(params);
    }
    case 'followUpType': {
      return getFollowUpSummaryByType(params);
    }
    case 'poolSummary': {
      return getPoolSummaryByUser(params);
    }
    default: {
      return [];
    }
  }
}

/** 按页签加载客户统计的图表数据 */
export function getChartDatas(activeTabName: any, params: any) {
  switch (activeTabName) {
    case 'conversionStat': {
      return getCustomerSummaryByDate(params);
    }
    case 'customerSummary': {
      return getCustomerSummaryByDate(params);
    }
    case 'dealCycleByArea': {
      return getCustomerDealCycleByArea(params);
    }
    case 'dealCycleByProduct': {
      return getCustomerDealCycleByProduct(params);
    }
    case 'dealCycleByUser': {
      return getCustomerDealCycleByUser(params);
    }
    case 'followUpSummary': {
      return getFollowUpSummaryByDate(params);
    }
    case 'followUpType': {
      return getFollowUpSummaryByType(params);
    }
    case 'poolSummary': {
      return getPoolSummaryByDate(params);
    }
    default: {
      return [];
    }
  }
}

/** 查询客户总量分析（按日期） */
export function getCustomerSummaryByDate(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsCustomerSummaryByDateRespVO[]>(
    '/crm/statistics-customer/get-customer-summary-by-date',
    { params },
  );
}

/** 查询客户总量分析（按用户） */
export function getCustomerSummaryByUser(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsCustomerSummaryByUserRespVO[]>(
    '/crm/statistics-customer/get-customer-summary-by-user',
    { params },
  );
}

/** 查询客户跟进次数分析（按日期） */
export function getFollowUpSummaryByDate(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsFollowUpSummaryByDateRespVO[]>(
    '/crm/statistics-customer/get-follow-up-summary-by-date',
    { params },
  );
}

/** 查询客户跟进次数分析（按用户） */
export function getFollowUpSummaryByUser(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsFollowUpSummaryByUserRespVO[]>(
    '/crm/statistics-customer/get-follow-up-summary-by-user',
    { params },
  );
}

/** 查询客户跟进次数分析（按类型） */
export function getFollowUpSummaryByType(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsFollowUpSummaryByTypeRespVO[]>(
    '/crm/statistics-customer/get-follow-up-summary-by-type',
    { params },
  );
}

/** 查询客户的首次合同、回款信息列表 */
export function getContractSummary(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsCustomerContractSummaryRespVO[]>(
    '/crm/statistics-customer/get-contract-summary',
    { params },
  );
}

/** 查询公海客户分析（按日期） */
export function getPoolSummaryByDate(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsPoolSummaryByDateRespVO[]>(
    '/crm/statistics-customer/get-pool-summary-by-date',
    { params },
  );
}

/** 查询公海客户分析（按用户） */
export function getPoolSummaryByUser(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsPoolSummaryByUserRespVO[]>(
    '/crm/statistics-customer/get-pool-summary-by-user',
    { params },
  );
}

/** 查询客户成交周期（按日期） */
export function getCustomerDealCycleByDate(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsCustomerDealCycleByDateRespVO[]>(
    '/crm/statistics-customer/get-customer-deal-cycle-by-date',
    { params },
  );
}

/** 查询客户成交周期（按用户） */
export function getCustomerDealCycleByUser(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsCustomerDealCycleByUserRespVO[]>(
    '/crm/statistics-customer/get-customer-deal-cycle-by-user',
    { params },
  );
}

/** 查询客户成交周期（按区域） */
export function getCustomerDealCycleByArea(params: CrmStatisticsCustomerReqVO) {
  return requestClient.get<CrmStatisticsCustomerDealCycleByAreaRespVO[]>(
    '/crm/statistics-customer/get-customer-deal-cycle-by-area',
    { params },
  );
}

/** 查询客户成交周期（按产品） */
export function getCustomerDealCycleByProduct(
  params: CrmStatisticsCustomerReqVO,
) {
  return requestClient.get<CrmStatisticsCustomerDealCycleByProductRespVO[]>(
    '/crm/statistics-customer/get-customer-deal-cycle-by-product',
    { params },
  );
}
