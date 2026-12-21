<!-- 商品新增、编辑和详情页 -->
<script lang="ts" setup>
import type { ProductSpuSaveReqVO } from '#/api/mall/product/spu';
import type {
  PropertyAndValues,
  RuleConfig,
} from '#/views/mall/product/spu/components';

import { nextTick, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';
import { fenToYuan, parseId, yuanToFen } from '@vben/utils';

import { ElButton, ElCard, ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createSpu, getSpuDetail, updateSpu } from '#/api/mall/product/spu';
import { SkuList } from '#/views/mall/product/spu/components';
import { getPropertyList } from '#/views/mall/utils';

import {
  useDeliveryFormSchema,
  useDescriptionFormSchema,
  useInfoFormSchema,
  useOtherFormSchema,
  useSkuFormSchema,
} from './data';
import ProductAttributes from './modules/product-attributes.vue';
import ProductPropertyAddForm from './modules/product-property-add-form.vue';

const spuId = ref<number>();
const { params, name } = useRoute();
const { currentRoute } = useRouter();
const { closeCurrentTab } = useTabs();
const activeTabName = ref('info');
const formLoading = ref(false);
const isDetail = ref(name === 'ProductSpuDetail'); // 是否查看详情
const initializingForm = ref(false); // 详情回填时不触发 SKU 重置逻辑
const skuListRef = ref<InstanceType<typeof SkuList>>(); // 商品属性列表 Ref

const formData = ref<Partial<ProductSpuSaveReqVO>>({
  name: '',
  categoryId: undefined,
  keyword: '',
  picUrl: '',
  sliderPicUrls: [],
  introduction: '',
  deliveryTypes: [],
  deliveryTemplateId: undefined,
  brandId: undefined,
  specType: false,
  subCommissionType: false,
  skus: [
    {
      name: '', // SKU 名称，提交时会自动使用 SPU 名称
      price: 0,
      marketPrice: 0,
      costPrice: 0,
      barCode: '',
      picUrl: '',
      stock: 0,
      weight: 0,
      volume: 0,
      firstBrokeragePrice: 0,
      secondBrokeragePrice: 0,
    },
  ],
  description: '',
  sort: 0,
  giveIntegral: 0,
  virtualSalesCount: 0,
}); // spu 表单数据
const propertyList = ref<PropertyAndValues[]>([]); // 商品属性列表
const ruleConfig: RuleConfig[] = [
  {
    name: 'stock',
    rule: (arg: number) => arg >= 0,
    message: '商品库存必须大于等于 1 ！！！',
  },
  {
    name: 'price',
    rule: (arg: number) => arg >= 0.01,
    message: '商品销售价格必须大于等于 0.01 元！！！',
  },
  {
    name: 'marketPrice',
    rule: (arg: number) => arg >= 0.01,
    message: '商品市场价格必须大于等于 0.01 元！！！',
  },
  {
    name: 'costPrice',
    rule: (arg: number) => arg >= 0.01,
    message: '商品成本价格必须大于等于 0.00 元！！！',
  },
]; // sku 相关属性校验规则

const [InfoForm, infoFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useInfoFormSchema(),
  showDefaultActions: false,
});

const [SkuForm, skuFormApi] = useVbenForm({
  commonConfig: {
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useSkuFormSchema(propertyList.value, isDetail.value),
  showDefaultActions: false,
  handleValuesChange: (values, fieldsChanged) => {
    if (initializingForm.value) {
      return;
    }
    if (
      fieldsChanged.includes('subCommissionType') &&
      values.subCommissionType !== formData.value.subCommissionType
    ) {
      formData.value.subCommissionType = values.subCommissionType;
      handleChangeSubCommissionType();
    }
    if (
      fieldsChanged.includes('specType') &&
      values.specType !== formData.value.specType
    ) {
      formData.value.specType = values.specType;
      handleChangeSpec();
    }
  },
});

const [ProductPropertyAddFormModal, productPropertyAddFormApi] = useVbenModal({
  connectedComponent: ProductPropertyAddForm,
  destroyOnClose: true,
});

const [DeliveryForm, deliveryFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useDeliveryFormSchema(),
  showDefaultActions: false,
});

const [DescriptionForm, descriptionFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'vertical',
  schema: useDescriptionFormSchema(),
  showDefaultActions: false,
});

const [OtherForm, otherFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useOtherFormSchema(),
  showDefaultActions: false,
});

/** 切换页签 */
function handleTabChange(key: number | string) {
  activeTabName.value = key as string;
}

/** 提交表单 */
async function handleSubmit() {
  if (formLoading.value) {
    return;
  }
  // 编辑时商品详情未加载成功，不提交
  if (spuId.value && !formData.value.id) {
    return;
  }
  const forms = [
    ['info', infoFormApi],
    ['sku', skuFormApi],
    ['delivery', deliveryFormApi],
    ['description', descriptionFormApi],
    ['other', otherFormApi],
  ] as const;
  for (const [tab, api] of forms) {
    const { valid } = await api.validate();
    if (!valid) {
      activeTabName.value = tab;
      return;
    }
  }
  const values: ProductSpuSaveReqVO = Object.assign(
    {},
    ...(await Promise.all(forms.map(([, api]) => api.getValues()))),
  );
  // 校验商品名称不能为空（用于 SKU name）
  if (!values.name || values.name.trim() === '') {
    ElMessage.error('商品名称不能为空');
    return;
  }
  try {
    // 校验 sku
    if (!skuListRef.value) {
      throw new Error('库存价格表单未加载');
    }
    skuListRef.value.validateSku();
  } catch {
    activeTabName.value = 'sku';
    ElMessage.error('【库存价格】不完善，请填写相关信息');
    return;
  }
  // 金额转换：元转分
  values.skus = formData.value.skus!.map((item) => ({
    ...item,
    name: values.name,
    price: yuanToFen(item.price),
    marketPrice: yuanToFen(item.marketPrice),
    costPrice: yuanToFen(item.costPrice),
    firstBrokeragePrice: yuanToFen(item.firstBrokeragePrice),
    secondBrokeragePrice: yuanToFen(item.secondBrokeragePrice),
  }));
  // 处理轮播图列表：上传组件可能返回对象或字符串，统一处理成字符串数组
  const newSliderPicUrls: any[] = [];
  values.sliderPicUrls!.forEach((item: any) => {
    // 如果是前端选的图
    typeof item === 'object'
      ? newSliderPicUrls.push(item.url)
      : newSliderPicUrls.push(item);
  });
  values.sliderPicUrls = newSliderPicUrls;

  // 提交数据
  formLoading.value = true;
  try {
    await (spuId.value ? updateSpu(values) : createSpu(values));
    ElMessage.success('保存成功');
    await closeCurrentTab();
  } finally {
    formLoading.value = false;
  }
}

/** 加载商品详情 */
async function getDetail() {
  if (isDetail.value) {
    isDetail.value = true;
    infoFormApi.setDisabled(true);
    skuFormApi.setDisabled(true);
    deliveryFormApi.setDisabled(true);
    descriptionFormApi.setDisabled(true);
    otherFormApi.setDisabled(true);
  }
  // 将 SKU 的属性，整理成 PropertyAndValues 数组
  propertyList.value = getPropertyList(formData.value);
  const tab = currentRoute.value; // 发起加载的商品页，失败时只关闭它
  formLoading.value = true;
  try {
    const res = await getSpuDetail(spuId.value!);
    if (!res) {
      ElMessage.warning('记录不存在或已删除');
      await closeCurrentTab(tab);
      return;
    }
    // 金额转换：分转元
    res.skus = res.skus?.map((item) => ({
      ...item,
      price: fenToYuan(item.price),
      marketPrice: fenToYuan(item.marketPrice),
      costPrice: fenToYuan(item.costPrice),
      firstBrokeragePrice: fenToYuan(item.firstBrokeragePrice),
      secondBrokeragePrice: fenToYuan(item.secondBrokeragePrice),
    }));
    initializingForm.value = true;
    formData.value = res;
    // 将 SKU 的属性，整理成 PropertyAndValues 数组
    propertyList.value = getPropertyList(formData.value);
    // 初始化各表单值
    void infoFormApi.setValues(res);
    void skuFormApi.setValues(res);
    void deliveryFormApi.setValues(res);
    void descriptionFormApi.setValues(res);
    void otherFormApi.setValues(res);
    await nextTick();
    await nextTick();
  } catch (error) {
    await closeCurrentTab(tab);
    throw error;
  } finally {
    initializingForm.value = false;
    formLoading.value = false;
  }
}

// =========== sku form 逻辑 ===========

/** 打开属性添加表单 */
function openPropertyAddForm() {
  productPropertyAddFormApi.open();
}

/** 按属性生成 SKU 表格数据 */
function generateSkus(propertyList: PropertyAndValues[]) {
  skuListRef.value?.generateTableData(propertyList);
}

/** 切换分销类型 */
function handleChangeSubCommissionType() {
  // 默认为零，类型切换后也要重置为零
  for (const item of formData.value.skus!) {
    item.firstBrokeragePrice = 0;
    item.secondBrokeragePrice = 0;
  }
}

/** 切换商品规格 */
function handleChangeSpec() {
  // 重置商品属性列表
  propertyList.value = [];
  // 重置 sku 列表
  formData.value.skus = [
    {
      name: '', // SKU 名称，提交时会自动使用 SPU 名称
      price: 0,
      marketPrice: 0,
      costPrice: 0,
      barCode: '',
      picUrl: '',
      stock: 0,
      weight: 0,
      volume: 0,
      firstBrokeragePrice: 0,
      secondBrokeragePrice: 0,
    },
  ];
}

watch(
  propertyList,
  () => {
    skuFormApi.updateSchema(
      useSkuFormSchema(propertyList.value, isDetail.value),
    );
  },
  { deep: true },
);

/** 初始化 */
onMounted(async () => {
  if (params.id === undefined) {
    return;
  }
  spuId.value = parseId(params.id);
  if (!spuId.value) {
    return closeCurrentTab();
  }
  await getDetail();
});
</script>

<template>
  <div>
    <ProductPropertyAddFormModal :property-list="propertyList" />

    <Page auto-content-height>
      <ElCard class="h-full w-full" v-loading="formLoading">
        <template #header>
          <div class="flex items-center justify-between">
            <ElTabs v-model="activeTabName" @tab-change="handleTabChange">
              <ElTabPane label="基础设置" name="info" />
              <ElTabPane label="价格库存" name="sku" />
              <ElTabPane label="物流设置" name="delivery" />
              <ElTabPane label="商品详情" name="description" />
              <ElTabPane label="其它设置" name="other" />
            </ElTabs>
            <div>
              <ElButton
                type="primary"
                v-if="!isDetail"
                :loading="formLoading"
                @click="handleSubmit"
              >
                保存
              </ElButton>
              <ElButton v-else @click="() => closeCurrentTab()">
                返回列表
              </ElButton>
            </div>
          </div>
        </template>

        <InfoForm class="w-3/5" v-show="activeTabName === 'info'" />
        <SkuForm class="w-full" v-show="activeTabName === 'sku'">
          <template #singleSkuList>
            <SkuList
              ref="skuListRef"
              class="w-full"
              :is-detail="isDetail"
              :prop-form-data="formData"
              :property-list="propertyList"
              :rule-config="ruleConfig"
            />
          </template>
          <template #productAttributes>
            <div>
              <ElButton class="mb-10px mr-15px" @click="openPropertyAddForm">
                添加属性
              </ElButton>
              <ProductAttributes
                :is-detail="isDetail"
                :property-list="propertyList"
                @success="generateSkus"
              />
            </div>
          </template>
          <template #batchSkuList>
            <SkuList
              :is-batch="true"
              :is-detail="isDetail"
              :prop-form-data="formData"
              :property-list="propertyList"
            />
          </template>
          <template #multiSkuList>
            <SkuList
              ref="skuListRef"
              :is-detail="isDetail"
              :prop-form-data="formData"
              :property-list="propertyList"
              :rule-config="ruleConfig"
            />
          </template>
        </SkuForm>
        <DeliveryForm class="w-3/5" v-show="activeTabName === 'delivery'" />
        <DescriptionForm
          class="w-3/5"
          v-show="activeTabName === 'description'"
        />
        <OtherForm class="w-3/5" v-show="activeTabName === 'other'" />
      </ElCard>
    </Page>
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-tabs__nav-wrap::after) {
  display: none;
}
</style>
