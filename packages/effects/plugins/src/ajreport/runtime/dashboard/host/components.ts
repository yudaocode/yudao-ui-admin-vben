import { defineComponent, h, ref, toRaw, watch } from 'vue';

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
 * 没有提供时退回原生多行文本框（不依赖组件库）：按 JSON 文本编辑，能解析时才回写对象，输入中途不是合法 JSON 时保留文本、不回写。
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
    // 外部改了值（不是本编辑器回写的）时重新显示；父级是响应式对象时读回的是回写值的代理，按原始值比较
    watch(
      () => props.modelValue,
      (value) => {
        if (toRaw(value) !== lastEmitted) text.value = stringify(value);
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
      return h('textarea', {
        class: 'aj-dashboard-json-textarea',
        value: text.value,
        readonly: props.mode === 'view',
        spellcheck: false,
        style: {
          boxSizing: 'border-box',
          width: '100%',
          height: props.height,
          padding: '5px 11px',
          fontFamily: 'monospace',
          border: '1px solid hsl(var(--border))',
          borderRadius: '4px',
        },
        onInput: (event: Event) => {
          const value = (event.target as HTMLTextAreaElement).value;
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
