import type { PropertyAndValues } from '#/views/mall/product/spu/components';

export interface SpuProperty<T> {
  propertyList: PropertyAndValues[];
  spuDetail: T;
  spuId: number;
}

/** SpuAndSkuList 的引用类型：泛型组件不能用 InstanceType，P 为父组件写入 SKU 扩展属性的活动配置类型 */
export interface SpuAndSkuListExpose<P> {
  getSkuConfigs: (extendedAttribute: string) => P[]; // 校验并获取活动配置
}
