<!-- 产品详情页 -->
<script lang="ts" setup>
import type { IotProductRespVO } from '#/api/iot/product/product';

import { onMounted, provide, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IOT_PROVIDE_KEY } from '@vben/constants';
import { parseId } from '@vben/utils';

import { ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { getDeviceCount } from '#/api/iot/device/device';
import { getProduct } from '#/api/iot/product/product';
import IoTProductThingModel from '#/views/iot/thing-model/index.vue';

import ProductDetailsHeader from './modules/header.vue';
import ProductDetailsInfo from './modules/info.vue';
import ProductDetailsScript from './modules/script.vue';

const route = useRoute();
const router = useRouter();

const id = parseId(route.params.id) as number;
const loading = ref(true);
const detailData = ref<IotProductRespVO & { deviceCount?: number }>(); // 设备数量单独查询后填充
const activeTab = ref('info');

/** 向子组件提供产品信息 */
provide(IOT_PROVIDE_KEY.PRODUCT, detailData);

/** 加载产品详情 */
async function getDetail(productId: number) {
  loading.value = true;
  try {
    const deviceCount = detailData.value?.deviceCount; // 保留已查询的设备数量
    const product = await getProduct(productId);
    if (!product) {
      detailData.value = undefined;
      ElMessage.warning('产品不存在');
      router.back();
      return;
    }
    detailData.value = product;
    if (deviceCount !== undefined) {
      detailData.value.deviceCount = deviceCount;
    }
  } catch {
    // 不阻断页签参数的处理和设备数量的查询
  } finally {
    loading.value = false;
  }
}

/** 查询设备数量 */
async function getDeviceCountData(productId: number) {
  try {
    return await getDeviceCount(productId);
  } catch {
    return 0;
  }
}

/** 初始化 */
onMounted(async () => {
  if (!id) {
    ElMessage.warning('参数错误，产品不能为空！');
    router.back();
    return;
  }
  await getDetail(id);

  // 处理 tab 参数
  const { tab } = route.query;
  if (tab) {
    activeTab.value = tab as string;
  }
  // 查询设备数量
  if (detailData.value?.id) {
    detailData.value.deviceCount = await getDeviceCountData(
      detailData.value.id,
    );
  }
});
</script>

<template>
  <Page>
    <ProductDetailsHeader
      v-if="detailData?.id"
      :loading="loading"
      :product="detailData"
      @refresh="() => getDetail(id)"
    />
    <ElTabs v-model="activeTab" class="mt-4">
      <ElTabPane name="info" label="产品信息">
        <ProductDetailsInfo
          v-if="activeTab === 'info' && detailData"
          :product="detailData"
        />
      </ElTabPane>
      <ElTabPane name="thingModel" label="物模型（功能定义）">
        <IoTProductThingModel v-if="activeTab === 'thingModel' && detailData" />
      </ElTabPane>
      <ElTabPane name="script" label="数据解析">
        <!-- 不随页签切换销毁，避免丢失未保存的修改 -->
        <ProductDetailsScript
          v-if="detailData?.id"
          :product="detailData"
          @refresh="() => getDetail(id)"
        />
      </ElTabPane>
    </ElTabs>
  </Page>
</template>
