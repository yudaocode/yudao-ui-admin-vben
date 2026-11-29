<script lang="ts" setup>
import { computed } from 'vue';

import { Slot } from 'reka-ui';

import { useFormField } from './useFormField';

const props = defineProps<{
  hasGroupLabel?: boolean;
  isRadioGroup?: boolean;
}>();

const { error, formItemId, formItemLabelId, formDescriptionId, formMessageId } =
  useFormField();

// 仅 RadioGroup 补充分组语义；其它控件省略这些键，避免 undefined 覆盖控件自身的 role
const radioGroupAttrs = computed(() => {
  if (!props.isRadioGroup) {
    return {};
  }
  return props.hasGroupLabel
    ? { 'aria-labelledby': formItemLabelId, role: 'radiogroup' }
    : { role: 'radiogroup' };
});
</script>

<template>
  <Slot
    :id="formItemId"
    v-bind="radioGroupAttrs"
    data-slot="form-control"
    :aria-describedby="
      !error ? `${formDescriptionId}` : `${formDescriptionId} ${formMessageId}`
    "
    :aria-invalid="!!error"
  >
    <slot></slot>
  </Slot>
</template>
