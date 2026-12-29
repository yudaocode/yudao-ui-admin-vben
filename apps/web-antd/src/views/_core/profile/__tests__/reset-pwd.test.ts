import { createApp } from 'vue';

import { beforeEach, expect, it, vi } from 'vitest';

import ResetPwd from '../modules/reset-pwd.vue';

const api = vi.hoisted(() => ({
  reset: vi.fn(),
  setLoading: vi.fn(),
  success: vi.fn(),
  updateUserPassword: vi.fn(),
}));
const values = {
  oldPassword: 'previous',
  newPassword: 'replacement',
  confirmPassword: 'replacement',
};
let submit: (input: typeof values) => Promise<void>;

vi.mock('#/api/system/user/profile', () => api);
vi.mock('ant-design-vue', () => ({ message: api }));
vi.mock('@vben/locales', () => ({ $t: (key: string) => key }));
vi.mock('#/adapter/form', () => ({
  useVbenForm: ({ handleSubmit }: { handleSubmit: typeof submit }) => {
    submit = handleSubmit;
    return [() => null, api];
  },
  z: { string: () => ({ min: () => ({ max: vi.fn() }) }) },
}));

beforeEach(() => {
  vi.clearAllMocks();
  const app = createApp(ResetPwd);
  app.mount(document.createElement('div'));
  return () => app.unmount();
});

it('只提交新旧密码，修改成功后才清空表单', async () => {
  let complete!: () => void;
  api.updateUserPassword.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      complete = resolve;
    }),
  );
  const pending = submit(values);
  expect(api.updateUserPassword).toHaveBeenCalledExactlyOnceWith({
    oldPassword: values.oldPassword,
    newPassword: values.newPassword,
  });
  expect(api.reset).not.toHaveBeenCalled();
  expect(api.success).not.toHaveBeenCalled();
  complete();
  await pending;
  expect(api.reset).toHaveBeenCalledOnce();
  expect(api.success).toHaveBeenCalledWith('ui.actionMessage.operationSuccess');
  expect(api.setLoading).toHaveBeenLastCalledWith(false);
});

it('修改失败时保留输入，结束加载并传递原错误', async () => {
  const error = new Error('旧密码不正确');
  api.updateUserPassword.mockRejectedValueOnce(error);
  await expect(submit(values)).rejects.toBe(error);
  expect(api.reset).not.toHaveBeenCalled();
  expect(api.success).not.toHaveBeenCalled();
  expect(api.setLoading).toHaveBeenLastCalledWith(false);
});
