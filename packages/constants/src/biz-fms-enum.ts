/** 科目类型 */
export const FMS_SUBJECT_TYPE = {
  ASSET: 1,
  LIABILITY: 2,
  EQUITY: 3,
  COST: 4,
  PROFIT_LOSS: 5,
  COMMON: 6,
} as const;

export const FMS_SUBJECT_PARENT_ID_ROOT = 0; // 根科目编号

/** 借贷方向 */
export const FMS_DEBIT_CREDIT_DIRECTION = {
  DEBIT: 1,
  CREDIT: 2,
} as const;

/** 科目状态 */
export const FMS_SUBJECT_STATUS = {
  ENABLED: 0,
  DISABLED: 1,
} as const;

export const FMS_ACCOUNTING_STANDARD_OPTIONS = [
  { label: '小企业会计准则（2013 年颁）', value: 1 },
] as const; // 会计制度选项

/** 币别编码 */
export const FMS_CURRENCY_CODE = {
  RMB: 'RMB',
} as const;

export const FMS_CURRENCY_OPTIONS = [
  { label: '人民币（RMB）', value: FMS_CURRENCY_CODE.RMB },
] as const; // 币别选项

/** 账簿余额方向模式 */
export const FMS_LEDGER_BALANCE_MODE = {
  SAME_AS_SUBJECT: 1,
  OPPOSITE_TO_SUBJECT: 2,
} as const;

export const FMS_LEDGER_BALANCE_MODE_OPTIONS = [
  { label: '与科目方向相同', value: FMS_LEDGER_BALANCE_MODE.SAME_AS_SUBJECT },
  {
    label: '与科目方向相反',
    value: FMS_LEDGER_BALANCE_MODE.OPPOSITE_TO_SUBJECT,
  },
] as const; // 账簿余额方向模式选项

/** 科目余额表节点类型 */
export const FMS_SUBJECT_BALANCE_NODE_TYPE = {
  SUBJECT: 1,
  AUXILIARY_COMBINATION: 2,
} as const;

export const FMS_DEFAULT_SUBJECT_LEVEL = 4; // 科目层级与编码规则默认值
export const FMS_DEFAULT_SUBJECT_CODE_RULE = '4-2-2-2';
export const FMS_SUBJECT_LEVEL_MIN = 1;
export const FMS_SUBJECT_LEVEL_MAX = 8;
export const FMS_SUBJECT_CODE_LENGTH_MIN = 2;
export const FMS_SUBJECT_CODE_LENGTH_MAX = 5;

/** 辅助核算类别 */
export const FMS_AUXILIARY_TYPE = {
  CUSTOMER: 1,
  SUPPLIER: 2,
  EMPLOYEE: 3,
  PROJECT: 4,
  DEPARTMENT: 5,
  INVENTORY: 6,
  CUSTOM: 7,
} as const;

/** 凭证状态 */
export const FMS_VOUCHER_STATUS = {
  PENDING_REVIEW: 0,
  APPROVED: 1,
} as const;

export const FMS_VOUCHER_ATTACHMENT_FILE_TYPES: string[] = [
  'jpg',
  'jpeg',
  'png',
  'bmp',
]; // 凭证附件允许上传的文件类型

/** 凭证整理方式 */
export const FMS_VOUCHER_TIDY_TYPE = {
  FILL_GAPS: 1,
  REORDER_BY_TIME: 2,
} as const;

/** 报表公式取数规则 */
export const FMS_FORMULA_RULE = {
  BALANCE: 0,
  DEBIT_BALANCE: 1,
  CREDIT_BALANCE: 2,
  SUBJECT_DEBIT_BALANCE: 3,
  SUBJECT_CREDIT_BALANCE: 4,
  DEBIT_AMOUNT: 5,
  CREDIT_AMOUNT: 6,
  PROFIT_LOSS_AMOUNT: 7,
} as const;

/** 期末结账类型 */
export const FMS_CLOSING_TYPE = {
  REGULAR: 1,
  PROFIT_LOSS: 2,
  UNPAID_VAT: 3,
  LOCAL_TAX: 4,
  INCOME_TAX: 5,
} as const;

/** 结账模板分类 */
export const FMS_CLOSING_TEMPLATE_CATEGORY = {
  DAILY_EXPENSE: 1,
  PURCHASE_SALE: 2,
  CURRENT_ACCOUNT: 3,
  TRANSFER_BUSINESS: 4,
} as const;

/** 结账取数时间类型 */
export const FMS_CLOSING_TIME_TYPE = {
  PERIOD_END: 1,
  PERIOD_BEGIN: 2,
  YEAR_BEGIN: 3,
} as const;

/** 结转损益凭证类型 */
export const FMS_CLOSING_VOUCHER_TYPE = {
  SEPARATE_GAIN_AND_LOSS: 1,
  COMBINED_GAIN_AND_LOSS: 2,
} as const;

/** 报表类型 */
export const FMS_REPORT_TYPE = {
  BALANCE_SHEET: 1,
  INCOME_STATEMENT: 2,
  CASH_FLOW_STATEMENT: 3,
} as const;

/** 首页财务指标取数报表类型 */
export const FMS_FINANCE_INDICATOR_TYPE = {
  BALANCE_SHEET: FMS_REPORT_TYPE.BALANCE_SHEET,
  INCOME_STATEMENT: FMS_REPORT_TYPE.INCOME_STATEMENT,
} as const;

/** FMS 账套用户权限级别枚举 */
export enum FmsAccountUserLevelEnum {
  OWNER = 1, // 主管
  READ = 2, // 查看者
  WRITE = 3, // 会计
}
