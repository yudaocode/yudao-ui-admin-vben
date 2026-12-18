<!-- 产品详情页 -->
<script lang="ts" setup>
import type { CrmOperateLogRespVO } from '#/api/crm/operate-log';
import type { CrmProductRespVO } from '#/api/crm/product';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { $t } from '@vben/locales';
import { parseId } from '@vben/utils';

import { ElCard, ElTabPane, ElTabs } from 'element-plus';

import { TableAction } from '#/adapter/vxe-table';
import { getOperateLogPage } from '#/api/crm/operate-log';
import { getProduct } from '#/api/crm/product';
import { useDescription } from '#/components/description';
import { OperateLog } from '#/components/operate-log';

import { ProductForm } from '../components';
import { useDetailSchema } from './data';
import Info from './modules/info.vue';

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const loading = ref(false);
const productId = ref(0);
const detailData = ref<CrmProductRespVO>({} as CrmProductRespVO);
const logList = ref<CrmOperateLogRespVO[]>([]);
const activeTabName = ref('1');

const [Descriptions] = useDescription({
  border: false,
  column: 4,
  schema: useDetailSchema(),
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ProductForm,
  destroyOnClose: true,
});

/** 加载产品详情 */
async function getProductDetail() {
  loading.value = true;
  try {
    detailData.value = await getProduct(productId.value);
    // 加载操作日志
    const res = await getOperateLogPage({
      bizType: BizTypeEnum.CRM_PRODUCT,
      bizId: productId.value,
    });
    logList.value = res.list;
  } finally {
    loading.value = false;
  }
}

/** 返回列表页 */
function handleBack() {
  tabs.closeCurrentTab();
  router.push({ name: 'CrmProduct' });
}

/** 编辑产品 */
function handleEdit() {
  formModalApi.setData({ id: productId.value }).open();
}

/** 初始化 */
onMounted(() => {
  const id = parseId(route.params.id);
  if (!id) {
    return;
  }
  productId.value = id;
  getProductDetail();
});
</script>

<template>
  <Page auto-content-height :title="detailData?.name" :loading="loading">
    <FormModal @success="getProductDetail" />
    <template #extra>
      <TableAction
        :actions="[
          {
            label: $t('ui.actionTitle.edit'),
            type: 'primary',
            auth: ['crm:product:update'],
            onClick: handleEdit,
          },
          { label: '返回', onClick: handleBack },
        ]"
      />
    </template>
    <ElCard class="min-h-[10%]">
      <Descriptions :data="detailData" />
    </ElCard>
    <ElCard class="mt-4 min-h-[60%]">
      <ElTabs v-model:model-value="activeTabName">
        <ElTabPane label="详细资料" name="1">
          <Info :product="detailData" />
        </ElTabPane>
        <ElTabPane label="操作日志" name="2">
          <OperateLog :loading="loading" :log-list="logList" />
        </ElTabPane>
      </ElTabs>
    </ElCard>
  </Page>
</template>
