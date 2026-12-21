<script generic="T extends ProductSpuRespVO" lang="ts" setup>
import type { SpuProperty } from './type';

import type {
  ProductSpuRespVO,
  RuleConfig,
} from '#/views/mall/product/spu/components';

import { ref, watch } from 'vue';

import { confirm } from '@vben/common-ui';
import { formatFenToYuan, getNestedValue, isEmpty } from '@vben/utils';

import { ElButton, ElImage, ElMessage } from 'element-plus';

import { VxeColumn, VxeTable } from '#/adapter/vxe-table';
import { SkuList } from '#/views/mall/product/spu/components';

defineOptions({ name: 'PromotionSpuAndSkuList' });

const props = withDefaults(
  defineProps<{
    deletable?: boolean; // SPU 是否可删除
    ruleConfig: RuleConfig[];
    spuList: T[];
    spuPropertyListP: SpuProperty<T>[];
  }>(),
  {
    deletable: false,
  },
);

const emit = defineEmits<{
  (e: 'delete', spuId: number): void;
}>();

const spuData = ref<ProductSpuRespVO[]>([]); // spu 详情数据列表
const spuPropertyList = ref<SpuProperty<T>[]>([]); // spuId 对应的 sku 的属性列表
const expandRowKeys = ref<string[]>([]); // 控制展开行需要设置 row-key 属性才能使用，该属性为展开行的 keys 数组。

/** 校验全部商品的属性和 SKU 配置：直接遍历数据，折叠行和多商品都不漏校验 */
function validateSkus() {
  for (const item of spuPropertyList.value) {
    // 校验商品属性属性值是否为空，有一个为空都不给过
    if (
      item.propertyList?.some(
        (property) => !property.values || isEmpty(property.values),
      )
    ) {
      const warningInfo = '存在属性属性值为空，请先检查完善属性值后重试！！！';
      ElMessage.warning(warningInfo);
      throw new Error(warningInfo);
    }
    for (const sku of item.spuDetail.skus ?? []) {
      const failedRule = props.ruleConfig.find(
        (rule) => !rule.rule(getNestedValue(sku, rule.name)),
      );
      if (failedRule) {
        const warningInfo = `请检查商品各行相关属性配置，${failedRule.message}`;
        ElMessage.warning(warningInfo);
        throw new Error(warningInfo);
      }
    }
  }
}

/**
 * 获取所有 sku 活动配置
 *
 * @param extendedAttribute 在 sku 上扩展的属性，例：秒杀活动 sku 扩展属性 productConfig 请参考 seckillActivity.ts
 */
function getSkuConfigs(extendedAttribute: string) {
  validateSkus();
  const seckillProducts: unknown[] = [];
  spuPropertyList.value.forEach((item) => {
    item.spuDetail.skus?.forEach((sku) => {
      const extendedValue = (sku as Record<string, unknown>)[extendedAttribute];
      if (extendedValue) {
        seckillProducts.push(extendedValue);
      }
    });
  });
  return seckillProducts;
}

/** 多选时可以删除 SPU */
async function deleteSpu(spuId: number) {
  try {
    await confirm(`是否删除商品编号为${spuId}的数据？`);
  } catch {
    return;
  }
  const index = spuData.value.findIndex((item) => item.id === spuId);
  if (index !== -1) {
    spuData.value.splice(index, 1);
    emit('delete', spuId);
  }
}

watch(
  () => props.spuList,
  (data) => {
    if (!data) {
      return;
    }
    spuData.value = data as ProductSpuRespVO[];
  },
  {
    deep: true,
    immediate: true,
  },
);

watch(
  () => props.spuPropertyListP,
  (data) => {
    if (!data) {
      return;
    }
    spuPropertyList.value = data as SpuProperty<T>[];
    // 解决如果之前选择的是单规格 spu 的话后面选择多规格 sku 多规格属性信息不展示的问题。解决方法：让 SkuList 组件重新渲染（行折叠会干掉包含的组件展开时会重新加载）
    setTimeout(() => {
      expandRowKeys.value = data.map((item) => String(item.spuId));
    }, 200);
  },
  {
    deep: true,
    immediate: true,
  },
);

/** 供表单提交时使用 */
defineExpose({ getSkuConfigs });
</script>

<template>
  <VxeTable
    :data="spuData"
    :expand-row-keys="expandRowKeys"
    :row-config="{
      keyField: 'id',
    }"
  >
    <VxeColumn type="expand" width="30">
      <template #content="{ row }">
        <SkuList
          :is-activity-component="true"
          :prop-form-data="
            spuPropertyList.find((item) => item.spuId === row.id)?.spuDetail
          "
          :property-list="
            spuPropertyList.find((item) => item.spuId === row.id)?.propertyList
          "
          :rule-config="ruleConfig"
        >
          <template #extension>
            <slot></slot>
          </template>
        </SkuList>
      </template>
    </VxeColumn>
    <VxeColumn field="id" align="center" title="商品编号" min-width="30" />
    <VxeColumn title="商品图" min-width="80">
      <template #default="{ row }">
        <ElImage
          v-if="row.picUrl"
          :src="row.picUrl"
          class="h-[30px] w-[30px] cursor-pointer"
          :preview-src-list="[row.picUrl]"
          :preview-teleported="true"
          :z-index="3000"
          fit="cover"
        />
      </template>
    </VxeColumn>
    <VxeColumn
      field="name"
      title="商品名称"
      min-width="300"
      show-overflow="tooltip"
    />
    <VxeColumn align="center" title="商品售价" min-width="90">
      <template #default="{ row }">
        {{ formatFenToYuan(row.price) }}
      </template>
    </VxeColumn>
    <VxeColumn field="salesCount" align="center" title="销量" min-width="90" />
    <VxeColumn field="stock" align="center" title="库存" min-width="90" />
    <VxeColumn
      v-if="spuData.length > 1 && deletable"
      align="center"
      title="操作"
      min-width="90"
    >
      <template #default="{ row }">
        <ElButton type="danger" link @click="deleteSpu(row.id)">删除</ElButton>
      </template>
    </VxeColumn>
  </VxeTable>
</template>
