/** 二维码中间的 logo（同源 @/components/Qrcode 的 QrcodeLogo） */
export interface QrcodeLogo {
  bgColor?: string;
  borderRadius?: number;
  borderSize?: number;
  crossOrigin?: string;
  logoRadius?: number;
  logoSize?: number;
  src?: string;
}

export { default as Qrcode } from './Qrcode.vue';
