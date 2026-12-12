import type { ActionItem } from '../typing';

import { createApp, defineComponent, h, nextTick } from 'vue';

import { useAccessStore } from '@vben/stores';

import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import TableAction from '../table-action.vue';

// 组件库换成渲染全部插槽的替身，只验证按钮显隐；权限判断走真实的 @vben/access 与 store
vi.mock('element-plus', () => {
  const stub = defineComponent({
    setup:
      (_, { slots }) =>
      () =>
        h(
          'div',
          Object.values(slots).map((slot) => slot?.()),
        ),
  });
  return {
    ElButton: stub,
    ElDropdown: stub,
    ElDropdownItem: stub,
    ElDropdownMenu: stub,
    ElPopconfirm: stub,
    ElSpace: stub,
    ElTooltip: stub,
  };
});

vi.mock('@vben/common-ui', () => ({ confirm: vi.fn() }));

vi.mock('@vben/icons', () => ({ IconifyIcon: () => null }));

vi.mock('@vben/locales', () => ({ $t: (key: string) => key }));

/** 渲染 TableAction，返回显示出来的按钮文案 */
async function renderLabels(
  actions: ActionItem[],
  dropDownActions: ActionItem[] = [],
) {
  const el = document.createElement('div');
  const app = createApp({
    render: () => h(TableAction, { actions, dropDownActions }),
  });
  app.mount(el);
  await nextTick();
  const text = el.textContent ?? '';
  app.unmount();
  return [...actions, ...dropDownActions]
    .map((action) => action.label as string)
    .filter((label) => text.includes(label));
}

describe('table-action 按 auth 控制显隐', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('未配置 auth 时显示，显式 [] 或动态取值缺失时隐藏（含用户权限未就绪）', async () => {
    useAccessStore().setAccessCodes([]);
    expect(
      await renderLabels(
        [
          { label: 'no-auth' },
          { auth: undefined, label: 'undefined-auth' },
          { auth: [], label: 'empty-auth' },
          { auth: [undefined as unknown as string], label: 'missing-auth' },
          { auth: null as unknown as string[], label: 'null-auth' },
          { auth: ['system:user:update'], label: 'denied' },
        ],
        [{ label: 'drop-no-auth' }, { auth: [], label: 'drop-empty-auth' }],
      ),
    ).toEqual(['no-auth', 'undefined-auth', 'drop-no-auth']);
  });

  it('配置了 auth 时只按有效权限码判断', async () => {
    useAccessStore().setAccessCodes(['', 'system:user:query']);
    expect(
      await renderLabels(
        [
          { auth: [''], label: 'blank' },
          { auth: ['', 'system:user:delete'], label: 'mixed-denied' },
          { auth: ['', 'system:user:query'], label: 'mixed-allowed' },
        ],
        [{ auth: ['  '], label: 'drop-blank' }],
      ),
    ).toEqual(['mixed-allowed']);
  });

  it('*:*:* 放行有效权限码，ifShow 仍然生效', async () => {
    useAccessStore().setAccessCodes(['*:*:*']);
    expect(
      await renderLabels([
        { auth: ['system:user:delete'], label: 'all' },
        { auth: ['', ' '], label: 'all-blank' },
        { auth: ['system:user:delete'], ifShow: false, label: 'hidden' },
      ]),
    ).toEqual(['all']);
  });
});
