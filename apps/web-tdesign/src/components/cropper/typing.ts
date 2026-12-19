import type { Cropper, CropperOptions } from 'cropperjs';
import type { ButtonProps } from 'tdesign-vue-next';

export interface apiFunParams {
  file: Blob;
  filename: string;
  name: string;
}

export interface CropendResult {
  imgBase64: string; // 裁剪图片的 PNG dataURL，coordinatesOnly 时为空串
  imgInfo: { height: number; width: number; x: number; y: number }; // 选区在原图上的坐标
}

export interface CropperProps {
  src?: string; // 待裁剪图片地址
  alt?: string;
  circled?: boolean; // 导出圆形图片
  realTimePreview?: boolean; // 选区或图片变化时实时导出
  coordinatesOnly?: boolean; // 只返回原图坐标、不生成裁剪图片；坐标按未旋转、未斜切的图片换算
  aspectRatio?: number; // 选区宽高比
  transformable?: boolean; // 图片可旋转、缩放、平移
  height?: number | string; // 裁剪区高度，数字按 px
  crossorigin?: '' | 'anonymous' | 'use-credentials'; // 跨域图片的 crossorigin 属性
  options?: CropperOptions; // cropperjs 2.x 构造参数（container、template）
}

export interface CropperAvatarProps {
  width?: number | string;
  value?: string;
  showBtn?: boolean;
  btnProps?: ButtonProps;
  btnText?: string;
  uploadApi?: (params: apiFunParams) => Promise<any>;
  size?: number;
}

export interface CropperModalProps {
  circled?: boolean;
  uploadApi?: (params: apiFunParams) => Promise<any>;
  src?: string;
  size?: number;
}

export type { Cropper as CropperType };
