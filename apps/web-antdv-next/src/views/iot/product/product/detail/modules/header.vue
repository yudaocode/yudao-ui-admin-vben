<script lang="ts" setup>
import type { IotProductRespVO } from '#/api/iot/product/product';

import { useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { ProductStatusEnum } from '@vben/constants';

import {
  Button,
  Card,
  Descriptions,
  DescriptionsItem,
  message,
  Popconfirm,
} from 'antdv-next';

import {
  syncProductPropertyTable,
  updateProductStatus,
} from '#/api/iot/product/product';

import { ProductForm } from '../../components';

interface Props {
  product: IotProductRespVO & { deviceCount?: number }; // 产品信息，设备数量未查询到时为空
  loading?: boolean;
}

withDefaults(defineProps<Props>(), {
  loading: false,
});

const emit = defineEmits<{
  refresh: [];
}>();

const router = useRouter();
const { hasAccessByCodes } = useAccess();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ProductForm,
  destroyOnClose: true,
});

/** 复制到剪贴板 */
async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    message.success('复制成功');
  } catch {
    message.error('复制失败');
  }
}

/** 跳转到设备管理 */
function goToDeviceList(productId: number) {
  router.push({
    name: 'IoTDevice',
    query: { productId: String(productId) },
  });
}

/** 编辑产品 */
function handleForm(row: IotProductRespVO) {
  formModalApi.setData(row).open();
}

/** 发布产品 */
async function handlePublish(product: IotProductRespVO) {
  await updateProductStatus(product.id!, ProductStatusEnum.PUBLISHED);
  message.success('发布成功');
  emit('refresh');
}

/** 撤销发布 */
async function handleUnpublish(product: IotProductRespVO) {
  await updateProductStatus(product.id!, ProductStatusEnum.UNPUBLISHED);
  message.success('撤销发布成功');
  emit('refresh');
}

/** 同步物模型超级表结构 */
async function handleSyncPropertyTable(product: IotProductRespVO) {
  await syncProductPropertyTable(product.id!);
  message.success('同步成功');
}
</script>

<template>
  <div class="mb-4">
    <FormModal @success="emit('refresh')" />

    <div class="flex items-start justify-between">
      <div>
        <h2 class="text-xl font-bold">{{ product.name }}</h2>
      </div>
      <div class="flex gap-2">
        <Button
          v-if="hasAccessByCodes(['iot:product:update'])"
          :disabled="product.status === ProductStatusEnum.PUBLISHED"
          @click="handleForm(product)"
        >
          编辑
        </Button>
        <Popconfirm
          v-if="
            product.status === ProductStatusEnum.UNPUBLISHED &&
            hasAccessByCodes(['iot:product:update'])
          "
          :title="`确认要发布产品「${product.name}」吗？`"
          @confirm="handlePublish(product)"
        >
          <Button type="primary">发布</Button>
        </Popconfirm>
        <Popconfirm
          v-if="
            product.status === ProductStatusEnum.PUBLISHED &&
            hasAccessByCodes(['iot:product:update'])
          "
          :title="`确认要撤销发布产品「${product.name}」吗？`"
          @confirm="handleUnpublish(product)"
        >
          <Button danger>撤销发布</Button>
        </Popconfirm>
        <Popconfirm
          v-if="hasAccessByCodes(['iot:product:update'])"
          :title="`确认要同步产品「${product.name}」的物模型超级表结构吗？`"
          @confirm="handleSyncPropertyTable(product)"
        >
          <Button>同步物模型表结构</Button>
        </Popconfirm>
      </div>
    </div>

    <Card class="mt-4">
      <Descriptions :column="1">
        <DescriptionsItem label="ProductKey">
          {{ product.productKey }}
          <Button
            class="ml-2"
            size="small"
            @click="copyToClipboard(product.productKey || '')"
          >
            复制
          </Button>
        </DescriptionsItem>
        <DescriptionsItem label="设备总数">
          <span class="ml-5 mr-2">
            {{ product.deviceCount ?? '加载中...' }}
          </span>
          <Button size="small" @click="goToDeviceList(product.id!)">
            前往管理
          </Button>
        </DescriptionsItem>
      </Descriptions>
    </Card>
  </div>
</template>
