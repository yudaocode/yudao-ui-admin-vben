import type { VbenFormSchema } from '#/adapter/form';

export const MENU_NOT_SELECTED = '__MENU_NOT_SELECTED__'; // 菜单未选中标识

/** 菜单级别枚举 */
export enum Level {
  Child = '2',
  Parent = '1',
  Undefined = '0',
}

/** 列表的搜索表单 */
export function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'accountId',
      label: '公众号',
      component: 'Input',
    },
  ];
}
