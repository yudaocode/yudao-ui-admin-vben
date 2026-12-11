// @form-create/antd-designer 未提供 dist/components.es.js 的类型声明，这里按其默认导出的安装函数补齐
declare module '@form-create/antd-designer/dist/components.es.js' {
  /** 将设计器扩展组件（FcEditor、FcTable、FcTitle、SignaturePad、TableForm）注册到传入的 form-create 驱动 */
  export default function installDesignerComponents(formCreate: {
    component: (name: string, component: any) => unknown;
  }): void;
}
