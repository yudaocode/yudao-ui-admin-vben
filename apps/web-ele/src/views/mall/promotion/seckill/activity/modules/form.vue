<!-- 秒杀活动新增和编辑表单 -->
<script lang="ts" setup>
import type {
  ProductSkuRespVO,
  ProductSpuRespVO,
} from '#/api/mall/product/spu';
import type {
  SeckillActivityDetailRespVO,
  SeckillActivityRespVO,
  SeckillActivitySaveReqVO,
  SeckillProductRespVO,
  SeckillProductSaveReqVO,
} from '#/api/mall/promotion/seckill/seckill-activity';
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
  createSeckillActivity,
  getSeckillActivity,
  updateSeckillActivity,
} from '#/api/mall/promotion/seckill/seckill-activity';
import { $t } from '#/locales';
import { SpuSkuSelect } from '#/views/mall/product/spu/components';
import { SpuAndSkuList } from '#/views/mall/promotion/components';
import { getPropertyList } from '#/views/mall/utils';

import { useFormSchema } from '../data';

defineOptions({ name: 'PromotionSeckillActivityForm' });

const emit = defineEmits<{ success: [] }>();

// 秒杀商品配置：后端 SeckillProductSaveReqVO，spuId 沿用原提交结构（后端不接收）
type SeckillProductConfig = SeckillProductSaveReqVO & { spuId?: number };

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}秒杀活动`);
const formData = ref<SeckillActivityDetailRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const spuSkuSelectRef = ref<InstanceType<typeof SpuSkuSelect>>(); // 商品和属性选择 Ref
const spuAndSkuListRef = ref<SpuAndSkuListExpose<SeckillProductConfig>>(); // SPU 和 SKU 列表组件 Ref

const ruleConfig: RuleConfig[] = [
  {
    name: 'productConfig.stock',
    rule: (arg) => arg >= 1,
    message: '商品秒杀库存必须大于等于 1 ！！！',
  },
  {
    name: 'productConfig.seckillPrice',
    rule: (arg) => arg >= 0.01,
    message: '商品秒杀价格必须大于等于 0.01 ！！！',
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
  products?: SeckillProductRespVO[],
) {
  const res = await getSpuDetail(spuId);
  if (!res) {
    return;
  }

  spuList.value = [];

  // 筛选指定的 SKU
  const selectSkus =
    skuIds === undefined
      ? res.skus
      : res.skus?.filter((sku) => skuIds.includes(sku.id!));

  // 为每个 SKU 配置秒杀活动相关的配置
  selectSkus?.forEach((sku) => {
    let config: SeckillProductConfig = {
      spuId: res.id!,
      skuId: sku.id!,
      stock: 0,
      seckillPrice: 0,
    };
    // 如果是编辑模式，回填已有配置
    if (products !== undefined) {
      const product = products.find((item) => item.skuId === sku.id);
      if (product) {
        // 分转元
        product.seckillPrice = fenToYuan(product.seckillPrice);
      }
      config = product || config;
    }
    // 动态添加 productConfig 属性到 SKU
    (
      sku as ProductSkuRespVO & {
        productConfig: SeckillProductConfig;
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

  // 直接赋值，因为秒杀活动只选择一个 SPU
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
      // 获取秒杀商品配置（深拷贝避免直接修改原对象）
      const products: SeckillProductConfig[] = cloneDeep(
        spuAndSkuListRef.value?.getSkuConfigs('productConfig') || [],
      );
      if (products.length === 0) {
        ElMessage.error('请选择秒杀商品');
        return;
      }
      // 价格需要转为分
      products.forEach((item) => {
        item.seckillPrice = yuanToFen(item.seckillPrice);
      });

      // 提交表单
      const values = await formApi.getValues();
      const data = {
        ...values,
        products,
      } as SeckillActivitySaveReqVO;

      await (formData.value?.id
        ? updateSeckillActivity(data)
        : createSeckillActivity(data));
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

    const data = modalApi.getData() as SeckillActivityRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getSeckillActivity(data.id);
      formData.value = detail;
      // 对齐活动商品处理结构
      await getSpuDetails(
        detail.spuId!,
        detail.products?.map((sku) => sku.skuId),
        detail.products,
      );
      // 设置表单值
      await formApi.setValues(detail);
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
              <!-- 扩展列：秒杀活动特有配置 -->
              <template #default>
                <VxeColumn align="center" min-width="168" title="秒杀库存">
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.stock"
                      :max="sku.stock"
                      :min="0"
                      class="w-full"
                    />
                  </template>
                </VxeColumn>
                <VxeColumn align="center" min-width="168" title="秒杀价格(元)">
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.seckillPrice"
                      :min="0"
                      :precision="2"
                      :step="0.1"
                      class="w-full"
                    />
                  </template>
                </VxeColumn>
              </template>
            </SpuAndSkuList>
          </div>
        </template>
      </Form>
    </Modal>

    <!-- 商品选择器弹窗 -->
    <SpuSkuSelect
      ref="spuSkuSelectRef"
      :is-select-sku="true"
      @select="handleSpuSelected"
    />
  </div>
</template>
