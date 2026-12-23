import type { InputProps, TextAreaProps } from 'ant-design-vue';

/** 上传结果状态枚举 */
export enum UploadResultStatus {
  DONE = 'done', // 上传完成
  ERROR = 'error', // 上传失败
  SUCCESS = 'success', // 上传成功
  UPLOADING = 'uploading', // 上传中
}

export type UploadListType = 'picture' | 'picture-card' | 'text';

/** 文件上传 FileUpload 的属性 */
export interface FileUploadProps {
  accept?: string[]; // 允许的类型：扩展名（pdf、.pdf）或 MIME（application/pdf），空数组不限制
  directory?: string; // 上传目录
  disabled?: boolean; // 是否禁用上传
  drag?: boolean; // 是否拖拽上传
  maxNumber?: number; // 文件数量上限，默认 1（绑定单个地址）；多文件时显式传入，非正数不限制
  maxSize?: number; // 单个文件大小上限（MB），等于上限放行，非正数不限制
  modelValue?: string | string[]; // 文件地址：单个地址、地址数组或逗号分隔的字符串
  returnText?: boolean; // 只读取文件内容并通过 returnText 事件返回，不上传
  returnTextType?: 'base64' | 'text'; // 文件内容的读取方式
  showDescription?: boolean; // 是否显示大小、格式说明
  showDownloadIcon?: boolean; // 是否显示下载按钮
  value?: string | string[]; // 同 modelValue，供 v-model:value 使用
}

/** 图片上传 ImageUpload 的属性 */
export interface ImageUploadProps {
  accept?: string[]; // 允许的图片类型：MIME（image/png）或扩展名（png），空数组按默认图片扩展名
  directory?: string; // 上传目录
  disabled?: boolean; // 是否禁用上传
  listType?: UploadListType; // 列表样式
  maxNumber?: number; // 最大图片数，仅多图生效，非正数不限制
  maxSize?: number; // 图片大小上限（MB），等于上限放行，非正数不限制
  modelValue?: string | string[]; // 单图为图片地址；多图为地址数组或逗号分隔的字符串
  multiple?: boolean; // 是否多图
  showDescription?: boolean; // 是否显示大小、格式说明
  value?: string | string[]; // 同 modelValue，供 v-model:value 使用
}

/** 输入框加文件读取 InputUpload 的属性：读取证书等小文件的内容填入输入框，不上传 */
export interface InputUploadProps {
  defaultValue?: number | string; // 默认内容
  fileUploadProps?: Pick<
    FileUploadProps,
    'accept' | 'maxSize' | 'returnTextType'
  >; // 读取文件的类型、大小（默认 2MB）与读取方式
  inputProps?: InputProps; // 单行输入框属性
  inputType?: 'input' | 'textarea'; // 输入框类型
  modelValue?: number | string; // 文件内容
  textareaProps?: TextAreaProps; // 文本域属性
}
