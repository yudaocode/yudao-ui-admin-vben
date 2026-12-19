import type { Component } from 'vue';

import { createApp, h, nextTick, ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { initComponentAdapter } from '../index';

// es 子路径会导入 CSS，Node 无法直接加载；换成同版本主入口（cjs，无样式）导出的真实组件
vi.mock('tdesign-vue-next/es/checkbox', async () => {
  const { Checkbox, CheckboxGroup } = await import('tdesign-vue-next');
  return { CheckboxGroup, default: Checkbox };
});
vi.mock('tdesign-vue-next/es/radio', async () => {
  const { Radio, RadioGroup } = await import('tdesign-vue-next');
  return { default: Radio, RadioGroup };
});

const dictOptions = () => [
  {
    colorType: 'primary',
    cssClass: 'gender-male',
    'data-test': 'opt-1',
    label: '男',
    value: 1,
  },
  {
    colorType: 'danger',
    cssClass: '',
    disabled: true,
    label: '女',
    value: 2,
  },
  { label: '未知', value: 3 },
];

let host: HTMLElement | undefined;
let unmount: (() => void) | undefined;

async function flush() {
  for (let i = 0; i < 10; i++) {
    await new Promise((resolve) => setTimeout(resolve));
    await nextTick();
  }
}

async function render(component: Component, props: Record<string, any> = {}) {
  host = document.createElement('div');
  document.body.append(host);
  const app = createApp({ render: () => h(component, props) });
  app.mount(host);
  unmount = () => app.unmount();
  await flush();
  return host;
}

function expectNoDictMeta(root: HTMLElement) {
  for (const el of root.querySelectorAll('*')) {
    const names = el.getAttributeNames().map((name) => name.toLowerCase());
    expect(names).not.toContain('colortype');
    expect(names).not.toContain('color-type');
    expect(names).not.toContain('cssclass');
    expect(names).not.toContain('css-class');
  }
}

function getComponent(name: string): Component {
  return (globalShareState.getComponents() as Record<string, Component>)[
    name
  ]!;
}

beforeAll(async () => {
  await initComponentAdapter();
});

afterEach(() => {
  unmount?.();
  host?.remove();
  host = undefined;
  unmount = undefined;
});

describe('web-tdesign CheckboxGroup', () => {
  it('drops colorType/cssClass and keeps other option props, disabled, events and controlled value', async () => {
    const value = ref<number[]>([1]);
    const changes: number[][] = [];
    const root = await render(getComponent('CheckboxGroup'), {
      get value() {
        return value.value;
      },
      onChange: (val: number[]) => changes.push(val),
      'onUpdate:value': (val: number[]) => {
        value.value = val;
      },
      options: dictOptions(),
    });

    const boxes = root.querySelectorAll('.t-checkbox');
    expect(boxes).toHaveLength(3);
    expectNoDictMeta(root);
    expect(root.querySelector('[data-test="opt-1"]')).not.toBeNull();
    expect(root.textContent).toContain('男');

    const inputs = root.querySelectorAll<HTMLInputElement>('input');
    expect(inputs[0]!.checked).toBe(true);
    expect(inputs[1]!.disabled).toBe(true);

    inputs[2]!.click();
    await flush();
    expect(value.value).toEqual([1, 3]);
    expect(changes.at(-1)).toEqual([1, 3]);

    inputs[1]!.click();
    await flush();
    expect(value.value).toEqual([1, 3]);
  });

  it('keeps checkAll options and primitive options', async () => {
    const value = ref<(number | string)[]>([]);
    const root = await render(getComponent('CheckboxGroup'), {
      get value() {
        return value.value;
      },
      'onUpdate:value': (val: (number | string)[]) => {
        value.value = val;
      },
      options: [{ checkAll: true, label: '全选' }, 'a', 'b'],
    });

    expect(root.querySelectorAll('.t-checkbox')).toHaveLength(3);
    expect(root.textContent).toContain('a');
    root.querySelector<HTMLInputElement>('input')!.click();
    await flush();
    expect(value.value).toEqual(['a', 'b']);
  });

  it('renders the default slot when no options are given', async () => {
    const root = await render({
      render: () =>
        h(
          getComponent('CheckboxGroup'),
          { value: [] },
          { default: () => h('span', { class: 'custom-slot' }, 'slot') },
        ),
    });
    expect(root.querySelector('.custom-slot')).not.toBeNull();
  });
});

describe('web-tdesign RadioGroup', () => {
  it.each(['radio', 'button'])(
    'library filters colorType/cssClass with theme=%s, keeps disabled and controlled value',
    async (theme) => {
      const value = ref<number>(1);
      const root = await render(getComponent('RadioGroup'), {
        get value() {
          return value.value;
        },
        'onUpdate:value': (val: number) => {
          value.value = val;
        },
        options: dictOptions(),
        theme,
      });

      const itemClass = theme === 'button' ? '.t-radio-button' : '.t-radio';
      const radios = root.querySelectorAll<HTMLElement>(itemClass);
      expect(radios).toHaveLength(3);
      expectNoDictMeta(root);
      expect(root.textContent).toContain('女');

      const inputs = root.querySelectorAll<HTMLInputElement>('input');
      expect(inputs[0]!.checked).toBe(true);
      expect(inputs[1]!.disabled).toBe(true);

      // TDesign 在 label 上切换选中，input 自身的 click 会阻止冒泡
      radios[1]!.click();
      await flush();
      expect(value.value).toBe(1);

      radios[2]!.click();
      await flush();
      expect(value.value).toBe(3);
    },
  );
});
