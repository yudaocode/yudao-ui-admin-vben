import { defineComponent, h, ref, watch } from 'vue';

import { ElInput } from 'element-plus';

import { getActiveAjDashboardHost } from './context';

const stringify = (value: unknown) => {
  try {
    return JSON.stringify(value ?? null, null, 2);
  } catch {
    return '';
  }
};

/**
 * 设计器 JSON 配置项的编辑器（源 @/components/JsonEditor，基于 jsoneditor）。
 * 宿主提供了 host.jsonEditor 时用宿主的（v-model、mode、height 原样传入）；
 * 没有提供时退回多行文本框：按 JSON 文本编辑，能解析时才回写对象，输入中途不是合法 JSON 时保留文本、不回写。
 */
export const JsonEditor = defineComponent({
  name: 'AjDashboardJsonEditor',
  props: {
    height: { type: String, default: '400px' },
    mode: { type: String, default: 'view' },
    modelValue: { type: null, default: undefined },
  },
  emits: ['update:modelValue'],
  setup(props, { emit, attrs }) {
    const text = ref(stringify(props.modelValue));
    let lastEmitted: unknown;
    // 外部改了值（不是本编辑器回写的）时重新显示
    watch(
      () => props.modelValue,
      (value) => {
        if (value !== lastEmitted) text.value = stringify(value);
      },
      { deep: true },
    );
    return () => {
      const editor = getActiveAjDashboardHost()?.jsonEditor;
      if (editor) {
        return h(editor, {
          ...attrs,
          height: props.height,
          mode: props.mode,
          modelValue: props.modelValue,
          'onUpdate:modelValue': (value: unknown) =>
            emit('update:modelValue', value),
        });
      }
      return h(ElInput, {
        type: 'textarea',
        modelValue: text.value,
        inputStyle: { height: props.height, fontFamily: 'monospace' },
        readonly: props.mode === 'view',
        'onUpdate:modelValue': (value: string) => {
          text.value = value;
          try {
            lastEmitted = JSON.parse(value);
            emit('update:modelValue', lastEmitted);
          } catch {
            // 输入中途不是合法 JSON：不回写
          }
        },
      });
    };
  },
});
