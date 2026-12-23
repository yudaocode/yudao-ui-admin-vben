/** 代码编辑器模式枚举 */
export enum MODE {
  HTML = 'htmlmixed', // HTML 混合内容
  JAVA = 'text/x-java', // Java 代码
  JS = 'javascript', // JavaScript 代码
  JSON = 'application/json', // JSON 数据
  SQL = 'text/x-sql', // SQL 语句
  TS = 'text/typescript', // TypeScript 代码
  VUE = 'vue', // Vue 单文件组件
  XML = 'application/xml', // XML 文档
}

export interface CodeEditorProps {
  mode?: string;
  value?: string; // 编辑的文本；JSON 模式也是文本，调用方校验通过后再解析成对象、数组
  readonly?: boolean;
  bordered?: boolean;
  autoFormat?: boolean; // JSON 模式下格式化外部传入的值；只调整空白，会改变内容（如大整数）时保留原文
}

/** JSON 模式的校验结果 */
export interface CodeEditorValidation {
  valid: boolean;
  message?: string; // JSON.parse 的实际错误信息
}
