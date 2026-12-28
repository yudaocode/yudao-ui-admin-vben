/** 二维码 logo 配置 */
export interface QrcodeLogo {
  src?: string; // logo 地址
  logoSize?: number; // logo 边长占二维码边长的比例，默认 0.15
  bgColor?: string; // logo 底色，默认 #ffffff
  borderSize?: number; // 底色比 logo 多出的边长比例，默认 0.05
  crossOrigin?: string; // 图片跨域设置，默认 anonymous
  borderRadius?: number; // 底色圆角（px），默认 8
  logoRadius?: number; // logo 圆角（px），默认 0；非 0 时按圆角裁切
}
