/**
 * AjMonacoEditor 的模式（Monaco 语言 id）：JSON 借用 javascript 高亮并按 JSON.parse 校验；
 * MongoDB、Redis 的查询配置可能是 AJ 的宽松写法（单引号、键不带引号、${参数}），用 JAVASCRIPT 只做语法高亮、不校验
 */
export const AJ_MONACO_MODE = {
  SQL: 'sql', // SQL
  JSON: 'json', // JSON
  JAVASCRIPT: 'javascript', // JavaScript
  JAVA: 'java', // Java
  TEXT: 'plaintext', // 纯文本
} as const;

/** AjMonacoEditor 的属性（同 CodeEditor 的 value、mode、readonly、bordered） */
export interface AjMonacoEditorProps {
  mode?: string;
  value?: string; // 编辑的文本；JSON 模式也是文本，调用方校验通过后再解析成对象、数组
  readonly?: boolean;
  bordered?: boolean;
}

/** JSON 模式的校验结果 */
export interface AjMonacoEditorValidation {
  valid: boolean;
  message?: string; // JSON.parse 的实际错误信息
}
