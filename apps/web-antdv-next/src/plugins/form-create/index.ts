/* eslint-disable vue/one-component-per-file */

import type { DropdownProps } from 'antdv-next';

import type { App, Slots } from 'vue';

import { defineComponent, getCurrentInstance, h } from 'vue';

// 设计器提供的签名、表格表单等扩展组件（FcEditor、FcTable、FcTitle、SignaturePad、TableForm）的安装函数，
// 渲染设计器生成的表单需要，无需加载整个设计器
import installDesignerComponents from '@form-create/antd-designer/dist/components.es.js';
import formCreate from '@form-create/antdv-next';
import install from '@form-create/antdv-next/auto-import';
// 使用 form-create 需额外全局引入 antdv-next 组件
import {
  Alert,
  Badge,
  Card,
  Collapse,
  CollapsePanel,
  ConfigProvider,
  Divider,
  Dropdown,
  Form,
  FormItem,
  Image,
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutSider,
  Menu,
  MenuDivider,
  MenuItem,
  message,
  Modal,
  Popconfirm,
  Table,
  TableColumn,
  TabPane,
  Tabs,
  Tag,
  Transfer,
  useFormInstance,
} from 'antdv-next';

// ======================= 自定义组件 =======================
import {
  AreaSelect,
  DeptSelect,
  DictSelect,
  IframeComponent,
  useApiSelect,
} from '#/components/form-create';
import { useFormCreateComponent } from '#/components/form-create/components/use-form-create-component';
import { Tinymce } from '#/components/tinymce';
import { FileUpload, ImageUpload } from '#/components/upload';

const UserSelect = useApiSelect({
  name: 'UserSelect',
  labelField: 'nickname',
  valueField: 'id',
  url: '/system/user/simple-list',
});
const ApiSelect = useApiSelect({
  name: 'ApiSelect',
});
const IMAGE_ACCEPT = ['image/jpeg', 'image/png', 'image/gif']; // 设计器中图片类型的默认值
// 上传组件：设计器保存表单时不写入属性的默认值，未配置的属性使用设计器的默认值（见 rules/use-upload-*-rule.ts），
// 否则会使用上传组件自身的默认值（单个文件、2MB）
const FcFileUpload = useFormCreateComponent(
  'FileUpload',
  FileUpload,
  (attrs) => ({
    accept: ['doc', 'xls', 'ppt', 'txt', 'pdf'],
    maxNumber: 5,
    maxSize: 5,
    showDescription: true,
    ...attrs,
  }),
);
const FcImageUpload = useFormCreateComponent(
  'ImageUpload',
  ImageUpload,
  (attrs) => ({ accept: IMAGE_ACCEPT, maxSize: 5, ...attrs }),
);
const ImagesUpload = useFormCreateComponent(
  'ImagesUpload',
  ImageUpload,
  (attrs) => ({
    accept: IMAGE_ACCEPT,
    maxNumber: 5,
    maxSize: 5,
    multiple: true,
    ...attrs,
  }),
);

// ======================= 设计器兼容 =======================
// @form-create/antd-designer 基于 ant-design-vue 编写，这里补齐 antdv-next 中缺失或不兼容的组件
/** 只透传函数插槽，过滤掉编译产物中的 `_`、`__` 等内部标记 */
function pickFunctionSlots(slots: Slots) {
  return Object.fromEntries(
    Object.entries(slots).filter(([, slot]) => typeof slot === 'function'),
  );
}
/** antdv-next 没有 FormItemRest，设计器的配置面板仅用它包裹内容，直接透传即可 */
const FormItemRest = defineComponent({
  name: 'AFormItemRest',
  setup: (_props, { slots }) => {
    return () => slots.default?.();
  },
});
/**
 * antdv-next 的 FormItem 未暴露 clearValidate，设计器内置的 ant-design-vue 驱动选中字段时会调用；
 * 参照 @form-create/antdv-next 驱动，改由所在 Form 按字段 name 清除校验（需同 Form 一起先于 auto-import 注册，避免被 Form.install 覆盖）
 */
const FormItemCompat = defineComponent({
  name: FormItem.name,
  inheritAttrs: false,
  setup: (_props, { attrs, slots, expose }) => {
    const form = useFormInstance();
    expose({
      clearValidate: () => {
        if (form && attrs.name !== undefined) {
          form.clearValidate([attrs.name as string]);
        }
      },
    });
    return () => h(FormItem, attrs, pickFunctionSlots(slots));
  },
});
/**
 * antdv-next 的 Dropdown 只接受数组形式的 trigger，设计器传入的是字符串；
 * 且不再渲染 overlay 插槽（仅支持 menu.items 或 popupRender），这里将设计器的 overlay 插槽转为 popupRender
 */
const DropdownCompat = defineComponent({
  name: Dropdown.name,
  inheritAttrs: false,
  setup: (_props, { attrs, slots }) => {
    return () => {
      const trigger = attrs.trigger as DropdownProps['trigger'] | string;
      const { overlay, ...restSlots } = pickFunctionSlots(slots);
      return h(
        Dropdown,
        typeof trigger === 'string'
          ? { ...attrs, trigger: [trigger] as DropdownProps['trigger'] }
          : attrs,
        overlay ? { ...restSlots, popupRender: overlay } : restSlots,
      );
    };
  },
});
/** antdv-next 的 Modal 已将 destroyOnClose 更名为 destroyOnHidden（需先于 auto-import 注册才能生效） */
const ModalCompat = defineComponent({
  name: Modal.name,
  inheritAttrs: false,
  setup: (_props, { attrs, slots }) => {
    return () => {
      const {
        destroyOnClose,
        'destroy-on-close': kebabDestroyOnClose,
        ...restAttrs
      } = attrs;
      const destroyOnHidden = destroyOnClose ?? kebabDestroyOnClose;
      return h(
        Modal,
        destroyOnHidden === undefined
          ? restAttrs
          : { destroyOnHidden, ...restAttrs },
        pickFunctionSlots(slots),
      );
    };
  },
});

const components = [
  Alert,
  Badge,
  Card,
  Collapse,
  CollapsePanel,
  ConfigProvider,
  Divider,
  DropdownCompat,
  Form,
  FormItemCompat,
  FormItemRest,
  Image,
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutSider,
  Menu,
  MenuDivider,
  MenuItem,
  ModalCompat,
  Popconfirm,
  Table,
  TableColumn,
  TabPane,
  Tabs,
  Tag,
  Transfer,
  UserSelect,
  DeptSelect,
  ApiSelect,
  ImagesUpload,
  DictSelect,
  Tinymce, // 字段只读权限、表单禁用传 disabled，设计器的「是否只读」传 readonly，与 Vue3 一致
  FcImageUpload,
  FcFileUpload,
  IframeComponent,
  AreaSelect,
];

const installedApps = new WeakSet<App>(); // 已安装 form-create 的应用

// 参考 form-create antdv-next auto-import 文档
export function setupFormCreate(app: App) {
  if (installedApps.has(app)) {
    return;
  }
  installedApps.add(app);
  components.forEach((component) => {
    app.component(component.name as string, component);
  });
  app.component('AMessage', message);
  // 设计器扩展组件默认只注册在其内置的 ant-design-vue 驱动上，这里注册到 antdv-next 驱动，设计器生成的规则才能在运行时表单中渲染
  installDesignerComponents(formCreate);
  formCreate.use(install);
  app.use(formCreate);
}

/**
 * 按需安装 form-create：在使用 form-create 的组件 setup 中同步调用，保证渲染表单前已注册
 *
 * 注意：不在 bootstrap 启动时安装，避免 form-create 及设计器扩展组件进入登录、普通列表等首屏
 */
export function useFormCreate() {
  const instance = getCurrentInstance();
  if (instance) {
    setupFormCreate(instance.appContext.app);
  }
}
