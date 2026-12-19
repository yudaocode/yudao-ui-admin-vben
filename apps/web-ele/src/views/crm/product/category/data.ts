import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmProductCategoryRespVO } from '#/api/crm/product/category';

import { handleTree } from '@vben/utils';

import { getProductCategoryList } from '#/api/crm/product/category';

/** 新增/修改的表单 */
export function useFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'parentId',
      label: '上级分类',
      component: 'ApiTreeSelect',
      componentProps: {
        checkStrictly: true,
        clearable: true,
        api: async ({ id }: { id?: number }) => {
          // 只有一级分类能作上级，编辑时排除自身
          const list = await getProductCategoryList({ parentId: 0 });
          const data = list.filter((item) => item.id !== id);
          data.unshift({
            id: 0,
            name: '顶级分类',
          } as CrmProductCategoryRespVO);
          return handleTree(data);
        },
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        placeholder: '请选择上级分类',
        filterable: true,
        defaultExpandAll: true,
      },
      dependencies: {
        triggerFields: ['id'],
        componentProps: (values) => ({ params: { id: values.id } }),
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'name',
      label: '分类名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入分类名称',
      },
      rules: 'required',
    },
  ];
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '分类名称',
      component: 'Input',
      componentProps: {
        clearable: true,
        placeholder: '请输入分类名称',
      },
    },
  ];
}

/** 列表的字段 */
export function useGridColumns(): VxeTableGridOptions<CrmProductCategoryRespVO>['columns'] {
  return [
    {
      field: 'name',
      title: '分类名称',
      treeNode: true,
    },
    {
      field: 'id',
      title: '分类编号',
    },
    {
      field: 'createTime',
      title: '创建时间',
      formatter: 'formatDateTime',
    },
    {
      field: 'actions',
      title: '操作',
      width: 250,
      fixed: 'right',
      slots: {
        default: 'actions',
      },
    },
  ];
}
