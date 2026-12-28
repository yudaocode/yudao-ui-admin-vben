import {
  createApp,
  h,
  nextTick,
  reactive,
  ref,
  resolveDirective,
  withDirectives,
} from 'vue';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import AccessControl from '../access-control.vue';
import { registerAccessDirective } from '../directive';
import { useAccess } from '../use-access';

// 只替换 store 与偏好设置的数据来源，判断逻辑走真实的 useAccess / AccessControl / v-access
const state = vi.hoisted(() => ({
  accessCodes: [] as unknown[],
  accessMode: 'backend' as 'backend' | 'frontend' | 'mixed',
  userRoles: [] as string[],
}));

vi.mock('@vben/stores', () => ({
  useAccessStore: () => ({
    get accessCodes() {
      return state.accessCodes;
    },
  }),
  useUserStore: () => ({
    get userRoles() {
      return state.userRoles;
    },
  }),
}));

vi.mock('@vben/preferences', () => ({
  preferences: {
    app: {
      get accessMode() {
        return state.accessMode;
      },
    },
  },
  updatePreferences: vi.fn(),
}));

const ALL_PERMISSION = '*:*:*';

function setAccess(accessCodes: unknown[], userRoles: string[] = []) {
  state.accessCodes = accessCodes;
  state.userRoles = userRoles;
}

/** 渲染一个带 v-access:<arg>="value" 的按钮 */
function accessButton(arg: 'code' | 'role', value: string | string[]) {
  return h('div', [
    withDirectives(h('button', 'ok'), [
      [resolveDirective('access')!, value, arg],
    ]),
  ]);
}

/** 挂载一个渲染函数组件，返回渲染后的 HTML */
async function render(setup: () => () => ReturnType<typeof h>) {
  const el = document.createElement('div');
  const app = createApp({ setup });
  registerAccessDirective(app);
  app.mount(el);
  await nextTick();
  const html = el.innerHTML;
  app.unmount();
  return html;
}

describe('useAccess.hasAccessByCodes', () => {
  beforeEach(() => {
    state.accessMode = 'backend';
    setAccess([]);
  });

  it('普通账号按权限码精确交集判断', () => {
    setAccess(['system:user:query', 'system:user:create']);
    const { hasAccessByCodes } = useAccess();

    expect(hasAccessByCodes(['system:user:create'])).toBe(true);
    expect(hasAccessByCodes(['system:user:delete', 'system:user:query'])).toBe(
      true,
    );
    expect(hasAccessByCodes(['system:user:delete'])).toBe(false);
  });

  it('普通账号不能通过前缀、通配或空白变体获得额外权限', () => {
    setAccess(['system:user:query']);
    const { hasAccessByCodes } = useAccess();

    expect(hasAccessByCodes(['system:user:*'])).toBe(false);
    expect(hasAccessByCodes(['system:*:*'])).toBe(false);
    expect(hasAccessByCodes([ALL_PERMISSION])).toBe(false);
    expect(hasAccessByCodes(['*'])).toBe(false);
    expect(hasAccessByCodes([' system:user:query'])).toBe(false);
    expect(hasAccessByCodes(['system:user'])).toBe(false);
  });

  it('后端下发 *:*:* 时放行任意有效权限码', () => {
    setAccess([ALL_PERMISSION]);
    const { hasAccessByCodes } = useAccess();

    expect(hasAccessByCodes(['system:user:delete'])).toBe(true);
    expect(hasAccessByCodes(['mp:account:update', 'infra:file:delete'])).toBe(
      true,
    );
    // 混有无效项时，只要请求了一个有效权限码即可
    expect(hasAccessByCodes(['', 'system:user:delete'])).toBe(true);
  });

  it('*:*:* 只认精确值，变体与相似值不视为通配', () => {
    const { hasAccessByCodes } = useAccess();
    for (const code of [
      '*',
      '*:*',
      ' *:*:*',
      '*:*:* ',
      '*:*:*:*',
      'system:*:*',
    ]) {
      setAccess([code]);
      expect(hasAccessByCodes(['system:user:delete'])).toBe(false);
    }
  });

  it('*:*:* 账号请求空、空白或无效权限码时仍无权限', () => {
    setAccess([ALL_PERMISSION]);
    const { hasAccessByCodes } = useAccess();

    expect(hasAccessByCodes([])).toBe(false);
    expect(hasAccessByCodes([''])).toBe(false);
    expect(hasAccessByCodes(['   ', '\t'])).toBe(false);
    expect(
      hasAccessByCodes([undefined, null, 1, {}] as unknown as string[]),
    ).toBe(false);
    const sparseCodes: string[] = [];
    sparseCodes.length = 2; // 稀疏数组：只有空位，没有任何权限码
    expect(hasAccessByCodes(sparseCodes)).toBe(false);
  });

  it('权限码为空或缺失时没有任何权限', () => {
    const { hasAccessByCodes } = useAccess();

    setAccess([]);
    expect(hasAccessByCodes(['system:user:query'])).toBe(false);
    state.accessCodes = undefined as unknown as unknown[];
    expect(hasAccessByCodes(['system:user:query'])).toBe(false);
    expect(hasAccessByCodes([])).toBe(false);
  });

  it('super_admin 角色不影响权限码判断', () => {
    setAccess(['system:user:query'], ['super_admin']);
    const { hasAccessByCodes } = useAccess();

    expect(hasAccessByCodes(['system:user:delete'])).toBe(false);
    expect(hasAccessByCodes(['super_admin'])).toBe(false);
    expect(hasAccessByCodes(['system:user:query'])).toBe(true);
  });

  it('非数组或缺省入参时无权限，不抛错', () => {
    setAccess([ALL_PERMISSION, 'system:user:query']);
    const { hasAccessByCodes } = useAccess();

    const invalidInputs: unknown[] = [undefined, null, 'system:user:query', {}];
    for (const codes of invalidInputs) {
      expect(hasAccessByCodes(codes as string[])).toBe(false);
    }
  });

  it('后端权限码含空串或空白时，无效项不参与比较', () => {
    setAccess(['', '  ', 'system:user:query']);
    const { hasAccessByCodes } = useAccess();

    expect(hasAccessByCodes(['', 'system:user:delete'])).toBe(false);
    expect(hasAccessByCodes([''])).toBe(false);
    expect(hasAccessByCodes(['  ', 'system:user:delete'])).toBe(false);
    expect(hasAccessByCodes(['', 'system:user:query'])).toBe(true);
  });

  it('混合输入等同只给其中的有效项（普通账号与 *:*:* 账号）', () => {
    const { hasAccessByCodes } = useAccess();
    const sparseCodes: string[] = [];
    sparseCodes[2] = 'system:user:query'; // 前两个是空位

    setAccess(['system:user:query']);
    expect(hasAccessByCodes(['', 'system:user:query'])).toBe(true);
    expect(hasAccessByCodes(['', 'system:user:delete'])).toBe(false);
    expect(hasAccessByCodes([' ', ALL_PERMISSION])).toBe(false);
    expect(
      hasAccessByCodes([null, 'system:user:query'] as unknown as string[]),
    ).toBe(true);
    expect(hasAccessByCodes(sparseCodes)).toBe(true);

    setAccess(['', ALL_PERMISSION]);
    expect(hasAccessByCodes(['', 'system:user:delete'])).toBe(true);
    expect(hasAccessByCodes(['', '  '])).toBe(false);
  });
});

describe('useAccess.hasAccessByRoles', () => {
  beforeEach(() => {
    setAccess([]);
  });

  it('普通角色按角色标识精确交集判断，不受 *:*:* 影响', () => {
    setAccess([ALL_PERMISSION], ['common']);
    const { hasAccessByRoles } = useAccess();

    expect(hasAccessByRoles(['common'])).toBe(true);
    expect(hasAccessByRoles(['tenant_admin', 'common'])).toBe(true);
    expect(hasAccessByRoles(['super_admin'])).toBe(false);
    expect(hasAccessByRoles([ALL_PERMISSION])).toBe(false);
    expect(hasAccessByRoles(['commo', ' common', 'common '])).toBe(false);
  });

  it('super_admin 放行任意有效角色判断，对齐 Vue3 v-hasRole', () => {
    setAccess([], ['super_admin']);
    const { hasAccessByRoles } = useAccess();

    expect(hasAccessByRoles(['tenant_admin'])).toBe(true);
    expect(hasAccessByRoles(['super_admin'])).toBe(true);
    expect(hasAccessByRoles(['', 'crm_admin'])).toBe(true);
  });

  it('super_admin 只认精确值，变体不放行', () => {
    const { hasAccessByRoles } = useAccess();
    for (const role of [
      'Super_Admin',
      ' super_admin',
      'super_admin ',
      'admin',
    ]) {
      setAccess([], [role]);
      expect(hasAccessByRoles(['tenant_admin'])).toBe(false);
    }
  });

  it('请求空、空白、无效或非数组角色时无权限（super_admin 也不放行）', () => {
    setAccess([], ['super_admin']);
    const { hasAccessByRoles } = useAccess();

    expect(hasAccessByRoles([])).toBe(false);
    expect(hasAccessByRoles(['  '])).toBe(false);
    expect(hasAccessByRoles([null, 1] as unknown as string[])).toBe(false);
    const invalidInputs: unknown[] = [undefined, null, 'super_admin', {}];
    for (const roles of invalidInputs) {
      expect(hasAccessByRoles(roles as string[])).toBe(false);
    }
  });

  it('角色为空或缺失时没有任何角色', () => {
    const { hasAccessByRoles } = useAccess();

    setAccess([ALL_PERMISSION], []);
    expect(hasAccessByRoles(['common'])).toBe(false);
    state.userRoles = undefined as unknown as string[];
    expect(hasAccessByRoles(['common'])).toBe(false);
  });

  it('后端角色含空串时，混合输入只按有效角色判断', () => {
    setAccess([''], ['', 'common']);
    const { hasAccessByRoles, hasAccessByCodes } = useAccess();

    expect(hasAccessByRoles(['', 'tenant_admin'])).toBe(false);
    expect(hasAccessByRoles([''])).toBe(false);
    expect(hasAccessByRoles(['', 'common'])).toBe(true);
    // 角色与权限码互不推导
    expect(hasAccessByCodes(['', 'common'])).toBe(false);
  });
});

describe('权限入口', () => {
  beforeEach(() => {
    state.accessMode = 'backend';
    setAccess([]);
  });

  it('access-control type="code" 跟随 hasAccessByCodes', async () => {
    const renderControl = (codes: string[]) =>
      render(() => () => h(AccessControl, { codes, type: 'code' }, () => 'ok'));

    setAccess(['system:user:query']);
    expect(await renderControl(['system:user:query'])).toContain('ok');
    expect(await renderControl(['system:user:delete'])).not.toContain('ok');

    setAccess([ALL_PERMISSION]);
    expect(await renderControl(['system:user:delete'])).toContain('ok');
    expect(await renderControl([])).not.toContain('ok');
    expect(await renderControl(['  '])).not.toContain('ok');
  });

  it('access-control 默认 type="role" 不受 *:*:* 影响', async () => {
    setAccess([ALL_PERMISSION], ['common']);
    const html = await render(
      () => () => h(AccessControl, { codes: ['super_admin'] }, () => 'ok'),
    );
    expect(html).not.toContain('ok');
  });

  it('v-access:code 跟随 hasAccessByCodes', async () => {
    const renderDirective = (value: string | string[]) =>
      render(() => () => accessButton('code', value));

    setAccess(['system:user:query']);
    expect(await renderDirective('system:user:query')).toContain('ok');
    expect(await renderDirective(['system:user:delete'])).not.toContain('ok');

    setAccess([ALL_PERMISSION]);
    expect(await renderDirective('system:user:delete')).toContain('ok');
    expect(await renderDirective(['system:user:delete'])).toContain('ok');
    expect(await renderDirective([])).not.toContain('ok');
    expect(await renderDirective([' '])).not.toContain('ok');
  });

  it('前端模式下 v-access:role 仍按角色判断', async () => {
    state.accessMode = 'frontend';
    setAccess([ALL_PERMISSION], ['common']);
    const html = await render(
      () => () => accessButton('role', ['super_admin']),
    );
    expect(html).not.toContain('ok');
  });

  it('后端模式下 v-access:role 也按角色判断，不退回权限码', async () => {
    const renderDirective = (value: string | string[]) =>
      render(() => () => accessButton('role', value));

    // 权限码里有同名值也不放行角色判断
    setAccess(['common', ALL_PERMISSION], ['tenant_admin']);
    expect(await renderDirective(['common'])).not.toContain('ok');
    expect(await renderDirective('tenant_admin')).toContain('ok');

    setAccess([], ['super_admin']);
    expect(await renderDirective(['crm_admin'])).toContain('ok');
    expect(await renderDirective([])).not.toContain('ok');
  });

  it('access-control type="role" 跟随 hasAccessByRoles（含 super_admin）', async () => {
    const renderControl = (codes: string[]) =>
      render(() => () => h(AccessControl, { codes }, () => 'ok'));

    setAccess([], ['common']);
    expect(await renderControl(['common'])).toContain('ok');
    expect(await renderControl(['tenant_admin'])).not.toContain('ok');

    setAccess([], ['super_admin']);
    expect(await renderControl(['tenant_admin'])).toContain('ok');
    expect(await renderControl([])).not.toContain('ok');
  });

  it('v-access 挂载时值为空或非法则隐藏，*:*:* 与 super_admin 也不放行', async () => {
    setAccess(['', ALL_PERMISSION], ['', 'super_admin']);
    const sparseValue: string[] = [];
    sparseValue.length = 2;
    const invalidValues: unknown[] = [
      '',
      '  ',
      undefined,
      null,
      0,
      false,
      {},
      [],
      [''],
      [' ', null],
      sparseValue,
    ];
    for (const arg of ['code', 'role'] as const) {
      for (const value of invalidValues) {
        expect(
          await render(() => () => accessButton(arg, value as string[])),
        ).not.toContain('ok');
      }
    }
  });

  it('v-access 已允许后绑定值变为空或非法时隐藏', async () => {
    setAccess([ALL_PERMISSION], ['super_admin']);
    const invalidValues: unknown[] = [undefined, null, '', '  ', [], ['']];
    for (const arg of ['code', 'role'] as const) {
      for (const invalid of invalidValues) {
        const value = ref<unknown>(
          arg === 'code' ? 'system:user:query' : 'tenant_admin',
        );
        const el = document.createElement('div');
        const app = createApp({
          setup: () => () => accessButton(arg, value.value as string[]),
        });
        registerAccessDirective(app);
        app.mount(el);
        await nextTick();
        expect(el.innerHTML).toContain('ok');

        value.value = invalid;
        await nextTick();
        expect(el.innerHTML).not.toContain('ok');
        app.unmount();
      }
    }
  });

  it('v-access 合法字符串和混合数组按有效项判断', async () => {
    setAccess(['', 'system:user:query'], ['', 'common']);
    const renderDirective = (arg: 'code' | 'role', value: string | string[]) =>
      render(() => () => accessButton(arg, value));

    expect(await renderDirective('code', 'system:user:query')).toContain('ok');
    expect(await renderDirective('code', ['', 'system:user:query'])).toContain(
      'ok',
    );
    expect(
      await renderDirective('code', ['', 'system:user:delete']),
    ).not.toContain('ok');
    expect(await renderDirective('role', 'common')).toContain('ok');
    expect(await renderDirective('role', ['', 'tenant_admin'])).not.toContain(
      'ok',
    );
  });

  it('access-control 未传 codes 时不做权限判断，未登录或无权限也显示', async () => {
    for (const type of ['code', 'role'] as const) {
      expect(
        await render(() => () => h(AccessControl, { type }, () => 'ok')),
      ).toContain('ok');
    }
  });

  it('access-control 显式传入无效 codes 时不渲染（[]、null、空串、非数组、[undefined]）', async () => {
    setAccess(['', ALL_PERMISSION], ['', 'super_admin']);
    const invalidCodes: unknown[] = [null, [], [''], ['  '], [undefined], 'x'];
    for (const type of ['code', 'role'] as const) {
      for (const codes of invalidCodes) {
        expect(
          await render(
            () => () =>
              h(AccessControl, { codes: codes as string[], type }, () => 'ok'),
          ),
        ).not.toContain('ok');
      }
    }
  });
});

describe('切换用户与退出', () => {
  it('access-control 随 store 变化重新计算：换用户、退出后按新数据显示', async () => {
    const reactiveState = reactive({
      accessCodes: ['system:user:create'] as unknown[],
      userRoles: ['common'] as string[],
    });
    // 让 mock 读取响应式数据，模拟 pinia store 的响应式字段
    Object.defineProperty(state, 'accessCodes', {
      configurable: true,
      get: () => reactiveState.accessCodes,
    });
    Object.defineProperty(state, 'userRoles', {
      configurable: true,
      get: () => reactiveState.userRoles,
    });

    const el = document.createElement('div');
    const app = createApp({
      setup: () => () =>
        h('div', [
          h(
            AccessControl,
            { codes: ['system:user:create'], type: 'code' },
            () => 'code-ok',
          ),
          h(AccessControl, { codes: ['tenant_admin'] }, () => 'role-ok'),
        ]),
    });
    app.mount(el);
    await nextTick();
    expect(el.innerHTML).toContain('code-ok');
    expect(el.innerHTML).not.toContain('role-ok');

    // 换成 *:*:* + super_admin 用户
    reactiveState.accessCodes = [ALL_PERMISSION];
    reactiveState.userRoles = ['super_admin'];
    await nextTick();
    expect(el.innerHTML).toContain('code-ok');
    expect(el.innerHTML).toContain('role-ok');

    // 退出：store 重置为空
    reactiveState.accessCodes = [];
    reactiveState.userRoles = [];
    await nextTick();
    expect(el.innerHTML).not.toContain('code-ok');
    expect(el.innerHTML).not.toContain('role-ok');
    app.unmount();
  });
});
