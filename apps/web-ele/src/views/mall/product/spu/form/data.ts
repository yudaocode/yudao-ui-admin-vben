import type { VbenFormSchema } from '#/adapter/form';

import { DeliveryTypeEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { handleTree } from '@vben/utils';

import { getSimpleBrandList } from '#/api/mall/product/brand';
import { getCategoryList } from '#/api/mall/product/category';
import { getSimpleDeliveryExpressTemplateList } from '#/api/mall/trade/delivery/express-template';
import { buildStatusOptions } from '#/utils/format';

/** 基础设置的表单 */
export function useInfoFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'name',
      label: '商品名称',
      component: 'Input',
      componentProps: {
        clearable: true,
        placeholder: '请输入商品名称',
      },
      rules: 'required',
    },
    {
      fieldName: 'categoryId',
      label: '分类名称',
      component: 'ApiTreeSelect',
      componentProps: {
        api: async () => {
          const data = await getCategoryList({});
          return handleTree(data);
        },
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        placeholder: '请选择商品分类',
      },
      rules: 'required',
    },
    {
      fieldName: 'brandId',
      label: '商品品牌',
      component: 'ApiSelect',
      componentProps: {
        api: async () => buildStatusOptions(await getSimpleBrandList()),
        labelField: 'name',
        valueField: 'id',
        clearable: true,
        placeholder: '请选择商品品牌',
      },
      rules: 'required',
    },
    {
      fieldName: 'keyword',
      label: '商品关键字',
      component: 'Input',
      componentProps: {
        placeholder: '请输入商品关键字',
      },
      rules: 'required',
    },
    {
      fieldName: 'introduction',
      label: '商品简介',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入商品简介',
        autosize: { minRows: 2, maxRows: 2 },
        showWordLimit: true,
        maxlength: 128,
        clearable: true,
      },
      rules: 'required',
    },
    {
      fieldName: 'picUrl',
      label: '商品封面图',
      component: 'ImageUpload',
      componentProps: {
        maxSize: 30,
      },
      rules: 'required',
    },
    {
      fieldName: 'sliderPicUrls',
      label: '商品轮播图',
      component: 'ImageUpload',
      componentProps: {
        maxNumber: 10,
        multiple: true,
        maxSize: 30,
      },
      rules: 'required',
    },
  ];
}

/** 价格库存的表单 */
export function useSkuFormSchema(
  propertyList: any[] = [],
  isDetail: boolean = false,
): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'subCommissionType',
      defaultValue: false,
      label: '分销类型',
      component: 'RadioGroup',
      componentProps: {
        clearable: true,
        options: [
          {
            label: '默认设置',
            value: false,
          },
          {
            label: '单独设置',
            value: true,
          },
        ],
      },
      rules: 'required',
    },
    {
      fieldName: 'specType',
      defaultValue: false,
      label: '商品规格',
      component: 'RadioGroup',
      componentProps: {
        clearable: true,
        options: [
          {
            label: '单规格',
            value: false,
          },
          {
            label: '多规格',
            value: true,
          },
        ],
      },
      rules: 'required',
    },
    // 单规格时显示的 SkuList
    {
      fieldName: 'singleSkuList',
      label: '',
      component: 'Input',
      dependencies: {
        triggerFields: ['specType'],
        // 当 specType 为 false（单规格）时显示
        show: (values) => values.specType === false,
      },
    },
    // 多规格时显示的商品属性（占位，实际通过插槽渲染）
    {
      fieldName: 'productAttributes',
      label: '商品属性',
      component: 'Input',
      dependencies: {
        triggerFields: ['specType'],
        // 当 specType 为 true（多规格）时显示
        show: (values) => values.specType === true,
      },
    },
    // 多规格 - 批量设置
    {
      fieldName: 'batchSkuList',
      label: '批量设置',
      component: 'Input',
      dependencies: {
        triggerFields: ['specType'],
        // 当 specType 为 true（多规格）且 propertyList 有数据时显示，且非详情模式
        show: (values) =>
          values.specType === true && propertyList.length > 0 && !isDetail,
      },
    },
    // 多规格 - 规格列表
    {
      fieldName: 'multiSkuList',
      label: '规格列表',
      component: 'Input',
      dependencies: {
        triggerFields: ['specType'],
        // 当 specType 为 true（多规格）且 propertyList 有数据时显示
        show: (values) => values.specType === true && propertyList.length > 0,
      },
    },
  ];
}

/** 物流设置的表单 */
export function useDeliveryFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'deliveryTypes',
      label: '配送方式',
      component: 'CheckboxGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.TRADE_DELIVERY_TYPE),
      },
      rules: 'required',
    },
    {
      fieldName: 'deliveryTemplateId',
      label: '运费模板',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleDeliveryExpressTemplateList,
        labelField: 'name',
        valueField: 'id',
      },
      dependencies: {
        triggerFields: ['deliveryTypes'],
        show: (values) =>
          !!values.deliveryTypes &&
          values.deliveryTypes.includes(DeliveryTypeEnum.EXPRESS.type),
      },
      rules: 'required',
    },
  ];
}

/** 商品详情的表单 */
export function useDescriptionFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'description',
      label: '商品详情',
      component: 'RichTextarea',
      componentProps: {
        placeholder: '请输入商品详情',
        height: 1000,
      },
      rules: 'required',
    },
  ];
}

/** 其它设置的表单 */
export function useOtherFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'sort',
      defaultValue: 0,
      label: '商品排序',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        controlsPosition: 'right',
      },
      rules: 'required',
    },
    {
      fieldName: 'giveIntegral',
      defaultValue: 0,
      label: '赠送积分',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        controlsPosition: 'right',
      },
      rules: 'required',
    },
    {
      fieldName: 'virtualSalesCount',
      defaultValue: 0,
      label: '虚拟销量',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        controlsPosition: 'right',
      },
      rules: 'required',
    },
  ];
}
