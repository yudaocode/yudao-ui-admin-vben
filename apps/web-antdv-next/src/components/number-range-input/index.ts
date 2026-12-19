import type { VbenFormSchema } from '#/adapter/form';

import { markRaw } from 'vue';

import NumberRangeInput from './number-range-input.vue';

export { default as NumberRangeInput } from './number-range-input.vue';

export type NumberRangeValue = [number | undefined, number | undefined];

/** 把区间值拆分写入最小、最大字段 */
function splitNumberRange(minFieldName: string, maxFieldName: string) {
  return (
    value: NumberRangeValue | undefined,
    setValue: (fieldName: string, value: number | undefined) => void,
  ) => {
    setValue(minFieldName, value?.[0]);
    setValue(maxFieldName, value?.[1]);
    return undefined;
  };
}

/** 生成数值区间的表单项 */
export function buildNumberRangeSchema(
  label: string,
  fieldName: string,
  minFieldName: string,
  maxFieldName: string,
  precision: number,
): VbenFormSchema {
  return {
    component: markRaw(NumberRangeInput),
    componentProps: {
      min: 0,
      precision,
    },
    fieldName,
    label,
    valueFormat: splitNumberRange(minFieldName, maxFieldName),
  };
}
