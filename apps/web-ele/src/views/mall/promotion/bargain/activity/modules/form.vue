<!-- 砍价活动新增和编辑表单 -->
<script lang="ts" setup>
import type {
  ProductSkuRespVO,
  ProductSpuRespVO,
} from '#/api/mall/product/spu';
import type {
  BargainActivityRespVO,
  BargainActivitySaveReqVO,
} from '#/api/mall/promotion/bargain/bargain-activity';
import type { RuleConfig } from '#/views/mall/product/spu/components';
import type {
  SpuAndSkuListExpose,
  SpuProperty,
} from '#/views/mall/promotion/components';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { cloneDeep, fenToYuan, yuanToFen } from '@vben/utils';

import { ElButton, ElInputNumber, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { VxeColumn } from '#/adapter/vxe-table';
import { getSpuDetail } from '#/api/mall/product/spu';
import {
  createBargainActivity,
  getBargainActivity,
  updateBargainActivity,
} from '#/api/mall/promotion/bargain/bargain-activity';
import { $t } from '#/locales';
import { SpuSkuSelect } from '#/views/mall/product/spu/components';
import { SpuAndSkuList } from '#/views/mall/promotion/components';
import { getPropertyList } from '#/views/mall/utils';

import { useFormSchema } from '../data';

/** 砍价商品配置：按 SKU 编辑时金额为元，提交前转分并展开到砍价活动 */
interface BargainProduct {
  spuId: number; // 商品 SPU 编号
  skuId: number; // 商品 SKU 编号
  bargainFirstPrice: number; // 砍价起始价格
  bargainMinPrice: number; // 砍价底价
  stock: number; // 活动库存
}

defineOptions({ name: 'PromotionBargainActivityForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}砍价活动`);
const formData = ref<BargainActivityRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const spuSkuSelectRef = ref<InstanceType<typeof SpuSkuSelect>>(); // 商品和属性选择 Ref
const spuAndSkuListRef = ref<SpuAndSkuListExpose<BargainProduct>>(); // SPU 和 SKU 列表组件 Ref

const ruleConfig: RuleConfig[] = [
  {
    name: 'productConfig.bargainFirstPrice',
    rule: (arg) => arg > 0,
    message: '商品砍价起始价格必须大于 0 ！！！',
  },
  {
    name: 'productConfig.bargainMinPrice',
    rule: (arg) => arg >= 0,
    message: '商品砍价底价不能小于 0 ！！！',
  },
  {
    name: 'productConfig.stock',
    rule: (arg) => arg >= 1,
    message: '商品活动库存必须大于等于 1 ！！！',
  },
];

const spuList = ref<ProductSpuRespVO[]>([]); // 选择的 SPU 列表
const spuPropertyList = ref<SpuProperty<ProductSpuRespVO>[]>([]); // SPU 属性列表

/** 打开商品选择器 */
function openSpuSelect() {
  spuSkuSelectRef.value?.open();
}

/** 选择商品后的回调 */
async function handleSpuSelected(spuId: number, skuIds?: number[]) {
  await formApi.setFieldValue('spuId', spuId);
  await getSpuDetails(spuId, skuIds);
}

/** 加载商品详情 */
async function getSpuDetails(
  spuId: number,
  skuIds?: number[],
  products?: BargainProduct[],
) {
  const res = await getSpuDetail(spuId);
  if (!res) {
    return;
  }

  spuList.value = [];

  // 筛选指定的 SKU（砍价活动只选择一个 SKU）
  const selectSkus =
    skuIds === undefined
      ? res.skus
      : res.skus?.filter((sku) => skuIds.includes(sku.id!));

  // 为每个 SKU 配置砍价活动相关的配置
  selectSkus?.forEach((sku) => {
    let config: BargainProduct = {
      spuId: res.id!,
      skuId: sku.id!,
      bargainFirstPrice: 1,
      bargainMinPrice: 1,
      stock: 1,
    };
    // 如果是编辑模式，回填已有配置
    if (products !== undefined) {
      const product = products.find((item) => item.skuId === sku.id);
      if (product) {
        // 分转元
        product.bargainFirstPrice = fenToYuan(product.bargainFirstPrice);
        product.bargainMinPrice = fenToYuan(product.bargainMinPrice);
      }
      config = product || config;
    }
    // 动态添加 productConfig 属性到 SKU
    (
      sku as ProductSkuRespVO & {
        productConfig: BargainProduct;
      }
    ).productConfig = config;
  });
  res.skus = selectSkus;

  const spuProperties: SpuProperty<ProductSpuRespVO>[] = [
    {
      spuId: res.id!,
      spuDetail: res,
      propertyList: getPropertyList(res),
    },
  ];

  // 直接赋值，因为砍价活动只选择一个 SPU
  spuList.value = [res];
  spuPropertyList.value = spuProperties;
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 获取砍价商品配置（深拷贝避免直接修改原对象）
      const products: BargainProduct[] = cloneDeep(
        spuAndSkuListRef.value?.getSkuConfigs('productConfig') || [],
      );
      if (products.length === 0) {
        ElMessage.error('请选择砍价商品');
        return;
      }
      // 价格需要转为分
      products.forEach((item) => {
        item.bargainFirstPrice = yuanToFen(item.bargainFirstPrice);
        item.bargainMinPrice = yuanToFen(item.bargainMinPrice);
      });

      // 提交表单
      const values = await formApi.getValues();
      const data = {
        ...values,
        // 用户每次砍价金额元转分
        randomMinPrice:
          values.randomMinPrice !== null && values.randomMinPrice !== undefined
            ? yuanToFen(values.randomMinPrice)
            : undefined,
        randomMaxPrice:
          values.randomMaxPrice !== null && values.randomMaxPrice !== undefined
            ? yuanToFen(values.randomMaxPrice)
            : undefined,
        // 合并砍价商品配置（砍价活动只有一个商品）
        ...products[0],
      } as BargainActivitySaveReqVO;

      await (formData.value?.id
        ? updateBargainActivity(data)
        : createBargainActivity(data));
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      spuList.value = [];
      spuPropertyList.value = [];
      return;
    }

    const data = modalApi.getData() as BargainActivityRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getBargainActivity(data.id);
      // 对齐活动商品处理结构
      await getSpuDetails(
        formData.value.spuId!,
        [formData.value.skuId],
        [
          {
            spuId: formData.value.spuId,
            skuId: formData.value.skuId,
            bargainFirstPrice: formData.value.bargainFirstPrice, // 砍价起始价格，单位分
            bargainMinPrice: formData.value.bargainMinPrice, // 砍价底价
            stock: formData.value.stock, // 活动库存
          },
        ],
      );
      // 设置表单值时，价格字段从分转换为元
      await formApi.setValues({
        ...formData.value,
        randomMinPrice:
          formData.value.randomMinPrice !== null &&
          formData.value.randomMinPrice !== undefined
            ? fenToYuan(formData.value.randomMinPrice)
            : undefined,
        randomMaxPrice:
          formData.value.randomMaxPrice !== null &&
          formData.value.randomMaxPrice !== undefined
            ? fenToYuan(formData.value.randomMaxPrice)
            : undefined,
      });
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <div>
    <Modal :title="title" class="w-[70%]">
      <Form class="mx-4">
        <!-- 商品选择 -->
        <template #spuId>
          <div class="w-full">
            <ElButton type="primary" @click="openSpuSelect">
              选择商品
            </ElButton>

            <!-- SPU 和 SKU 列表展示 -->
            <SpuAndSkuList
              ref="spuAndSkuListRef"
              :rule-config="ruleConfig"
              :spu-list="spuList"
              :spu-property-list-p="spuPropertyList"
              class="mt-4"
            >
              <!-- 扩展列：砍价活动特有配置 -->
              <template #default>
                <VxeColumn
                  align="center"
                  min-width="168"
                  title="砍价起始价格(元)"
                >
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.bargainFirstPrice"
                      :min="0"
                      :precision="2"
                      :step="0.1"
                      class="w-full"
                      controls-position="right"
                    />
                  </template>
                </VxeColumn>
                <VxeColumn align="center" min-width="168" title="砍价底价(元)">
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.bargainMinPrice"
                      :min="0"
                      :precision="2"
                      :step="0.1"
                      class="w-full"
                      controls-position="right"
                    />
                  </template>
                </VxeColumn>
                <VxeColumn align="center" min-width="168" title="活动库存">
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.stock"
                      :max="sku.stock"
                      :min="0"
                      class="w-full"
                      controls-position="right"
                    />
                  </template>
                </VxeColumn>
              </template>
            </SpuAndSkuList>
          </div>
        </template>
      </Form>
    </Modal>

    <!-- 商品选择器弹窗（单选模式） -->
    <SpuSkuSelect
      ref="spuSkuSelectRef"
      :is-select-sku="true"
      :radio="true"
      @select="handleSpuSelected"
    />
  </div>
</template>
