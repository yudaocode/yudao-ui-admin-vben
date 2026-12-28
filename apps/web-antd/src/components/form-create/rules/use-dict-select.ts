import { onMounted, ref } from 'vue';

import { buildUUID, cloneDeep } from '@vben/utils';

import { getSimpleDictTypeList } from '#/api/system/dict/type';
import {
  localeProps,
  makeRequiredRule,
} from '#/components/form-create/helpers';
import { selectRule } from '#/components/form-create/rules/data';
import { buildStatusOptions } from '#/utils/format';

/** 字典选择器规则，如果规则使用到动态数据则需要单独配置不能使用 useSelectRule */
export function useDictSelectRule() {
  const label = '字典选择器';
  const name = 'DictSelect';
  const rules = cloneDeep(selectRule);
  const dictOptions = ref<
    { disabled: boolean; label: string; value: string }[]
  >([]); // 字典类型下拉数据
  onMounted(async () => {
    const data = await getSimpleDictTypeList();
    if (!data || data.length === 0) {
      return;
    }
    dictOptions.value = buildStatusOptions(data).map((item) => ({
      label: item.name,
      value: item.type,
      disabled: item.disabled,
    }));
  });
  return {
    icon: 'icon-descriptions',
    label,
    name,
    rule() {
      return {
        type: name,
        field: buildUUID(),
        title: label,
        info: '',
        $required: false,
        modelField: 'value', // Ant Design Vue 组件使用 value；web-ele 自定义组件使用默认 modelValue
      };
    },
    props(_: any, { t }: any) {
      return localeProps(t, `${name}.props`, [
        makeRequiredRule(),
        {
          type: 'select',
          field: 'dictType',
          title: '字典类型',
          value: '',
          options: dictOptions.value,
        },
        {
          type: 'select',
          field: 'valueType',
          title: '字典值类型',
          value: 'str',
          options: [
            { label: '数字', value: 'int' },
            { label: '字符串', value: 'str' },
            { label: '布尔值', value: 'bool' },
          ],
        },
        ...rules,
      ]);
    },
  };
}
