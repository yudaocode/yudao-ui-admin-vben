import type { App, Component } from 'vue';

import { getCurrentInstance } from 'vue';

import formCreate from '@form-create/element-ui';
import install from '@form-create/element-ui/auto-import';
// 👇使用 form-create 需额外全局引入 element plus 组件
import {
  ElAlert,
  ElAside,
  ElBadge,
  ElCard,
  ElCollapse,
  ElCollapseItem,
  ElContainer,
  ElDivider,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElFooter,
  ElHeader,
  ElMain,
  ElMenu,
  ElMenuItem,
  ElMessage,
  ElPopconfirm,
  ElTable,
  ElTableColumn,
  ElTabPane,
  ElTabs,
  ElTag,
  ElText,
  ElTransfer,
} from 'element-plus';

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

// 设计器提供的签名、表格表单等组件（FcEditor、FcTitle、SignaturePad、TableForm、FcTable），渲染设计器生成的表单需要，无需加载整个设计器
import '@form-create/designer/dist/components.es.js';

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

const components = [
  FcImageUpload,
  ImagesUpload,
  FcFileUpload,
  Tinymce, // 字段只读权限、表单禁用传 disabled，设计器的「是否只读」传 readonly，与 Vue3 一致
  DictSelect,
  UserSelect,
  DeptSelect,
  ApiSelect,
  IframeComponent,
  AreaSelect,
  ElAlert,
  ElTransfer,
  ElAside,
  ElContainer,
  ElDivider,
  ElHeader,
  ElMain,
  ElPopconfirm,
  ElTable,
  ElTableColumn,
  ElTabPane,
  ElTabs,
  ElDropdown,
  ElDropdownMenu,
  ElDropdownItem,
  ElBadge,
  ElTag,
  ElText,
  ElMenu,
  ElMenuItem,
  ElFooter,
  ElMessage,
  ElCollapse,
  ElCollapseItem,
  ElCard,
];

formCreate.use(install);

const installedApps = new WeakSet<App>(); // 已安装 form-create 的应用

// 参考 http://www.form-create.com/v3/element-ui/auto-import.html 文档
export const setupFormCreate = (app: App) => {
  if (installedApps.has(app)) {
    return;
  }
  installedApps.add(app);
  components.forEach((component) => {
    app.component(component.name as string, component as Component);
  });
  app.use(formCreate);
};

/**
 * 按需安装 form-create：在使用 form-create 的组件 setup 中同步调用，保证渲染表单前已注册
 *
 * 注意：不在 bootstrap 启动时安装，避免 form-create 进入登录、普通列表等首屏
 */
export const useFormCreate = () => {
  const instance = getCurrentInstance();
  if (instance) {
    setupFormCreate(instance.appContext.app);
  }
};
