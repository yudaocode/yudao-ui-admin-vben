import { requestClient } from '#/api/request';

/** MES 编码生成 Request VO */
export interface MesMdAutoCodeGenerateReqVO {
  ruleCode: string; // 规则编码
  inputChar?: string; // 输入字符
}

/** 生成 MES 编码 */
export function generateAutoCode(ruleCode: string, inputChar?: string) {
  return requestClient.post<string>('/mes/md/auto-code-record/generate', {
    inputChar,
    ruleCode,
  });
}
