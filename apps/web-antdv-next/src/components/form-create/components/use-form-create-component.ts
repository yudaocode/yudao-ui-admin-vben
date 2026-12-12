import type { Component } from 'vue';

import { defineComponent, h } from 'vue';

/**
 * 创建 form-create 使用的组件：把表单 JSON 中的属性转换为组件的属性，保持与 Vue3 相同的运行行为
 *
 * @param name 组件名称，即表单 JSON 中的组件类型
 * @param component 实际渲染的组件
 * @param transformProps 属性转换，参数为 form-create 传入的属性（含 modelValue、disabled 等）
 */
export function useFormCreateComponent(
  name: string,
  component: Component,
  transformProps: (attrs: Record<string, any>) => Record<string, any>,
) {
  return defineComponent({
    name,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => h(component, transformProps(attrs), slots);
    },
  });
}
