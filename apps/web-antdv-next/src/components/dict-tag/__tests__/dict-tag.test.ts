import type { App } from 'vue';

import { createApp, h, nextTick } from 'vue';

import { useDictStore } from '@vben/stores';

import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import DictTag from '../dict-tag.vue';

// antdv-next 根入口在 vitest 中会加载日期选择器依赖，这里只换成真实的 Tag 子模块
vi.mock('antdv-next', async () => {
  const tagModule = await import('antdv-next/dist/tag/index');
  return { Tag: tagModule.default };
});

const STATUS = 'test_status';
const BOOLEAN = 'test_boolean';

let app: App | undefined;
let container: HTMLElement | undefined;

function cleanup() {
  app?.unmount();
  container?.remove();
  app = undefined;
  container = undefined;
}

async function render(props: Record<string, unknown>) {
  cleanup();
  container = document.createElement('div');
  document.body.append(container);
  app = createApp({ render: () => h(DictTag, props as any) });
  app.mount(container);
  await nextTick();
  return container;
}

function getTags(root: HTMLElement) {
  return [...root.querySelectorAll<HTMLElement>('.ant-tag')];
}

async function renderLabels(props: Record<string, unknown>) {
  const root = await render(props);
  return getTags(root).map((tag) => tag.textContent?.trim());
}

beforeEach(() => {
  setActivePinia(createPinia());
  useDictStore().dictMap = {
    [STATUS]: [
      { colorType: 'primary', cssClass: '', label: '开启', value: 0 },
      { colorType: 'danger', cssClass: '', label: '关闭', value: 1 },
      { colorType: 'info', cssClass: '', label: '信息', value: 2 },
      { colorType: '', cssClass: '#ff0000', label: '自定义', value: 3 },
      { colorType: 'success', cssClass: '', label: '成功', value: 4 },
    ],
    [BOOLEAN]: [
      { colorType: 'success', cssClass: '', label: '是', value: 'true' },
      { colorType: 'warning', cssClass: '', label: '否', value: 'false' },
    ],
  };
});

afterEach(cleanup);

describe('dict-tag', () => {
  it('renders number, boolean and string scalar values including 0 and false', async () => {
    expect(await renderLabels({ type: STATUS, value: 0 })).toEqual(['开启']);
    expect(await renderLabels({ type: BOOLEAN, value: false })).toEqual(['否']);
    expect(await renderLabels({ type: BOOLEAN, value: true })).toEqual(['是']);
    expect(await renderLabels({ type: STATUS, value: '1' })).toEqual(['关闭']);
  });

  it('renders multiple tags in dict option order with default gutter', async () => {
    const root = await render({ type: STATUS, value: [4, 0, 1] });
    const tags = getTags(root);
    expect(tags.map((tag) => tag.textContent?.trim())).toEqual([
      '开启',
      '关闭',
      '成功',
    ]);
    expect((root.firstElementChild as HTMLElement).style.gap).toBe('5px');
    // 标签之间只保留 gap，最后一个标签保持组件默认外边距
    expect(
      tags.map((tag) => Number.parseFloat(tag.style.marginInlineEnd)),
    ).toEqual([0, 0, Number.NaN]);
  });

  it('splits string values by default comma or custom separator', async () => {
    expect(await renderLabels({ type: STATUS, value: '4,0' })).toEqual([
      '开启',
      '成功',
    ]);
    const root = await render({
      gutter: '12px',
      separator: '|',
      type: STATUS,
      value: '1|2',
    });
    expect(getTags(root).map((tag) => tag.textContent?.trim())).toEqual([
      '关闭',
      '信息',
    ]);
    expect((root.firstElementChild as HTMLElement).style.gap).toBe('12px');
  });

  it('keeps the single value color mapping and custom color', async () => {
    const root = await render({ type: STATUS, value: [0, 1, 2, 3, 4] });
    const tags = getTags(root);
    expect(tags[0]?.classList.contains('ant-tag-processing')).toBe(true);
    expect(tags[1]?.classList.contains('ant-tag-error')).toBe(true);
    expect(tags[2]?.classList.contains('ant-tag-default')).toBe(true);
    // antdv-next 的自定义颜色按 filled 变体渲染：浅色背景、原色文字
    expect(tags[3]?.style.color).toMatch(/#ff0000|rgb\(255, 0, 0\)/);
    expect(tags[4]?.classList.contains('ant-tag-success')).toBe(true);
  });

  it('renders nothing for empty or unmatched values', async () => {
    for (const value of [undefined, null, '', [], 9, '9,10', [9]]) {
      const root = await render({ type: STATUS, value });
      expect(root.children).toHaveLength(0);
    }
    const root = await render({ type: '', value: 0 });
    expect(root.children).toHaveLength(0);
  });
});
