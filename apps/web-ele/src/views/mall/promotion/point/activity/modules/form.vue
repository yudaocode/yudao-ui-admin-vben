<!-- 积分商城活动新增和编辑表单 -->
<script lang="ts" setup>
import type {
  ProductSkuRespVO,
  ProductSpuRespVO,
} from '#/api/mall/product/spu';
import type {
  PointActivityRespVO,
  PointActivitySaveReqVO,
  PointProductRespVO,
  PointProductSaveReqVO,
} from '#/api/mall/promotion/point';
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
  createPointActivity,
  getPointActivity,
  updatePointActivity,
} from '#/api/mall/promotion/point';
import { $t } from '#/locales';
import { SpuSkuSelect } from '#/views/mall/product/spu/components';
import { SpuAndSkuList } from '#/views/mall/promotion/components';
import { getPropertyList } from '#/views/mall/utils';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}积分商城活动`,
);
const formData = ref<PointActivityRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const spuSkuSelectRef = ref<InstanceType<typeof SpuSkuSelect>>(); // 商品和属性选择 Ref
const spuAndSkuListRef =
  ref<SpuAndSkuListExpose<Partial<PointProductSaveReqVO>>>(); // SPU 和 SKU 列表组件 Ref

const ruleConfig: RuleConfig[] = [
  {
    name: 'productConfig.stock',
    rule: (arg) => arg >= 1,
    message: '商品可兑换库存必须大于等于 1 ！！！',
  },
  {
    name: 'productConfig.point',
    rule: (arg) => arg >= 1,
    message: '商品所需兑换积分必须大于等于 1 ！！！',
  },
  {
    name: 'productConfig.count',
    rule: (arg) => arg >= 1,
    message: '商品可兑换次数必须大于等于 1 ！！！',
  },
]; // SKU 规则配置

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
  products?: PointProductRespVO[],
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
  // 为每个 SKU 配置积分商城相关的配置
  selectSkus?.forEach((sku) => {
    let config: Partial<PointProductSaveReqVO> = {
      skuId: sku.id!,
      stock: 0,
      price: 0,
      point: 0,
      count: 0,
    };
    // 如果是编辑模式，回填已有配置
    if (products !== undefined) {
      const product = products.find((item) => item.skuId === sku.id);
      if (product) {
        product.price = fenToYuan(product.price);
      }
      config = product || config;
    }
    // 动态添加 productConfig 属性到 SKU
    (
      sku as ProductSkuRespVO & {
        productConfig: Partial<PointProductSaveReqVO>;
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
  ]; // 构建 SPU 属性列表

  // 直接赋值，因为每次只选择一个 SPU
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
      // 获取积分商城商品配置（深拷贝避免直接修改原对象）
      const products: Partial<PointProductSaveReqVO>[] = cloneDeep(
        spuAndSkuListRef.value?.getSkuConfigs('productConfig') || [],
      );
      if (products.length === 0) {
        ElMessage.error('请选择积分商城商品');
        return;
      }
      // 价格需要转为分
      products.forEach((item) => {
        item.price = yuanToFen(item.price);
      });
      // 提交表单
      const data = (await formApi.getValues()) as PointActivitySaveReqVO;
      data.products = products as PointProductSaveReqVO[];
      await (formData.value?.id
        ? updatePointActivity(data)
        : createPointActivity(data));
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

    const data = modalApi.getData() as PointActivityRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const res = await getPointActivity(data.id);
      if (!res) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = res;
      await getSpuDetails(
        formData.value.spuId,
        formData.value.products?.map((sku) => sku.skuId),
        formData.value.products,
      );
      await formApi.setValues(formData.value);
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
            <ElButton
              v-if="!formData?.id"
              type="primary"
              @click="openSpuSelect"
            >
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
              <!-- 扩展列：积分商城特有配置 -->
              <template #default>
                <VxeColumn align="center" min-width="168" title="可兑换库存">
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
                <VxeColumn align="center" min-width="168" title="可兑换次数">
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.count"
                      :min="0"
                      class="w-full"
                      controls-position="right"
                    />
                  </template>
                </VxeColumn>
                <VxeColumn align="center" min-width="168" title="所需积分">
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.point"
                      :min="0"
                      class="w-full"
                      controls-position="right"
                    />
                  </template>
                </VxeColumn>
                <VxeColumn align="center" min-width="168" title="所需金额(元)">
                  <template #default="{ row: sku }">
                    <ElInputNumber
                      v-model="sku.productConfig.price"
                      :min="0"
                      :precision="2"
                      :step="0.1"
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

    <!-- 商品选择器弹窗 -->
    <SpuSkuSelect
      ref="spuSkuSelectRef"
      :is-select-sku="true"
      @select="handleSpuSelected"
    />
  </div>
</template>
