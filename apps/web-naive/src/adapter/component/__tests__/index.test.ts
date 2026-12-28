import type { Component } from 'vue';

import { createApp, h, nextTick, ref } from 'vue';

import { globalShareState } from '@vben/common-ui';

import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { initComponentAdapter } from '../index';

const dictOptions = () => [
  {
    colorType: 'primary',
    cssClass: 'gender-male',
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

async function render(component: Component, props: Record<string, any>) {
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

// naive-ui 的 NCheckboxGroup / NRadioGroup 自带 options 属性，适配器把 options 一并透传后由组件库自行渲染，
// 子项只取 value、label、disabled，colorType、cssClass 不会到达 DOM，适配器不再额外过滤
describe('web-naive CheckboxGroup', () => {
  it('library drops colorType/cssClass, keeps disabled and controlled value', async () => {
    const value = ref<number[]>([1]);
    const root = await render(getComponent('CheckboxGroup'), {
      get value() {
        return value.value;
      },
      'onUpdate:value': (val: number[]) => {
        value.value = val;
      },
      options: dictOptions(),
    });

    const boxes = root.querySelectorAll('.n-checkbox');
    expect(boxes).toHaveLength(3);
    expectNoDictMeta(root);
    expect(root.textContent).toContain('男');
    expect(boxes[0]!.classList.contains('n-checkbox--checked')).toBe(true);
    expect(boxes[1]!.classList.contains('n-checkbox--disabled')).toBe(true);

    (boxes[2] as HTMLElement).click();
    await flush();
    expect(value.value).toEqual([1, 3]);

    (boxes[1] as HTMLElement).click();
    await flush();
    expect(value.value).toEqual([1, 3]);
  });

  it('renders the default slot when no options are given', async () => {
    const root = await render(
      {
        render: () =>
          h(
            getComponent('CheckboxGroup'),
            { value: [] },
            { default: () => h('span', { class: 'custom-slot' }, 'slot') },
          ),
      },
      {},
    );
    expect(root.querySelector('.custom-slot')).not.toBeNull();
  });
});

describe('web-naive RadioGroup', () => {
  it.each([false, true])(
    'library drops colorType/cssClass with isButton=%s, keeps disabled and controlled value',
    async (isButton) => {
      const value = ref<number>(1);
      const root = await render(getComponent('RadioGroup'), {
        get value() {
          return value.value;
        },
        'onUpdate:value': (val: number) => {
          value.value = val;
        },
        isButton,
        options: dictOptions(),
      });

      const inputs = root.querySelectorAll<HTMLInputElement>(
        'input[type="radio"]',
      );
      expect(inputs).toHaveLength(3);
      expectNoDictMeta(root);
      expect(root.textContent).toContain('女');
      expect(inputs[0]!.checked).toBe(true);
      expect(inputs[1]!.disabled).toBe(true);

      inputs[1]!.click();
      await flush();
      expect(value.value).toBe(1);

      inputs[2]!.click();
      await flush();
      expect(value.value).toBe(3);
    },
  );
});
