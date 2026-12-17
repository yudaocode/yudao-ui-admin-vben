import type {
  ProductSkuRespVO,
  ProductSpuRespVO,
} from '#/api/mall/product/spu';

/** 商品属性及其值的树形结构（用于前端展示和操作） */
export interface PropertyAndValues {
  id: number;
  name: string;
  values?: PropertyAndValues[];
}

export interface RuleConfig {
  // 需要校验的字段
  // 例：name: 'name' 则表示校验 sku.name 的值
  // 例：name: 'productConfig.stock' 则表示校验 sku.productConfig.name 的值,此处 productConfig 表示我在 Sku 上扩展的属性
  name: string;
  // 校验规格为一个毁掉函数，其中 arg 为需要校验的字段的值。
  // 例：需要校验价格必须大于0.01
  // {
  //  name:'price',
  //  rule:(arg: number) => arg > 0.01
  // }
  rule: (arg: any) => boolean;
  // 校验不通过时的消息提示
  message: string;
}

export interface SpuProperty<T> {
  propertyList: PropertyAndValues[];
  spuDetail: T;
  spuId: number;
}

/** SpuAndSkuList 的引用类型：泛型组件不能用 InstanceType，P 为父组件写入 SKU 扩展属性的活动配置类型 */
export interface SpuAndSkuListExpose<P> {
  getSkuConfigs: (extendedAttribute: string) => P[]; // 校验并获取活动配置
}

/** SKU 编辑行：新增的行尚无编号 */
export type SkuRow = Omit<ProductSkuRespVO, 'id'> & { id?: number };

/** SkuList 的商品数据：商品表单（保存结构）与活动配置（详情结构）共用 */
export type SkuListSpu = Partial<Omit<ProductSpuRespVO, 'skus'>> & {
  skus?: SkuRow[];
};

// Re-export for use in generic constraint

export type { ProductSpuRespVO } from '#/api/mall/product/spu';
